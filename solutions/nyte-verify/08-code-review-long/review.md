**`normalizePhone`**
- **11-digit branch:** it accepts any 11 digits, so `"25551234567"` becomes `"+25551234567"`. The contract requires the first digit to be 1 (`only[0] === "1"`), otherwise null.
- **`+` branch is unvalidated:** it returns `raw.trim()` as-is, so `"+abc"`, `"+"`, `"+0123"`, and `"+44 20 7946 0958"` (spaces kept) all pass as "E.164". It needs something like `/^\+[1-9]\d{6,14}$/` applied after stripping formatting.
- **Branch order corrupts international numbers:** digit-count checks run before the `+` check. `"+4712345678"` (Norway, 10 digits) becomes `"+14712345678"`. Handle the `+` case first.
- **Digits scraped from junk:** `"abc5551234567xyz"` or `"555-123-4567 ext 1"` can be coerced into a "valid" number instead of null.

**`inQuietHours`**
- **No wrap past midnight:** for `start=22, end=7`, `hour >= 22 && hour < 7` is always false. It needs `start <= end ? (h >= start && h < end) : (h >= start || h < end)`.
- **Minor:** there is no 0–23 or integer validation.

**`handle` – `/health`**
- **No method check:** POST, DELETE and so on all return 200. The contract says GET only, so other methods should get 405.

**`handle` – `/files/*`**
- **Security: no files prefix.** The user-supplied `rel` is passed directly to `BUCKET.get`, so `/files/secrets/config.json` reads the bucket key `secrets/config.json`. Any object in the bucket is readable.
- **No sanitisation of `rel`:** the empty key (`/files/`), leading slashes (`/files//x`), and `..` or encoded separators (`%2F`, `%5C`) are not rejected. This becomes a traversal risk as soon as a prefix or decoding is added.
- **No decoding:** `pathname` is still percent-encoded, so legitimate keys with spaces or non-ASCII characters never match.
- **No method restriction.**

**`handle` – `/items`**
- **Off by one:** `page=1` gives `slice(10, 20)`, which skips the first 10 items. It should be `(page - 1) * size`.
- **`page` is unvalidated:**
  - `page=abc` (NaN) and `page=` (0) silently return `[]`.
  - Negative values make `slice` index from the end of the array.
  - Fractional values (`1.5`) give misaligned windows.
  - It should require an integer ≥ 1 and return 400 otherwise.
- **Minor:** it fetches the full list and then slices, and has no method check.

**`handle` – fallthrough**
- **Missing `await`:** `request.json()` returns a Promise, and `Response.json(promise)` serialises it to `{}`. The body is never echoed.
- **Unhandled rejection:** on invalid JSON or an empty body, the un-awaited promise rejects with nothing catching it. Even with `await`, there is no try/catch, so bad JSON gives a 500 instead of a 400.
- **No method or route check:** every unmatched request, including GET to any unknown path, reaches this branch and returns 200. It should return 404 or 405 for anything that is not a JSON POST.
- **Minor:** `/items/` and other near-miss paths silently land here.
