Write a single TypeScript module that exports:

    export function debounce<F extends (...args: any[]) => void>(
      fn: F,
      waitMs: number,
    ): F & { cancel(): void; flush(): void }

Contract:
- The returned function delays calling `fn` until `waitMs` milliseconds have passed since the most recent call. Each new call resets the timer (trailing debounce).
- `fn` is invoked with the arguments from the most recent call, and with the same `this` value.
- `cancel()` drops any pending invocation without calling `fn`.
- `flush()` immediately calls `fn` with the last pending arguments (and `this`) if a call is pending, then clears the timer. If nothing is pending, `flush()` is a no-op.
- Use the global `setTimeout` and `clearTimeout` (so tests can stub them). Do not use third-party packages.

Output only the complete TypeScript file in one fenced code block. No preamble or explanation.
