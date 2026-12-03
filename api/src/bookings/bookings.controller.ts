import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/jwt-user.interface.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  // Public: the spaces that can be booked (fills the dropdown of the booking form)
  @Get('spaces')
  listSpaces() {
    return this.bookingsService.listSpaces();
  }

  // Any logged-in user: book a space. Overlapping bookings are refused with 409.
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBookingDto) {
    return this.bookingsService.create(req.user.id, dto);
  }

  // Any logged-in user: their own bookings
  @Get('mine')
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: AuthenticatedRequest) {
    return this.bookingsService.findMine(req.user.id);
  }

  // Librarians only: every booking. Example: GET /bookings?spaceId=2
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN')
  findAll(@Query('spaceId') spaceId?: string) {
    let id: number | undefined;
    if (spaceId) {
      id = Number(spaceId);
      if (!Number.isInteger(id) || id < 1) {
        throw new BadRequestException('spaceId must be a positive whole number');
      }
    }
    return this.bookingsService.findAll(id);
  }
}
