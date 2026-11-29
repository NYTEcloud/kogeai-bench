"""Normalize loosely formatted phone numbers to E.164.

Standard library only; no network access.
"""

from __future__ import annotations

import re

__all__ = ["normalize_to_e164"]

# Canonical E.164: "+", then 8-15 ASCII digits, the first of which is 1-9.
_E164 = re.compile(r"\+[1-9][0-9]{7,14}")

# ASCII digits only (str.isdigit() would also accept things like "²" or "٣").
_ASCII_DIGITS = re.compile(r"[0-9]+")

# Extension markers: "ext", "ext.", "x", "#".  The ";ext=" form is covered as
# well: the match lands on "ext" and the dangling ";" is trimmed afterwards.
_EXT_MARKER = re.compile(r"ext\.?|x|#", re.IGNORECASE)

# Optional trunk prefix as written in international notation: "+44 (0) 7123 ...".
_PAREN_TRUNK_ZERO = re.compile(r"\(\s*0\s*\)")

# Formatting characters ignored in the main number (plus any whitespace).
# Includes the common Unicode hyphens/dashes that show up in pasted numbers.
_IGNORED = frozenset("-()./\u2010\u2011\u2012\u2013\u2014\u2015\u2212")


def normalize_to_e164(raw: str, default_region: str = "US") -> str | None:
    """Return ``raw`` as a canonical E.164 string, or ``None`` if impossible."""
    if not isinstance(raw, str):
        return None

    region = default_region.strip().upper() if isinstance(default_region, str) else ""

    # 1. Drop the extension (everything from the first marker onward).
    main = raw
    marker = _EXT_MARKER.search(main)
    if marker is not None:
        main = main[: marker.start()]

    # 2. "+CC (0) NNN..." -> the parenthesised 0 is a trunk prefix that is not
    #    dialled internationally; drop it so we don't emit a wrong number.
    if "+" in main:
        main = _PAREN_TRUNK_ZERO.sub("", main, count=1)

    # 3. Strip ignorable formatting.
    compact = "".join(
        ch for ch in main if not (ch.isspace() or ch in _IGNORED)
    )
    if marker is not None:
        # Separator that introduced the extension: "555-123-4567, ext. 9",
        # "+15551234567;ext=9".
        compact = compact.rstrip(",;")

    if not compact:
        return None

    # 4. Already international: accept iff it is valid E.164, regardless of
    #    default_region.  (A "+" anywhere but the front fails the digit check.)
    if compact.startswith("+"):
        return compact if _E164.fullmatch(compact) else None

    # 5. National formats: must be pure ASCII digits (rejects letters, stray
    #    symbols, misplaced "+", non-ASCII digits).
    if not _ASCII_DIGITS.fullmatch(compact):
        return None

    n = len(compact)
    if region in ("US", "CA"):
        if n == 10:
            candidate = "+1" + compact
        elif n == 11 and compact[0] == "1":
            candidate = "+" + compact
        else:
            return None
    elif region == "GB":
        # Leading "0" is the trunk prefix.  A leading "00" is the international
        # dialling prefix, not a national number, so it is rejected.
        if n in (10, 11) and compact[0] == "0" and compact[1] != "0":
            candidate = "+44" + compact[1:]
        else:
            return None
    else:
        # No national-format rules for this region.
        return None

    return candidate if _E164.fullmatch(candidate) else None
