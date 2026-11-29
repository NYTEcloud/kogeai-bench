You are editing a real file from the NYTEcloud/camp repo:

  worker/src/util/time.ts

Requested changes:
1. Fix `nextOpenTime` so it walks one *local* hour at a time in the given IANA timezone, not UTC hours. Return the instant at the start of the first local hour (minutes, seconds, and milliseconds zero in that timezone) that is outside quiet hours, or the original `at` if it is already outside quiet hours. This matters for timezones whose UTC offset is not a whole number of hours (for example Asia/Kolkata). Keep the existing 48-step cap.
2. Add `export function dayInZone(at: Date, timeZone: string): string` that returns the calendar date in that timezone as `YYYY-MM-DD`. If the timezone is invalid, fall back to UTC, same as `hourInZone`.

Do not reformat unrelated code. Do not add dependencies. Do not output a unified diff or a git patch.

Return one or more SEARCH/REPLACE blocks for that file only. Each block must use this exact format (SEARCH text must match the current file uniquely):

FILE: worker/src/util/time.ts
<<<<<<< SEARCH
exact text from the current file
=======
replacement text
>>>>>>> REPLACE

You may use more than one block. Do not return the whole file. Do not return a unified diff. No preamble.

Current file:

```ts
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

/** Next instant at or after `at` that is outside quiet hours, by walking hour by hour (max 48). */
export function nextOpenTime(at: Date, timeZone: string, startHour: number, endHour: number): Date {
  if (!inQuietHours(at, timeZone, startHour, endHour)) return at;
  const cur = new Date(at.getTime());
  // Align to the next hour boundary in UTC, then check each hour. Close enough for quiet-hour gating.
  cur.setUTCMinutes(0, 0, 0);
  cur.setUTCHours(cur.getUTCHours() + 1);
  for (let i = 0; i < 48; i++) {
    if (!inQuietHours(cur, timeZone, startHour, endHour)) return cur;
    cur.setUTCHours(cur.getUTCHours() + 1);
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
```
