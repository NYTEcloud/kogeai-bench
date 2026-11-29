export function debounce<F extends (...args: any[]) => void>(
  fn: F,
  waitMs: number,
): F & { cancel(): void; flush(): void } {
  let timerId: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: any[] | null = null;
  let lastThis: any = null;

  const debounced = (function (this: any, ...args: any[]) {
    lastThis = this;
    lastArgs = args;
    if (timerId !== null) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(() => {
      timerId = null;
      if (lastArgs !== null) {
        fn.apply(lastThis, lastArgs);
        lastArgs = null;
        lastThis = null;
      }
    }, waitMs);
  } as F & { cancel(): void; flush(): void });

  debounced.cancel = function (): void {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
      lastArgs = null;
      lastThis = null;
    }
  };

  debounced.flush = function (): void {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
      if (lastArgs !== null) {
        fn.apply(lastThis, lastArgs);
        lastArgs = null;
        lastThis = null;
      }
    }
  };

  return debounced;
}
