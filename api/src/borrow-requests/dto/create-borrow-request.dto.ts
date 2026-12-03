import type { BorrowStatus } from '@prisma/client';
import { IsDateString, IsIn, IsInt, IsOptional, Min } from 'class-validator';

// Every status a request can have. Used to validate the ?status= filter.
export const BORROW_STATUSES: BorrowStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'RETURNED'];

// Body of POST /borrow-requests: which book the patron wants
export class CreateBorrowRequestDto {
  @IsInt()
  @Min(1)
  bookId!: number;
}

// Body of PATCH /borrow-requests/:id (librarians only).
// It lives in this file so the borrow-requests files stay self-contained.
export class UpdateBorrowRequestDto {
  @IsIn(['APPROVED', 'REJECTED', 'RETURNED'])
  status!: BorrowStatus;

  // Only with APPROVED: a custom due date. Without it the loan lasts 14 days.
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  // Only with RETURNED: when the book really came back. Without it, "now" is used.
  @IsOptional()
  @IsDateString()
  returnedAt?: string;
}
