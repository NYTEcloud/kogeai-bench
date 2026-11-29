import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { test } from "node:test";

const dir = process.env.SOLUTION_DIR;
if (!dir) throw new Error("SOLUTION_DIR required");
const mod = await import(pathToFileURL(join(dir, "worker/src/util/time.ts")).href);
const { dayInZone, nextOpenTime, inQuietHours } = mod;

test("dayInZone formats YYYY-MM-DD in the given zone", () => {
  // 2026-11-29 06:30 UTC = 2026-11-29 00:30 America/Chicago (CST, UTC-6)
  const at = new Date("2026-11-29T06:30:00.000Z");
  assert.equal(dayInZone(at, "America/Chicago"), "2026-11-29");
  // 05:59 UTC = Nov 28 23:59 Chicago
  const eve = new Date("2026-11-29T05:59:00.000Z");
  assert.equal(dayInZone(eve, "America/Chicago"), "2026-11-28");
  assert.equal(dayInZone(at, "UTC"), "2026-11-29");
});

test("dayInZone falls back to UTC on an invalid timezone", () => {
  const at = new Date("2026-11-29T05:59:00.000Z");
  assert.equal(dayInZone(at, "Not/AZone"), "2026-11-29");
});

test("nextOpenTime returns at unchanged when already open", () => {
  const at = new Date("2026-06-15T10:15:00.000Z"); // 15:45 IST, outside 21-23
  const out = nextOpenTime(at, "Asia/Kolkata", 21, 23);
  assert.equal(out.getTime(), at.getTime());
});

test("nextOpenTime walks local hours in a half-hour-offset zone", () => {
  // 21:45 IST, quiet hours 21-23. Next open local hour start is 23:00 IST = 17:30 UTC.
  const at = new Date("2026-06-15T16:15:00.000Z");
  assert.equal(inQuietHours(at, "Asia/Kolkata", 21, 23), true);
  const out = nextOpenTime(at, "Asia/Kolkata", 21, 23);
  assert.equal(out.toISOString(), "2026-06-15T17:30:00.000Z");
});
