import { describe, expect, it } from 'vitest';
import { calculateFine } from './fine-calculator.js';

const RATE_PER_DAY = 0.5;
const DUE = new Date('2026-12-10T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe('calculateFine', () => {
  it('is 0 for an on-time return (before the due date)', () => {
    const returned = new Date(DUE.getTime() - 2 * DAY);
    expect(calculateFine(DUE, returned, RATE_PER_DAY)).toBe(0);
  });

  it('is 0 when the book is returned exactly on the due date', () => {
    expect(calculateFine(DUE, new Date(DUE), RATE_PER_DAY)).toBe(0);
  });

  it('charges one day for a return a few hours late', () => {
    const returned = new Date(DUE.getTime() + 3 * HOUR);
    expect(calculateFine(DUE, returned, RATE_PER_DAY)).toBe(0.5);
  });

  it('charges every started day for a late return', () => {
    // 3 days and 1 minute late: 4 started days
    const returned = new Date(DUE.getTime() + 3 * DAY + 60 * 1000);
    expect(calculateFine(DUE, returned, RATE_PER_DAY)).toBe(2);
  });

  it('rounds the fine to cents', () => {
    const returned = new Date(DUE.getTime() + 3 * DAY);
    expect(calculateFine(DUE, returned, 0.333)).toBe(1);
  });

  it('rejects invalid dates', () => {
    expect(() => calculateFine(DUE, new Date('not a date'), RATE_PER_DAY)).toThrow(RangeError);
  });

  it('rejects a negative daily rate', () => {
    expect(() => calculateFine(DUE, new Date(DUE), -1)).toThrow(RangeError);
  });
});
