import { IsDateString, IsInt, Min } from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  @Min(1)
  spaceId!: number;

  // ISO 8601 date-times, for example "2026-12-10T09:00:00.000Z"
  @IsDateString()
  startTime!: string;

  @IsDateString()
  endTime!: string;
}
