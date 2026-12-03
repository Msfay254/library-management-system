const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * The fine for returning a book late.
 *
 * - Returned on or before the due date: no fine.
 * - Returned late: ratePerDay for every started day after the due date,
 *   so a return one minute late counts as one day.
 *
 * The result is rounded to two decimals (cents).
 */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number,
): number {
  if (Number.isNaN(dueDate.getTime()) || Number.isNaN(returnDate.getTime())) {
    throw new RangeError('dueDate and returnDate must be valid dates');
  }
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be a number that is 0 or more');
  }

  const lateMs = returnDate.getTime() - dueDate.getTime();
  if (lateMs <= 0) {
    return 0;
  }

  const daysLate = Math.ceil(lateMs / MS_PER_DAY);
  return Math.round(daysLate * ratePerDay * 100) / 100;
}
