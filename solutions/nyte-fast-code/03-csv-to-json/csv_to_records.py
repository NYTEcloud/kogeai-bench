"""RFC 4180-style CSV parser."""


def csv_to_records(text: str) -> list[dict[str, str]]:
    if not text or text.strip() == "":
        return []

    # Remove a single trailing newline (CRLF or LF) so it doesn't produce
    # an extra empty row.
    if text.endswith("\r\n"):
        text = text[:-2]
    elif text.endswith("\n"):
        text = text[:-1]

    rows = _parse_rows(text)

    if len(rows) <= 1:
        return []

    header = rows[0]
    records: list[dict[str, str]] = []
    for row in rows[1:]:
        record: dict[str, str] = {}
        for idx, key in enumerate(header):
            record[key] = row[idx] if idx < len(row) else ""
        records.append(record)
    return records


def _parse_rows(text: str) -> list[list[str]]:
    rows: list[list[str]] = []
    i = 0
    n = len(text)

    while i < n:
        row: list[str] = []
        while True:
            field, i = _parse_field(text, i)
            row.append(field)

            if i >= n:
                break
            if text[i] == ",":
                i += 1
            elif text[i] == "\n":
                i += 1
                break
            elif text[i] == "\r":
                i += 1
                if i < n and text[i] == "\n":
                    i += 1
                break
            else:
                break
        rows.append(row)

    return rows


def _parse_field(text: str, i: int) -> tuple[str, int]:
    n = len(text)

    if i < n and text[i] == '"':
        # Quoted field
        i += 1  # skip opening quote
        parts: list[str] = []
        while i < n:
            ch = text[i]
            if ch == '"':
                if i + 1 < n and text[i + 1] == '"':
                    parts.append('"')
                    i += 2
                else:
                    i += 1  # skip closing quote
                    break
            else:
                parts.append(ch)
                i += 1
        return "".join(parts), i
    else:
        # Unquoted field – stop at comma, LF, or CR
        start = i
        while i < n and text[i] not in (",", "\n", "\r"):
            i += 1
        return text[start:i].strip(), i
