import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { BorrowStatus } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/jwt-user.interface.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { BorrowRequestsService } from './borrow-requests.service.js';
import {
  BORROW_STATUSES,
  CreateBorrowRequestDto,
  UpdateBorrowRequestDto,
} from './dto/create-borrow-request.dto.js';

@Controller('borrow-requests')
export class BorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  // Any logged-in user: ask to borrow a book (for example, one from the reading list)
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBorrowRequestDto) {
    return this.borrowRequestsService.create(req.user.id, dto);
  }

  // Any logged-in user: their own requests
  @Get('mine')
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: AuthenticatedRequest) {
    return this.borrowRequestsService.findMine(req.user.id);
  }

  // Librarians only: every request. Example: GET /borrow-requests?status=PENDING
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN')
  findAll(@Query('status') status?: string) {
    if (status && !BORROW_STATUSES.includes(status as BorrowStatus)) {
      throw new BadRequestException(`status must be one of: ${BORROW_STATUSES.join(', ')}`);
    }
    return this.borrowRequestsService.findAll(status as BorrowStatus | undefined);
  }

  // Librarians only: approve, reject, or mark returned (a late return gets a fine)
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBorrowRequestDto) {
    return this.borrowRequestsService.update(id, dto);
  }
}
