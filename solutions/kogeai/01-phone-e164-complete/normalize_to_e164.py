import re
from typing import Optional

# Regular expressions for detecting extension markers
_EXT_MARKERS_RE = re.compile(r'''
    (?:\s+ext\.?\s*|\s+x\s*|\s+#\s*|\s*;\s*ext=|\s+ext\s*)   # common patterns
''', re.IGNORECASE | re.VERBOSE)

# Regular expression for removing common formatting characters
_FORMATTING_RE = re.compile(r'[\s\-\(\)\./]')

def _strip_extension(raw: str) -> str:
    """
    Remove the extension part of the phone number string.
    """
    match = _EXT_MARKERS_RE.search(raw)
    return raw[:match.start()].strip() if match else raw.strip()

def _clean_number(num: str) -> str:
    """
    Remove formatting characters and keep only digits and a leading '+' if present.
    """
    if not num:
        return ''
    # Preserve leading '+'
    if num[0] == '+':
        cleaned = '+' + _FORMATTING_RE.sub('', num[1:])
    else:
        cleaned = _FORMATTING_RE.sub('', num)
    return cleaned

def _is_valid_e164(num: str) -> bool:
    """
    Validate a string that starts with '+' and has 8-15 digits.
    """
    if not num.startswith('+'):
        return False
    digits = num[1:]
    if not digits.isdigit():
        return False
    if not 8 <= len(digits) <= 15:
        return False
    if digits[0] == '0':
        return False
    return True

def _to_e164_from_national(national: str, region: str) -> Optional[str]:
    """
    Convert a national number to E.164 based on default_region rules.
    """
    if not national.isdigit():
        return None
    if region in ('US', 'CA'):
        if len(national) == 10:
            return f'+1{national}'
        if len(national) == 11 and national[0] == '1':
            return f'+1{national[1:]}'
        return None
    if region == 'GB':
        if len(national) == 10 or len(national) == 11:
            if national[0] == '0':
                return '+44' + national[1:]
        return None
    return None

def normalize_to_e164(raw: str, default_region: str = "US") -> Optional[str]:
    """
    Convert raw phone number string to a canonical E.164 representation.
    """
    if not raw or raw.strip() == '':
        return None

    raw = _strip_extension(raw)
    cleaned = _clean_number(raw)

    # If already a valid E.164 number, return canonical form
    if _is_valid_e164(cleaned):
        return cleaned

    # No leading '+', treat as national number
    national = cleaned
    # Reject if contains any non-digit characters
    if not national.isdigit():
        return None

    # Try to convert based on default_region
    e164 = _to_e164_from_national(national, default_region.upper())
    return e164
