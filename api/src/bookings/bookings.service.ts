import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

const MAX_BOOKING_HOURS = 4;

const BOOKING_INCLUDE = {
  space: { select: { id: true, name: true } },
  user: { select: { id: true, email: true } },
} as const;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  listSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  async create(userId: number, dto: CreateBookingDto) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (end.getTime() <= start.getTime()) {
      throw new BadRequestException('endTime must be after startTime');
    }
    if (start.getTime() < Date.now() - 60_000) {
      throw new BadRequestException('startTime cannot be in the past');
    }
    if (end.getTime() - start.getTime() > MAX_BOOKING_HOURS * 60 * 60 * 1000) {
      throw new BadRequestException(`A booking can last at most ${MAX_BOOKING_HOURS} hours`);
    }

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) {
      throw new NotFoundException(`Space ${dto.spaceId} not found`);
    }

    // Conflict check: two bookings overlap when each one starts before the other ends.
    // Back-to-back bookings (one ends exactly when the next starts) are allowed.
    const overlapping = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        status: 'CONFIRMED',
        startTime: { lt: end },
        endTime: { gt: start },
      },
    });
    if (overlapping) {
      throw new ConflictException('This space is already booked for part of that time');
    }

    return this.prisma.booking.create({
      data: { userId, spaceId: dto.spaceId, startTime: start, endTime: end },
      include: BOOKING_INCLUDE,
    });
  }

  // Librarians: every booking, optionally for one space
  findAll(spaceId?: number) {
    return this.prisma.booking.findMany({
      where: spaceId ? { spaceId } : {},
      orderBy: { startTime: 'asc' },
      include: BOOKING_INCLUDE,
    });
  }

  // Patrons: their own bookings
  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { startTime: 'asc' },
      include: BOOKING_INCLUDE,
    });
  }
}
