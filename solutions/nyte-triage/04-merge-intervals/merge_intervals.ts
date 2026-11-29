/**
 * Merges overlapping or adjacent closed intervals.
 *
 * @param intervals - An array of intervals represented as [start, end] tuples.
 * @returns A new array of merged intervals, sorted by start then end.
 *
 * The function normalizes each interval so that start ≤ end,
 * does not mutate the original input, and treats touching intervals
 * (where end === next start) as overlapping.
 */
export function mergeIntervals(
    intervals: Array<[number, number]>
): Array<[number, number]> {
    if (!intervals.length) {
        return [];
    }

    // Create a shallow copy and normalize each interval.
    const normalized: Array<[number, number]> = intervals.map(([a, b]) => {
        return a <= b ? [a, b] as [number, number] : [b, a] as [number, number];
    });

    // Sort by start, then by end.
    normalized.sort((i1, i2) => {
        if (i1[0] !== i2[0]) {
            return i1[0] - i2[0];
        }
        return i1[1] - i2[1];
    });

    const merged: Array<[number, number]> = [];
    let [curStart, curEnd] = normalized[0];

    for (let i = 1; i < normalized.length; i++) {
        const [nextStart, nextEnd] = normalized[i];

        // Overlap or touch condition
        if (nextStart <= curEnd) {
            // Extend the current interval if needed
            if (nextEnd > curEnd) {
                curEnd = nextEnd;
            }
        } else {
            merged.push([curStart, curEnd] as [number, number]);
            curStart = nextStart;
            curEnd = nextEnd;
        }
    }

    // Push the final interval
    merged.push([curStart, curEnd] as [number, number]);

    return merged;
}
