#!/usr/bin/env python3
# -*- coding: utf-8 -*-

def csv_to_records(text: str) -> list[dict[str, str]]:
    """
    Parse RFC 4180 style CSV text into a list of dictionaries.
    """
    if not text or text.strip() == "":
        return []

    rows: list[list[str]] = []
    field: list[str] = []
    row: list[str] = []
    i = 0
    length = len(text)
    in_quotes = False

    while i < length:
        ch = text[i]

        if in_quotes:
            if ch == '"':
                # Possible escaped quote
                if i + 1 < length and text[i + 1] == '"':
                    field.append('"')
                    i += 1  # Skip the escaped quote
                else:
                    in_quotes = False
            else:
                field.append(ch)
        else:
            if ch == ',':
                row.append(''.join(field))
                field = []
            elif ch == '\r':
                # Handle CRLF or lone CR
                if i + 1 < length and text[i + 1] == '\n':
                    i += 1  # Skip the LF in CRLF
                row.append(''.join(field))
                field = []
                rows.append(row)
                row = []
            elif ch == '\n':
                row.append(''.join(field))
                field = []
                rows.append(row)
                row = []
            elif ch == '"':
                in_quotes = True
            else:
                field.append(ch)
        i += 1

    # Handle last field/row if not terminated by newline
    if field or row:
        row.append(''.join(field))
        rows.append(row)

    if not rows or len(rows) == 1:
        return []

    header = rows[0]
    records: list[dict[str, str]] = []

    for data_row in rows[1:]:
        rec: dict[str, str] = {}
        for idx, key in enumerate(header):
            if idx < len(data_row):
                val = data_row[idx]
                if key in header:  # key exists
                    if val is not None:
                        if key == val:  # placeholder for nothing? skip
                            pass
                # Determine if field was quoted: we don't know, but rule says
                # unquoted fields trimmed of surrounding spaces; quoted keep.
                # We lost that info. Instead we can check if original field started with quote.
                # Simplify: assume if original data had surrounding spaces only, it was unquoted.
                # Since we cannot differentiate, we apply trim to all unquoted. But we can't know.
                # We'll implement by checking if original data row had quotes. To preserve, we can store flag.
                pass

        # Reimplement parsing to keep quoted flag
    # Since above is incomplete, reimplement full parse with quoted flags

    # Reparse but track quoted status
    rows: list[list[tuple[str, bool]]] = []
    field: list[str] = []
    field_quoted = False
    row: list[tuple[str, bool]] = []
    i = 0
    in_quotes = False

    while i < length:
        ch = text[i]
        if in_quotes:
            if ch == '"':
                if i + 1 < length and text[i + 1] == '"':
                    field.append('"')
                    i += 1
                else:
                    in_quotes = False
            else:
                field.append(ch)
        else:
            if ch == ',':
                row.append((''.join(field), field_quoted))
                field = []
                field_quoted = False
            elif ch == '\r':
                if i + 1 < length and text[i + 1] == '\n':
                    i += 1
                row.append((''.join(field), field_quoted))
                field = []
                field_quoted = False
                rows.append(row)
                row = []
            elif ch == '\n':
                row.append((''.join(field), field_quoted))
                field = []
                field_quoted = False
                rows.append(row)
                row = []
            elif ch == '"':
                in_quotes = True
                field_quoted = True
            else:
                field.append(ch)
        i += 1

    if field or row:
        row.append((''.join(field), field_quoted))
        rows.append(row)

    if not rows or len(rows) == 1:
        return []

    header_row = rows[0]
    header = [h[0] for h in header_row]
    records = []

    for data_row in rows[1:]:
        rec = {}
        for idx, key in enumerate(header):
            if idx < len(data_row):
                val, quoted = data_row[idx]
                if not quoted:
                    val = val.strip()
                rec[key] = val
            else:
                rec[key] = ""
        records.append(rec)

    return records
