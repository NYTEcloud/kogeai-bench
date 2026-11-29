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

/** Calendar date (YYYY-MM-DD) in the given IANA timezone at instant `at`. Falls back to UTC if the timezone is invalid. */
export function dayInZone(at: Date, timeZone: string): string {
  const tz = (() => {
    try {
      new Intl.DateTimeFormat(undefined, { timeZone });
      return timeZone;
    } catch {
      return 'UTC';
    }
  })();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at);
  const y = parts.find((p) => p.type === 'year')?.value ?? '0000';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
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

/** Returns the UTC offset in milliseconds for the given IANA timezone at the given instant. */
function tzOffsetMs(at: number, timeZone: string): number {
  const d = new Date(at);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const localAsUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return localAsUtc - Math.floor(at / 1000) * 1000;
}

/** Returns the instant at the start of the next local hour in the given IANA timezone. */
function nextLocalHourStart(at: Date, timeZone: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const target = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') + 1, 0, 0, 0);
  // Solve U = target - offset(U) iteratively (converges in ≤2 iterations for real timezones).
  let u = target;
  for (let i = 0; i < 3; i++) {
    const o = tzOffsetMs(u, timeZone);
    const next = target - o;
    if (next === u) break;
    u = next;
  }
  return new Date(u);
}

/** Next instant at or after `at` that is outside quiet hours, by walking local hours (max 48). */
export function nextOpenTime(at: Date, timeZone: string, startHour: number, endHour: number): Date {
  if (!inQuietHours(at, timeZone, startHour, endHour)) return at;
  let cur = nextLocalHourStart(at, timeZone);
  for (let i = 0; i < 48; i++) {
    if (!inQuietHours(cur, timeZone, startHour, endHour)) return cur;
    cur = nextLocalHourStart(cur, timeZone);
  }
  return cur;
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
