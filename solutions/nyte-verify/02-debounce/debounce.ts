export function debounce<F extends (...args: any[]) => void>(
  fn: F,
  waitMs: number,
): F & { cancel(): void; flush(): void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending = false;
  let lastArgs: any[] | undefined;
  let lastThis: unknown;
  // Incremented whenever a scheduled timer is superseded or dropped, so a
  // stale timer callback can never trigger an invocation.
  let generation = 0;

  function clearPendingTimer(): void {
    generation++;
    if (pending) {
      clearTimeout(timer);
    }
    timer = undefined;
    pending = false;
  }

  function invoke(): void {
    const args = lastArgs as any[];
    const thisArg = lastThis;
    // Reset state before calling fn so re-entrant calls behave correctly
    // and no references are retained afterwards.
    lastArgs = undefined;
    lastThis = undefined;
    fn.apply(thisArg as any, args);
  }

  const debounced = function (this: unknown, ...args: any[]): void {
    clearPendingTimer();

    lastArgs = args;
    lastThis = this;
    pending = true;

    const token = ++generation;
    timer = setTimeout(() => {
      if (token !== generation || !pending) {
        return;
      }
      timer = undefined;
      pending = false;
      invoke();
    }, waitMs);
  } as unknown as F & { cancel(): void; flush(): void };

  debounced.cancel = function cancel(): void {
    clearPendingTimer();
    lastArgs = undefined;
    lastThis = undefined;
  };

  debounced.flush = function flush(): void {
    if (!pending) {
      return;
    }
    clearPendingTimer();
    invoke();
  };

  return debounced;
}
