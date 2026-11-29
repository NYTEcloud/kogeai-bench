# csv_parser.py
from __future__ import annotations

def csv_to_records(text: str) -> list[dict[str, str]]:
    """
    Parse a CSV string (RFC‑4180 style) into a list of records.

    Returns [] for empty / whitespace‑only input or a header‑only file.
    """
    # Fast‑path for empty/whitespace input
    if not text or text.strip() == "":
        return []

    # ---------- helper ----------
    def _split_rows(src: str) -> list[str]:
        """Split source into raw rows respecting quoted newlines."""
        rows: list[str] = []
        i = 0
        n = len(src)
        start = 0
        in_quote = False
        while i < n:
            ch = src[i]
            if ch == '"':
                # toggle quote state, but handle escaped double quotes
                if in_quote and i + 1 < n and src[i + 1] == '"':
                    i += 1  # skip escaped quote
                else:
                    in_quote = not in_quote
            elif not in_quote and ch == "\r":
                # possible CRLF
                if i + 1 < n and src[i + 1] == "\n":
                    rows.append(src[start:i])
                    i += 1  # skip LF
                    start = i + 1
                else:
                    rows.append(src[start:i])
                    start = i + 1
            elif not in_quote and ch == "\n":
                rows.append(src[start:i])
                start = i + 1
            i += 1

        # trailing data after last newline (if any)
        if start < n:
            rows.append(src[start:])
        return rows

    def _parse_row(row: str) -> list[str]:
        """Parse a single CSV row into a list of field strings."""
        fields: list[str] = []
        i = 0
        n = len(row)
        while i <= n:
            # End of line -> finish last field
            if i == n:
                fields.append("")
                break

            # Determine if field is quoted
            if row[i] == '"':
                i += 1  # skip opening quote
                field_chars: list[str] = []
                while i < n:
                    ch = row[i]
                    if ch == '"':
                        if i + 1 < n and row[i + 1] == '"':
                            field_chars.append('"')
                            i += 2
                        else:
                            i += 1  # closing quote
                            break
                    else:
                        field_chars.append(ch)
                        i += 1
                # After closing quote, consume optional spaces up to delimiter or line end
                while i < n and row[i] in " \t":
                    i += 1
                # Expect delimiter or end
                if i < n and row[i] == ',':
                    i += 1  # consume delimiter
                fields.append("".join(field_chars))
            else:
                # Unquoted field – read until delimiter
                start = i
                while i < n and row[i] != ',':
                    i += 1
                raw = row[start:i]
                # Trim surrounding spaces
                fields.append(raw.strip())
                if i < n and row[i] == ',':
                    i += 1  # consume delimiter
        # Remove possible extra empty field added by the loop termination
        if fields and fields[-1] == "" and (len(row) == 0 or row[-1] != ','):
            fields.pop()
        return fields

    # ---------- main ----------
    raw_rows = _split_rows(text)

    # Remove a final empty row caused by a trailing newline
    if raw_rows and raw_rows[-1] == "":
        raw_rows.pop()

    if not raw_rows:
        return []

    header = _parse_row(raw_rows[0])
    if not header:
        return []

    records: list[dict[str, str]] = []
    for raw in raw_rows[1:]:
        values = _parse_row(raw)
        # Pad or truncate to header length
        if len(values) < len(header):
            values.extend("" for _ in range(len(header) - len(values)))
        elif len(values) > len(header):
            values = values[: len(header)]
        record = dict(zip(header, values))
        records.append(record)

    return records
