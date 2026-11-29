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

/** Helper: get minute, second, millisecond in a specific zone */
function localSubcomponents(at: Date, timeZone: string): { minute: number; second: number; ms: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      minute: 'numeric',
      second: 'numeric',
      fractionalSecondDigits: 3,
    }).formatToParts(at);
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const second = Number(parts.find((p) => p.type === 'second')?.value ?? '0');
    const fraction = parts.find((p) => p.type === 'fractionalSecond')?.value ?? '0';
    const ms = Math.round(Number('0.' + fraction) * 1000);
    return { minute, second, ms };
  } catch {
    // fallback to UTC
    return {
      minute: at.getUTCMinutes(),
      second: at.getUTCSeconds(),
      ms: at.getUTCMilliseconds(),
    };
  }
}

/** Next instant at or after `at` that is outside quiet hours, by walking hour by hour (max 48). */
export function nextOpenTime(at: Date, timeZone: string, startHour: number, endHour: number): Date {
  if (!inQuietHours(at, timeZone, startHour, endHour)) return at;

  // Align to the start of the next local hour
  let cur = new Date(at.getTime());
  const { minute, second, ms } = localSubcomponents(cur, timeZone);
  // Subtract current minute/second/ms to get start of current local hour
  cur = new Date(cur.getTime() - (minute * 60_000 + second * 1_000 + ms));
  // Move to next hour
  cur = new Date(cur.getTime() + 3_600_000);

  for (let i = 0; i < 48; i++) {
    if (!inQuietHours(cur, timeZone, startHour, endHour)) return cur;
    // Advance one local hour: add 1 hour then align to start of that hour in the zone
    cur = new Date(cur.getTime() + 3_600_000);
    const sub = localSubcomponents(cur, timeZone);
    cur = new Date(cur.getTime() - (sub.minute * 60_000 + sub.second * 1_000 + sub.ms));
  }
  return cur;
}

export function addHours(at: Date, hours: number): Date {
  return new Date(at.getTime() + hours * 3600_000);
}

export function addDays(at: Date, days: number): Date {
  return new Date(at.getTime() + days * 86400_000);
}

/** Return the calendar date (YYYY-MM-DD) in the given IANA timezone. Falls back to UTC on error. */
export function dayInZone(at: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
    const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${year}-${month}-${day}`;
  } catch {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
    const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${year}-${month}-${day}`;
  }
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
