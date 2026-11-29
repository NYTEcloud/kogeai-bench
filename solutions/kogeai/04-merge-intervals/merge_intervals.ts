export function mergeIntervals(
  intervals: Array<[number, number]>
): Array<[number, number]> {
  if (intervals.length === 0) return [];

  // Normalize intervals (ensure start <= end) and copy to avoid mutation
  const normalized = intervals.map(([s, e]) => {
    if (s > e) return [e, s] as [number, number];
    return [s, e] as [number, number];
  });

  // Sort by start, then end
  normalized.sort((a, b) => {
    if (a[0] !== b[0]) return a[0] - b[0];
    return a[1] - b[1];
  });

  const result: Array<[number, number]> = [];
  let [currentStart, currentEnd] = normalized[0];

  for (let i = 1; i < normalized.length; i++) {
    const [s, e] = normalized[i];

    // Overlap or touch?
    if (s <= currentEnd + 0) {
      if (e > currentEnd) currentEnd = e;
    } else {
      result.push([currentStart, currentEnd] as [number, number]);
      currentStart = s;
      currentEnd = e;
    }
  }

  // push last interval
  result.push([currentStart, currentEnd] as [number, number]);

  return result;
}
