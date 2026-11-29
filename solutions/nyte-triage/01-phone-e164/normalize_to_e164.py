import re
from typing import Optional

# Characters we ignore when extracting the raw number
_IGNORED_RE = re.compile(r"[ \-\(\)\./]")

# Extension markers (case‑insensitive)
_EXT_RE = re.compile(r"(?:ext\.?|x|#|;ext=)", re.IGNORECASE)

# Digits only
_DIGITS_RE = re.compile(r"^\d+$")


def _clean_number(raw: str) -> Optional[str]:
    """Return the numeric part of *raw* (without extension or ignored chars) or None."""
    # Trim whitespace
    raw = raw.strip()
    if not raw:
        return None

    # Split off extension, keep only the part before the marker
    parts = _EXT_RE.split(raw, maxsplit=1)
    main = parts[0]

    # Preserve leading '+' if present, then strip ignored characters
    plus = main.startswith("+")
    main = _IGNORED_RE.sub("", main)

    # After removing ignored chars, the rest must be digits (except possible leading '+')
    if plus:
        digits = main[1:]
    else:
        digits = main

    if not digits:
        return None
    if not _DIGITS_RE.fullmatch(digits):
        return None

    return ("+" + digits) if plus else digits


def _is_valid_e164(number: str) -> bool:
    """Check that *number* is a canonical E.164 string."""
    if not number.startswith("+"):
        return False
    digits = number[1:]
    return 8 <= len(digits) <= 15 and digits[0] != "0"


def normalize_to_e164(raw: str, default_region: str = "US") -> Optional[str]:
    """
    Convert *raw* to a canonical E.164 phone number or return None.

    The function follows the contract described in the problem statement.
    """
    cleaned = _clean_number(raw)
    if cleaned is None:
        return None

    # If it already looks like E.164, accept it (even if region differs)
    if cleaned.startswith("+"):
        if _is_valid_e164(cleaned):
            return cleaned
        return None

    # At this point we have only digits, no leading '+'
    digits = cleaned
    region = default_region.upper()

    # United States / Canada handling
    if region in ("US", "CA"):
        if len(digits) == 10:
            return f"+1{digits}"
        if len(digits) == 11 and digits.startswith("1"):
            return f"+1{digits[1:]}"
        return None

    # United Kingdom handling
    if region == "GB":
        if len(digits) in (10, 11) and digits.startswith("0"):
            return f"+44{digits[1:]}"
        return None

    # Unknown region – cannot normalise
    return None
