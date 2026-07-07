/**
 * Date helpers built on the native `Date`. All functions are pure and treat
 * the epoch-millisecond value as the source of truth; none mutate their input.
 */

/** The unit of time accepted by {@link addDuration} and {@link diff}. */
export type TimeUnit = 'millisecond' | 'second' | 'minute' | 'hour' | 'day' | 'week';

const UNIT_MS: Record<TimeUnit, number> = {
  millisecond: 1,
  second: 1_000,
  minute: 60_000,
  hour: 3_600_000,
  day: 86_400_000,
  week: 604_800_000,
};

/**
 * Return a new `Date` offset from `date` by `amount` units. Use a negative
 * amount to subtract.
 *
 * @example
 * ```ts
 * addDuration(new Date('2026-01-01'), 2, 'day'); // 2026-01-03
 * ```
 */
export function addDuration(date: Date, amount: number, unit: TimeUnit): Date {
  return new Date(date.getTime() + amount * UNIT_MS[unit]);
}

/**
 * The signed difference `a - b` expressed in whole units (truncated toward
 * zero).
 *
 * @example
 * ```ts
 * diff(new Date('2026-01-03'), new Date('2026-01-01'), 'day'); // 2
 * ```
 */
export function diff(a: Date, b: Date, unit: TimeUnit): number {
  return Math.trunc((a.getTime() - b.getTime()) / UNIT_MS[unit]);
}

/** Return a new `Date` set to the start (00:00:00.000) of `date`'s day. */
export function startOfDay(date: Date): Date {
  const copy = new Date(date.getTime());
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/** Return a new `Date` set to the end (23:59:59.999) of `date`'s day. */
export function endOfDay(date: Date): Date {
  const copy = new Date(date.getTime());
  copy.setHours(23, 59, 59, 999);
  return copy;
}

/** Whether two dates fall on the same calendar day in local time. */
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Whether `date` is strictly before `other`. */
export function isBefore(date: Date, other: Date): boolean {
  return date.getTime() < other.getTime();
}

/** Whether `date` is strictly after `other`. */
export function isAfter(date: Date, other: Date): boolean {
  return date.getTime() > other.getTime();
}

/**
 * Clamp `date` into the inclusive `[min, max]` range.
 *
 * @throws {RangeError} if `min` is after `max`.
 */
export function clampDate(date: Date, min: Date, max: Date): Date {
  if (min.getTime() > max.getTime()) {
    throw new RangeError('clampDate: min must not be after max');
  }
  const t = date.getTime();
  if (t < min.getTime()) return new Date(min.getTime());
  if (t > max.getTime()) return new Date(max.getTime());
  return new Date(t);
}

/**
 * Format a `Date` as an ISO-8601 date string (`YYYY-MM-DD`) in UTC.
 *
 * @example `formatISODate(new Date('2026-07-07T12:00:00Z')) // '2026-07-07'`
 */
export function formatISODate(date: Date): string {
  const isoString = date.toISOString();
  return isoString.slice(0, 10);
}

/**
 * Parse an ISO-8601 date or date-time string into a validated `Date`, returning
 * `null` when the input is not a recognisable date.
 *
 * @example
 * ```ts
 * parseISODate('2026-07-07');           // Date
 * parseISODate('2026-07-07T09:30:00Z'); // Date
 * parseISODate('not a date');           // null
 * ```
 */
export function parseISODate(input: string): Date | null {
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * A compact, human-readable relative-time description of `date` versus `now`
 * (default: the current time). Picks the largest unit that yields a magnitude
 * of at least one.
 *
 * @example
 * ```ts
 * relativeTime(addDuration(new Date(), -3, 'hour')); // '3 hours ago'
 * relativeTime(addDuration(new Date(), 5, 'minute')); // 'in 5 minutes'
 * ```
 */
export function relativeTime(date: Date, now: Date = new Date()): string {
  const deltaMs = date.getTime() - now.getTime();
  const abs = Math.abs(deltaMs);
  const units: [TimeUnit, string][] = [
    ['week', 'week'],
    ['day', 'day'],
    ['hour', 'hour'],
    ['minute', 'minute'],
    ['second', 'second'],
  ];
  for (const [unit, label] of units) {
    const size = UNIT_MS[unit];
    if (abs >= size) {
      const value = Math.round(abs / size);
      const plural = value === 1 ? label : `${label}s`;
      return deltaMs >= 0 ? `in ${value} ${plural}` : `${value} ${plural} ago`;
    }
  }
  return 'just now';
}
