export function debounce<F extends (...args: any[]) => void>(
  fn: F,
  waitMs: number,
): F & { cancel(): void; flush(): void } {
  let timeout: ReturnType<typeof setTimeout> | null = null
  let lastArgs: any[] | null = null
  let lastThis: any = null

  const debounced = function (this: any, ...args: any[]) {
    lastArgs = args
    lastThis = this
    if (timeout !== null) {
      clearTimeout(timeout)
    }
    timeout = setTimeout(() => {
      timeout = null
      fn.apply(lastThis, lastArgs)
      lastArgs = null
      lastThis = null
    }, waitMs)
  } as any

  debounced.cancel = () => {
    if (timeout !== null) {
      clearTimeout(timeout)
      timeout = null
    }
    lastArgs = null
    lastThis = null
  }

  debounced.flush = () => {
    if (timeout !== null) {
      clearTimeout(timeout)
      timeout = null
      if (lastArgs !== null) {
        fn.apply(lastThis, lastArgs)
        lastArgs = null
        lastThis = null
      }
    }
  }

  return debounced as F & { cancel(): void; flush(): void }
}
