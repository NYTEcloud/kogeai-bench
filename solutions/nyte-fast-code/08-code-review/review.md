## Review

**`normalizePhone`**

- **Missing first-digit check on 11-digit numbers.** The `length === 11` branch returns `+${only}` without verifying `only[0] === "1"`. Input `"91234567890"` (11 digits, leading 9) yields `"+91234567890"`, which is not a valid US E.164 number per the contract.
- **No validation of the `+`-prefixed passthrough.** `raw.trim().startsWith("+")` is the only gate; strings like `"+12"`, `"+abc"`, or `"+1 (nope)"` are returned as-is. The contract requires an *already-valid* E.164 string, not merely one that starts with `+`.

**`inQuietHours`**

- **No wrap-around logic.** `hour >= start && hour < end` is always `false` when `start > end` (e.g. 22 → 7), so the window is never satisfied. A correct check is:
  `start <= end ? (h >= start && h < end) : (h >= start || h < end)`

**`handle`**

- **`/health` accepts all methods.** There is no `request.method === "GET"` guard, violating the "GET only" contract.
- **`/files/*` path traversal.** `rel` is taken verbatim from the URL (`url.pathname.slice(...)`) and passed to `BUCKET.get`. A request to `/files/../secret` yields `rel = "../secret"`, allowing reads outside the intended key prefix. At minimum, `rel` should be rejected if it contains `..` or a leading `/`.
- **`/items` off-by-one (0-based vs 1-based).** `page=1` should return items 0–9, but `items.slice(page * size, …)` slices from index 10, returning the *second* page. Fix: `(page - 1) * size`.
- **Missing `await` on `request.json()`.** `const body = request.json()` assigns a `Promise` to `body`; `Response.json(body)` serializes the promise as `{}`. The response never reflects the actual request body. Should be `await request.json()`.
