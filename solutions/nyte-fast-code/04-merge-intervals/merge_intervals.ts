export function mergeIntervals(intervals: Array<[number, number]>): Array<[number, number]> {
    if (intervals.length === 0) return [];

    const normalized: Array<[number, number]> = intervals.map(([a, b]) =>
        a <= b ? [a, b] : [b, a]
    );

    normalized.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    const result: Array<[number, number]> = [normalized[0]];

    for (let i = 1; i < normalized.length; i++) {
        const current = result[result.length - 1];
        const next = normalized[i];

        if (next[0] <= current[1]) {
            current[1] = Math.max(current[1], next[1]);
        } else {
            result.push(next);
        }
    }

    return result;
}
