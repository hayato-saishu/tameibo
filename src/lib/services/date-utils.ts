/**
 * date-utils.ts
 *
 * Shared date arithmetic helpers for generator services.
 */

/** Zero-pads a number to two digits. */
export function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** Returns ISO date string YYYY-MM-DD for the given year, month (1-based), day. */
export function toISODate(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`
}

/** Returns the last calendar day of the given year + month (1-based). */
export function lastDayOfMonth(year: number, month: number): number {
  // Date(year, month, 0) = last day of the previous month when month is 1-based
  return new Date(year, month, 0).getDate()
}

/**
 * Returns true if a recurring template should generate a transaction for the
 * target month.
 *
 * Rules:
 *   - skip if start_date > last day of the month (hasn't started yet)
 *   - skip if end_date < first day of the month (already ended)
 */
export function isActiveForMonth(
  startDate: string,
  endDate: string | null,
  firstDay: string,
  lastDay: string
): boolean {
  if (startDate > lastDay) return false
  if (endDate !== null && endDate < firstDay) return false
  return true
}
