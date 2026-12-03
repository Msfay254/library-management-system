import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateBorrowRequestDto,
  UpdateBorrowRequestDto,
} from './dto/create-borrow-request.dto.js';
import { calculateFine } from './fine-calculator.js';

const LOAN_DAYS = 14;

// Which status may follow which. REJECTED and RETURNED are final.
const TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: ['RETURNED'],
  REJECTED: [],
  RETURNED: [],
};

const REQUEST_INCLUDE = {
  book: { select: { id: true, title: true, author: true } },
  user: { select: { id: true, email: true } },
} as const;

// The daily fine comes from FINE_RATE_PER_DAY, or 0.50 if that is missing or invalid
function readFineRate(): number {
  const parsed = Number.parseFloat(process.env.FINE_RATE_PER_DAY ?? '');
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0.5;
}

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) {
      throw new NotFoundException(`Book ${dto.bookId} not found`);
    }

    // One open request per patron and book
    const open = await this.prisma.borrowRequest.findFirst({
      where: { userId, bookId: dto.bookId, status: { in: ['PENDING', 'APPROVED'] } },
    });
    if (open) {
      throw new ConflictException('You already have an open request for this book');
    }

    return this.prisma.borrowRequest.create({
      data: { userId, bookId: dto.bookId },
      include: REQUEST_INCLUDE,
    });
  }

  // Librarians: every request, optionally filtered by status
  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : {},
      orderBy: { requestedAt: 'desc' },
      include: REQUEST_INCLUDE,
    });
  }

  // Patrons: their own requests
  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
      include: REQUEST_INCLUDE,
    });
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    const request = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!request) {
      throw new NotFoundException(`Borrow request ${id} not found`);
    }
    if (!TRANSITIONS[request.status].includes(dto.status)) {
      throw new ConflictException(`A ${request.status} request cannot become ${dto.status}`);
    }
    if (dto.dueDate && dto.status !== 'APPROVED') {
      throw new BadRequestException('dueDate can only be set when approving a request');
    }
    if (dto.returnedAt && dto.status !== 'RETURNED') {
      throw new BadRequestException('returnedAt can only be set when marking a request returned');
    }

    const now = new Date();
    const data: {
      status: BorrowStatus;
      dueDate?: Date;
      returnedAt?: Date;
      fineAmount?: number;
    } = { status: dto.status };
    let copyChange = 0; // -1: a copy leaves the shelf, +1: a copy comes back

    if (dto.status === 'APPROVED') {
      data.dueDate = dto.dueDate
        ? new Date(dto.dueDate)
        : new Date(now.getTime() + LOAN_DAYS * 24 * 60 * 60 * 1000);
      copyChange = -1;
    }

    if (dto.status === 'RETURNED') {
      const returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : now;
      if (returnedAt.getTime() > now.getTime() + 60_000) {
        throw new BadRequestException('returnedAt cannot be in the future');
      }
      data.returnedAt = returnedAt;
      // The fine is calculated only now, when the book comes back
      data.fineAmount = request.dueDate
        ? calculateFine(request.dueDate, returnedAt, readFineRate())
        : 0;
      copyChange = 1;
    }

    // One transaction: either everything below happens, or nothing does
    return this.prisma.$transaction(async (tx) => {
      // Only change the request if nobody changed it since we read it
      const moved = await tx.borrowRequest.updateMany({
        where: { id, status: request.status },
        data,
      });
      if (moved.count === 0) {
        throw new ConflictException('This request was just changed by someone else. Reload and try again.');
      }

      if (copyChange === -1) {
        const claimed = await tx.book.updateMany({
          where: { id: request.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });
        if (claimed.count === 0) {
          throw new ConflictException('No copies of this book are available right now');
        }
      } else if (copyChange === 1) {
        await tx.book.update({
          where: { id: request.bookId },
          data: { availableCopies: { increment: 1 } },
        });
      }

      return tx.borrowRequest.findUniqueOrThrow({ where: { id }, include: REQUEST_INCLUDE });
    });
  }
}
