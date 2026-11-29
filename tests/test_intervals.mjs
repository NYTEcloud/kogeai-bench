import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { test } from "node:test";

const dir = process.env.SOLUTION_DIR;
if (!dir) throw new Error("SOLUTION_DIR required");
const { mergeIntervals } = await import(pathToFileURL(join(dir, "merge_intervals.ts")).href);

test("empty", () => {
  assert.deepEqual(mergeIntervals([]), []);
});

test("merges overlap and touch, sorts, does not mutate", () => {
  const input = [
    [5, 6],
    [1, 3],
    [2, 4],
    [8, 10],
    [10, 12],
  ];
  const copy = input.map((x) => x.slice());
  const out = mergeIntervals(input);
  assert.deepEqual(input, copy);
  assert.deepEqual(out, [
    [1, 4],
    [5, 6],
    [8, 12],
  ]);
});

test("swaps reversed bounds and handles negatives", () => {
  assert.deepEqual(mergeIntervals([[3, 1], [-5, -2], [-2, 0]]), [
    [-5, 0],
    [1, 3],
  ]);
});

test("duplicates", () => {
  assert.deepEqual(mergeIntervals([[2, 2], [2, 2], [0, 1]]), [
    [0, 1],
    [2, 2],
  ]);
});
