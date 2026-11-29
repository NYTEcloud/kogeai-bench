"""Single-module E.164 normaliser (no third-party dependencies)."""

from __future__ import annotations

import re

_EXT_RE = re.compile(r"(?i)(;ext=|ext\.|ext|x|#)")
_DIGITS_RE = re.compile(r"[^0-9]")
_LETTER_RE = re.compile(r"[a-zA-Z]")


def normalize_to_e164(raw: str, default_region: str = "US") -> str | None:
    """Return a canonical E.164 string or None if the input cannot be normalised.

    E.164: "+" followed by 8–15 digits whose first digit is 1–9.
    """
    # --- basic guards ---------------------------------------------------
    if raw is None:
        return None
    s = raw.strip()
    if not s:
        return None

    # --- detect international prefix ------------------------------------
    has_plus = s.startswith("+")

    # --- cut off extension ----------------------------------------------
    ext_match = _EXT_RE.search(s)
    if ext_match is not None:
        s = s[: ext_match.start()]

    # --- reject any remaining letters in the main number ----------------
    if _LETTER_RE.search(s):
        return None

    # --- extract digits (drop spaces, dashes, parens, dots, slashes, etc.)
    digits = _DIGITS_RE.sub("", s)

    if not digits:
        return None

    # --- international number (leading +) --------------------------------
    if has_plus:
        if len(digits) < 8 or len(digits) > 15:
            return None
        if digits[0] == "0":
            return None
        return "+" + digits

    # --- national number: apply region-specific rules --------------------
    region = default_region.upper()

    if region in ("US", "CA"):
        if len(digits) == 10:
            return "+1" + digits
        if len(digits) == 11 and digits[0] == "1":
            return "+1" + digits[1:]
        return None

    if region == "GB":
        if len(digits) in (10, 11) and digits[0] == "0":
            return "+44" + digits[1:]
        return None

    return None
