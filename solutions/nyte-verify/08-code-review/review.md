**`normalizePhone`**
- **11 digits, no country-code check:** any 11-digit input is accepted, so `23456789012` returns `+23456789012`. The contract requires the first digit to be `1`.
- **`+` branch does no validation:** it returns `raw.trim()` as-is, so `"+"`, `"+abc"`, `"+44 20 7946 0958"` (spaces) and `"+1-555"` all pass as "E.164". It needs something like `/^\+[1-9]\d{1,14}$/` on the cleaned string.
- **Digit-count branches run before the `+` check:** a `+`-prefixed non-US number with 10 digits gets a `+1` prepended. For example `+44 1234 5678` returns `+14412345678`, which is a wrong number rather than null.
- **Junk is stripped silently:** `"call 555-123-4567 ext 1"` is judged purely on its digit count, so non-phone strings can be accepted or mangled.

**`inQuietHours`**
- **No wrap past midnight:** with `start=22, end=7`, `hour >= 22 && hour < 7` is always false, which breaks the contract's own example. When `start > end` it needs `hour >= start || hour < end`.
- **No range validation:** `hour`, `start` and `end` are not checked to be 0–23 integers. `start === end` always returns false, and the intended meaning (empty or all day) is undefined.

**`handle` – `/health`**
- **No method check:** POST, DELETE and everything else return 200. The contract says GET only, so other methods should get 405.

**`handle` – `/files/*`**
- **Security: no prefix enforced.** `rel` goes straight to `BUCKET.get`, so a caller can read any key in the bucket. `/files/secrets/config.json` reads the key `secrets/config.json`. The key must be forced under a files prefix (e.g. `files/${rel}`).
- **No validation of the untrusted path:** empty keys (`/files/`), encoded separators (`%2f`, `%5c`), `..` and leading `/` are not rejected.
- **Path is never decoded:** `url.pathname` stays percent-encoded, so keys with spaces or non-ASCII characters never match. If decoding is added later without validation, `..%2f` becomes a traversal vector.
- **No method restriction:** any method triggers a read.

**`handle` – `/items`**
- **Off by one page:** `slice(page * size, ...)` is 0-based, so `page=1` returns items 11–20 and the first 10 are unreachable by contract. It should be `(page - 1) * size`.
- **`page` is not validated:**
  - `page=abc` (NaN) and `page=` (0) are not rejected.
  - Negative pages slice from the end of the array: `page=-2` returns `slice(-20, -10)`.
  - Fractional pages give misaligned windows: `page=1.5` returns `slice(15, 25)`.
  - It should require an integer ≥ 1, and otherwise return 400 or default to 1.
- **No method check.**
