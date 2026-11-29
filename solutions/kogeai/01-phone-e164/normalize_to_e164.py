import re
from typing import Optional

# Regular expressions for stripping formatting and detecting extensions
_FORMAT_RE = re.compile(r"[ \-\(\)\./]")
_EXT_RE = re.compile(
    r"(?:\b(?:ext|ext\.|x|#|;ext=)\b\s*\d+)$", re.IGNORECASE
)


def _strip_extension(raw: str) -> str:
    """Remove extension part from raw string if present."""
    # Find last occurrence of any extension marker
    for marker in ("ext", "ext.", "x", "#", ";ext="):
        idx = raw.lower().rfind(marker)
        if idx != -1:
            # Ensure marker is not part of a longer word
            before = raw[:idx].rstrip()
            if not before:
                continue
            # Verify that the marker is separated by whitespace or start/end
            if before[-1].isspace() or before[-1] in (";", ":"):
                return before
    return raw


def _canonicalize_digits(digits: str) -> Optional[str]:
    """Return canonical E.164 if digits represent a valid number, else None."""
    if not digits:
        return None
    if not digits.isdigit():
        return None

    # Already E.164
    if digits[0] == "+":
        num = digits[1:]
        if 8 <= len(num) <= 15 and num[0] != "0":
            return "+" + num
        return None

    # Treat as national number
    return None  # will be handled by region logic


def normalize_to_e164(raw: str, default_region: str = "US") -> Optional[str]:
    """Normalize a phone number to canonical E.164 format."""
    if raw is None:
        return None

    # Strip whitespace and check emptiness
    raw = raw.strip()
    if not raw:
        return None

    # Remove extension if present
    raw = _strip_extension(raw)

    # Remove allowed formatting characters
    digits = _FORMAT_RE.sub("", raw)

    # If already starts with '+', keep as is
    if digits.startswith("+"):
        return _canonicalize_digits(digits)

    # Reject if letters remain
    if any(c.isalpha() for c in digits):
        return None

    # Apply region specific logic
    if default_region in ("US", "CA"):
        # 10-digit national
        if len(digits) == 10 and digits[0] != "0":
            return f"+1{digits}"
        # 11-digit starting with 1
        if len(digits) == 11 and digits[0] == "1":
            return f"+1{digits[1:]}"
        return None

    if default_region == "GB":
        # 10 or 11 digits starting with 0
        if len(digits) == 10 and digits[0] == "0":
            return f"+44{digits[1:]}"
        if len(digits) == 11 and digits[0] == "0":
            return f"+44{digits[1:]}"
        return None

    # Unsupported default_region
    return None
