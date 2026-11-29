export function mergeIntervals(
  intervals: Array<[number, number]>
): Array<[number, number]> {
  if (intervals.length === 0) {
    return [];
  }

  // Normalize into fresh tuples (swap if start > end) so the input is never mutated.
  const normalized: Array<[number, number]> = intervals.map(
    ([a, b]): [number, number] => (a <= b ? [a, b] : [b, a])
  );

  // Sort by start, then end. Comparisons (not subtraction) keep this safe for ±Infinity.
  normalized.sort((x, y) => {
    if (x[0] < y[0]) return -1;
    if (x[0] > y[0]) return 1;
    if (x[1] < y[1]) return -1;
    if (x[1] > y[1]) return 1;
    return 0;
  });

  const merged: Array<[number, number]> = [];

  for (const [start, end] of normalized) {
    const last = merged[merged.length - 1];

    if (last !== undefined && start <= last[1]) {
      // Overlapping or touching: extend the current merged interval if needed.
      if (end > last[1]) {
        last[1] = end;
      }
    } else {
      merged.push([start, end]);
    }
  }

  return merged;
}
