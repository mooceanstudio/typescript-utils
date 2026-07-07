import { describe, expect, it } from 'vitest';
import {
  addDuration,
  clampDate,
  diff,
  endOfDay,
  formatISODate,
  isAfter,
  isBefore,
  isSameDay,
  parseISODate,
  relativeTime,
  startOfDay,
} from '../src/dates/dates.js';

const base = new Date('2026-07-07T12:00:00.000Z');

describe('addDuration / diff', () => {
  it('adds and subtracts across units', () => {
    expect(addDuration(base, 2, 'day').toISOString()).toBe('2026-07-09T12:00:00.000Z');
    expect(addDuration(base, -30, 'minute').toISOString()).toBe(
      '2026-07-07T11:30:00.000Z',
    );
    expect(addDuration(base, 1, 'week').toISOString()).toBe('2026-07-14T12:00:00.000Z');
  });

  it('computes signed whole-unit differences', () => {
    expect(diff(addDuration(base, 3, 'day'), base, 'day')).toBe(3);
    expect(diff(base, addDuration(base, 3, 'day'), 'day')).toBe(-3);
    expect(diff(addDuration(base, 90, 'minute'), base, 'hour')).toBe(1);
  });

  it('does not mutate its input', () => {
    const iso = base.toISOString();
    addDuration(base, 5, 'day');
    expect(base.toISOString()).toBe(iso);
  });
});

describe('start/end of day', () => {
  it('resets to the day boundaries in local time', () => {
    const start = startOfDay(base);
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);
    expect(start.getSeconds()).toBe(0);
    expect(start.getMilliseconds()).toBe(0);
    const end = endOfDay(base);
    expect(end.getHours()).toBe(23);
    expect(end.getMilliseconds()).toBe(999);
  });
});

describe('comparisons', () => {
  const later = addDuration(base, 1, 'hour');
  it('compares before/after', () => {
    expect(isBefore(base, later)).toBe(true);
    expect(isAfter(later, base)).toBe(true);
    expect(isBefore(later, base)).toBe(false);
  });

  it('detects the same calendar day', () => {
    expect(isSameDay(base, addDuration(base, 2, 'hour'))).toBe(true);
    expect(isSameDay(base, addDuration(base, 2, 'day'))).toBe(false);
  });
});

describe('clampDate', () => {
  const min = new Date('2026-07-01T00:00:00.000Z');
  const max = new Date('2026-07-31T00:00:00.000Z');

  it('clamps outside the range and passes through inside', () => {
    expect(clampDate(new Date('2026-06-01'), min, max).getTime()).toBe(min.getTime());
    expect(clampDate(new Date('2026-08-01'), min, max).getTime()).toBe(max.getTime());
    expect(clampDate(base, min, max).getTime()).toBe(base.getTime());
  });

  it('throws when min is after max', () => {
    expect(() => clampDate(base, max, min)).toThrow(RangeError);
  });
});

describe('formatting and parsing', () => {
  it('formats an ISO date', () => {
    expect(formatISODate(base)).toBe('2026-07-07');
  });

  it('parses valid input and rejects invalid input', () => {
    expect(parseISODate('2026-07-07')?.getUTCFullYear()).toBe(2026);
    expect(parseISODate('not a date')).toBeNull();
  });
});

describe('relativeTime', () => {
  const now = base;
  it('describes past and future across units', () => {
    expect(relativeTime(addDuration(now, -3, 'hour'), now)).toBe('3 hours ago');
    expect(relativeTime(addDuration(now, 5, 'minute'), now)).toBe('in 5 minutes');
    expect(relativeTime(addDuration(now, -1, 'day'), now)).toBe('1 day ago');
    expect(relativeTime(addDuration(now, 2, 'week'), now)).toBe('in 2 weeks');
  });

  it('reports "just now" for sub-second deltas', () => {
    expect(relativeTime(addDuration(now, 200, 'millisecond'), now)).toBe('just now');
  });
});
