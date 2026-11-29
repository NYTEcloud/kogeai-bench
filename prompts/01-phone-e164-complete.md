Write a single Python 3.13 module that exports:

    def normalize_to_e164(raw: str, default_region: str = "US") -> str | None

Return the COMPLETE working module in one fenced Python code block. Include every helper the function uses. The file must be self-contained and ready to import as-is. Do not omit the function body, and do not wrap it in a class.

Contract:
- Return a canonical E.164 string (leading +, then 8 to 15 digits, first digit 1-9) or None.
- Treat empty or whitespace-only input as None.
- Ignore spaces, dashes, parentheses, dots, and slashes when reading digits.
- If an extension is present (markers: "ext", "ext.", "x", "#", or ";ext="), drop the extension and parse only the main number.
- If, after stripping formatting, the value is already valid E.164, return that canonical form even when default_region does not match the country. A leading + is part of E.164 and must be kept.
- default_region "US" or "CA": a 10-digit national number becomes +1XXXXXXXXXX; an 11-digit number starting with 1 becomes +1 plus the last 10 digits. Reject 11-digit numbers that do not start with 1.
- default_region "GB": a national number of 10 or 11 digits starting with 0 becomes +44 plus the digits after that leading 0 (example: 07123456789 -> +447123456789).
- Reject letters in the main number (other than extension markers). Reject numbers that cannot be made into valid E.164.
- Do not call the network. Do not use third-party packages.

Output only the complete Python file in one fenced code block. No preamble or explanation.
