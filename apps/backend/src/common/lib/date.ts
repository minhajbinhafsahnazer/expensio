import { z } from 'zod';

/** Strict YYYY-MM month key validator. */
export const monthKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, 'Invalid month format. Expected YYYY-MM');

/** Returns the current month key (YYYY-MM) in UTC. */
export function getCurrentMonthKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Parses a YYYY-MM month key into YYYY-MM-DD boundary strings
 * (inclusive first day to last day of the month).
 */
export function getMonthDateStrings(monthKey: string): { from: string; to: string } {
  const [year, monthNum] = monthKey.split('-').map(Number);
  const mm = String(monthNum).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, monthNum, 0)).getUTCDate();
  return {
    from: `${year}-${mm}-01`,
    to: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

/**
 * Parses a YYYY-MM month key into UTC Date boundaries for the target month
 * and the immediately preceding month.
 */
export function getMonthUtcRange(monthKey: string) {
  const [year, monthNum] = monthKey.split('-').map(Number);
  const startOfMonth = new Date(Date.UTC(year, monthNum - 1, 1));
  const lastDayNum = new Date(Date.UTC(year, monthNum, 0)).getUTCDate();
  const endOfMonth = new Date(Date.UTC(year, monthNum - 1, lastDayNum, 23, 59, 59, 999));

  const prevYear = monthNum === 1 ? year - 1 : year;
  const prevMonthNum = monthNum === 1 ? 12 : monthNum - 1;
  const prevStartOfMonth = new Date(Date.UTC(prevYear, prevMonthNum - 1, 1));
  const prevLastDay = new Date(Date.UTC(prevYear, prevMonthNum, 0)).getUTCDate();
  const prevEndOfMonth = new Date(Date.UTC(prevYear, prevMonthNum - 1, prevLastDay, 23, 59, 59, 999));
  const prevMonthKey = `${prevYear}-${String(prevMonthNum).padStart(2, '0')}`;

  return {
    year,
    monthNum,
    lastDayNum,
    startOfMonth,
    endOfMonth,
    prevMonthKey,
    prevStartOfMonth,
    prevEndOfMonth,
  };
}
