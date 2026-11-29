Write a single TypeScript module that exports:

    export function mergeIntervals(intervals: Array<[number, number]>): Array<[number, number]>

Contract:
- Each interval is a closed range [start, end]. If start > end, swap them.
- Merge any intervals that overlap or touch (the end of one equals the start of the next).
- Return merged intervals sorted by start, then end. Do not mutate the input array.
- The empty list returns [].
- Inputs may be unsorted and may contain negative numbers or duplicates.

Output only the complete TypeScript file in one fenced code block. No preamble or explanation.
