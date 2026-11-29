Write a single Python 3.13 module that exports:

    def csv_to_records(text: str) -> list[dict[str, str]]

Contract (RFC 4180-style):
- The first row is the header. Each later row becomes a dict mapping header names to field values (all strings).
- Empty input or whitespace-only input returns [].
- Fields may be quoted with double quotes. Inside a quoted field, a literal quote is escaped as "".
- Quoted fields may contain commas and newlines (LF or CRLF).
- Rows are separated by LF or CRLF. A single trailing newline at the end of the input is optional and does not create an extra row.
- Unquoted fields are trimmed of surrounding spaces; quoted fields keep interior and surrounding spaces exactly.
- If a row has fewer fields than the header, missing keys map to "". If a row has more fields than the header, ignore the extras.
- Do not skip a header-only file: it returns [].
- Do not use the csv module if you prefer not to, but you may use the standard library only. No third-party packages. No network.

Output only the complete Python file in one fenced code block. No preamble or explanation.
