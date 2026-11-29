// Quiet hours and local-time helpers. Times stored in D1 are ISO-8601 UTC text.

export function parseIso(iso: string): Date {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error('bad time');
  return d;
}

export function toIso(d: Date): string {
  return d.toISOString();
}

/** Day in the given IANA timezone at instant `at`. Return YYYY-MM-DD. */
export function dayInZone(at: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
    const year = Number(parts.find((p) => p.type === 'year')?.value ?? '0');
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? '0');
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? '0');
    return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
  } catch {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
    const year = Number(parts.find((p) => p.type === 'year')?.value ?? '0');
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? '0');
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? '0');
    return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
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

/** Next instant at or after `at` that is outside quiet hours, by walking hour by hour (max 48). */
export function nextOpenTime(at: Date, timeZone: string, startHour: number, endHour: number): Date {
  if (!inQuietHours(at, timeZone, startHour, endHour)) return at;
  const cur = new Date(at.getTime());
  // Align to the next local hour boundary in the specified time zone
  // We do this by converting to UTC, setting minutes/seconds/ms to 0,
  // then adding the offset for the local time zone at the current instant.
  const offset = -new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' })
    .formatToParts(cur)
    .find(p => p.type === 'timeZoneName')?.value ?? '+00:00';
  const match = offset.match(/([+-])(\d{2}):(\d{2})/) ?? null;
  const hourDiff = match ? (Number(match[2]) * 60 + Number(match[3])) * (match[1] === '+' ? 1 : -1) : 0;
  // Adjust to local hour start
  cur.setUTCMinutes(0, 0, 0);
  cur.setUTCHours(cur.getUTCHours() + Math.floor(hourDiff / 60));
  if (hourDiff % 60 !== 0) cur.setUTCMinutes(cur.getUTCMinutes() + (hourDiff % 60));
  // Now step hour by hour in local time
  for (let i = 0; i < 48; i++) {
    if (!inQuietHours(cur, timeZone, startHour, endHour)) return cur;
    cur.setHours(cur.getHours() + 1);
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
