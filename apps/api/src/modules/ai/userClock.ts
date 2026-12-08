import type { ChatMessage } from '@kac/shared';

export type PartOfDay = 'early morning' | 'morning' | 'afternoon' | 'evening' | 'late night';

/** The user's own time, worked out from the time zone their app sends. */
export interface UserClock {
  /** e.g. "23:40" */
  localTime: string;
  /** YYYY-MM-DD in the user's time zone. */
  localDate: string;
  hour: number;
  partOfDay: PartOfDay;
  /** 18–24 March, the days around Newroz (21 March), on the user's calendar. */
  isNewrozWeek: boolean;
  /**
   * Whole calendar days since the user last wrote, on their calendar; undefined
   * when they have not written before.
   */
  daysAway?: number;
}

/** Returns the time zone if the runtime knows it (e.g. "Asia/Baghdad"), else undefined. */
export function validTimeZone(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length === 0 || value.length > 64) return undefined;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return value;
  } catch {
    return undefined;
  }
}

function localParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    hour: Number(get('hour')),
    minute: get('minute'),
  };
}

function partOfDayFor(hour: number): PartOfDay {
  if (hour >= 22 || hour < 5) return 'late night';
  if (hour < 8) return 'early morning';
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

/**
 * The user's local time and how long since they last wrote. Returns undefined
 * without a valid time zone: the server's own clock would give the wrong hour.
 */
export function userClockFor(
  timeZone: unknown,
  history: ChatMessage[],
  now: Date = new Date(),
): UserClock | undefined {
  const tz = validTimeZone(timeZone);
  if (!tz) return undefined;
  const local = localParts(now, tz);
  const [, month, day] = local.date.split('-').map(Number);

  let daysAway: number | undefined;
  const lastUserMessage = [...history].reverse().find((m) => m.role === 'user');
  if (lastUserMessage) {
    const lastDate = localParts(new Date(lastUserMessage.createdAt), tz).date;
    const diff = Math.round((Date.parse(local.date) - Date.parse(lastDate)) / 86_400_000);
    daysAway = Math.max(0, diff);
  }

  return {
    localTime: `${String(local.hour).padStart(2, '0')}:${local.minute}`,
    localDate: local.date,
    hour: local.hour,
    partOfDay: partOfDayFor(local.hour),
    isNewrozWeek: month === 3 && day >= 18 && day <= 24,
    daysAway,
  };
}
