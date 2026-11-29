// Quiet hours and local-time helpers. Times stored in D1 are ISO-8601 UTC text.

export function parseIso(iso: string): Date {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error('bad time');
  return d;
}

export function toIso(d: Date): string {
  return d.toISOString();
}

/** Hour 0-23 in the given IANA timezone at instant `at`. */
export function hourInZone(at: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).formatToParts(at);
    return Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  } catch {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hour: 'numeric', hourCycle: 'h23' }).formatToParts(at);
    return Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  }
}

/** Calendar date `YYYY-MM-DD` in the given IANA timezone at instant `at`. Falls back to UTC on a bad timezone. */
export function dayInZone(at: Date, timeZone: string): string {
  const parts = zoneParts(at, timeZone, { year: 'numeric', month: '2-digit', day: '2-digit' });
  const get = (type: string): string => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year').padStart(4, '0')}-${get('month').padStart(2, '0')}-${get('day').padStart(2, '0')}`;
}

/** True when local hour is in the quiet window [start, end), wrapping past midnight. */
export function inQuietHours(at: Date, timeZone: string, startHour: number, endHour: number): boolean {
  const start = clampHour(startHour);
  const end = clampHour(endHour);
  if (start === end) return false;
  const hour = hourInZone(at, timeZone);
  return start < end ? hour >= start && hour < end : hour >= start || hour < end;
}

export function clampHour(h: number): number {
  if (!Number.isFinite(h)) return 0;
  return Math.min(23, Math.max(0, Math.floor(h)));
}

/**
 * Next instant at or after `at` that is outside quiet hours. Returns `at` itself when it is already
 * outside quiet hours; otherwise walks local hour by local hour in `timeZone` (max 48) and returns
 * the start of the first local hour that is outside quiet hours.
 */
export function nextOpenTime(at: Date, timeZone: string, startHour: number, endHour: number): Date {
  if (!inQuietHours(at, timeZone, startHour, endHour)) return at;
  // Align to the next hour boundary in the local timezone, then check each local hour.
  let cur = nextLocalHourStart(at, timeZone);
  for (let i = 0; i < 48; i++) {
    if (!inQuietHours(cur, timeZone, startHour, endHour)) return cur;
    cur = nextLocalHourStart(cur, timeZone);
  }
  return cur;
}

/** Start of the next local hour strictly after `at` (minutes, seconds, ms zero in `timeZone`). */
function nextLocalHourStart(at: Date, timeZone: string): Date {
  let t = at.getTime();
  t += 3600_000 - msIntoLocalHour(new Date(t), timeZone);
  // A DST shift that is not a whole number of hours can leave us mid-hour; realign once.
  const off = msIntoLocalHour(new Date(t), timeZone);
  if (off !== 0) t += 3600_000 - off;
  return new Date(t);
}

/** Milliseconds elapsed since the start of the current local hour in `timeZone`. */
function msIntoLocalHour(at: Date, timeZone: string): number {
  const parts = zoneParts(at, timeZone, { minute: 'numeric', second: 'numeric' });
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const second = Number(parts.find((p) => p.type === 'second')?.value ?? '0');
  return minute * 60_000 + second * 1000 + at.getUTCMilliseconds();
}

/** Format parts in the given IANA timezone, falling back to UTC when the timezone is invalid. */
function zoneParts(at: Date, timeZone: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormatPart[] {
  try {
    return new Intl.DateTimeFormat('en-US', { ...opts, timeZone }).formatToParts(at);
  } catch {
    return new Intl.DateTimeFormat('en-US', { ...opts, timeZone: 'UTC' }).formatToParts(at);
  }
}

export function addHours(at: Date, hours: number): Date {
  return new Date(at.getTime() + hours * 3600_000);
}

export function addDays(at: Date, days: number): Date {
  return new Date(at.getTime() + days * 86400_000);
}

export const E164 = /^\+[1-9]\d{7,14}$/;

export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, '');
  if (E164.test(digits)) return digits;
  const only = raw.replace(/\D/g, '');
  if (only.length === 10) return `+1${only}`;
  if (only.length === 11 && only.startsWith('1')) return `+${only}`;
  return null;
}
