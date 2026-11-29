// debounce.ts
export function debounce<F extends (...args: any[]) => void>(
  fn: F,
  waitMs: number,
): F & { cancel(): void; flush(): void } {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: Parameters<F> | null = null;
  let lastThis: ThisParameterType<F> | null = null;
  let pending = false;

  const invoke = () => {
    if (pending && lastArgs !== null) {
      // Cast because TS can't infer that lastThis is non‑null here
      fn.apply(lastThis as any, lastArgs as any);
      pending = false;
      lastArgs = null;
      lastThis = null;
    }
  };

  const debounced = function (this: ThisParameterType<F>, ...args: Parameters<F>) {
    lastArgs = args as Parameters<F>;
    lastThis = this as ThisParameterType<F>;
    pending = true;

    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      timer = null;
      invoke();
    }, waitMs);
  } as F & { cancel(): void; flush(): void };

  debounced.cancel = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    pending = false;
    lastArgs = null;
    lastThis = null;
  };

  debounced.flush = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    invoke();
  };

  return debounced;
}
