"""Minimal RFC 4180-style CSV parser.

Exports:
    csv_to_records(text: str) -> list[dict[str, str]]

Behaviour notes (beyond the stated contract, chosen deliberately):
- A leading UTF-8 BOM (U+FEFF) is ignored.
- Only LF and CRLF terminate rows; a lone CR is treated as ordinary data.
- A blank line in the middle of the data (or an *additional* trailing
  newline beyond the single optional one) is a row with one empty field,
  so it yields a record whose values are all "".
- Spaces (U+0020 only) around an unquoted field are trimmed. Spaces between
  a delimiter and an opening quote, or between a closing quote and the next
  delimiter, are ignored; the quoted content itself is preserved exactly.
- A quote character appearing inside an unquoted field is kept literally.
- Malformed input is handled leniently: an unterminated quoted field runs
  to the end of the input, and stray text after a closing quote is appended
  to the field value.
- If header names repeat, the last matching column wins.
"""

from __future__ import annotations

__all__ = ["csv_to_records"]

# Parser states
_FIELD_START = 0   # nothing but (possibly) leading spaces seen in this field
_UNQUOTED = 1      # inside an unquoted field
_QUOTED = 2        # inside a quoted field
_AFTER_QUOTE = 3   # just past the closing quote of a quoted field


def _parse_rows(text: str) -> list[list[str]]:
    """Split CSV text into rows of field strings."""
    rows: list[list[str]] = []
    row: list[str] = []
    buf: list[str] = []    # pieces of the current field's content
    tail: list[str] = []   # stray characters after a closing quote
    state = _FIELD_START

    def end_field() -> None:
        nonlocal state
        if state == _QUOTED or state == _AFTER_QUOTE:
            # Quoted content is preserved exactly; trailing padding spaces
            # after the closing quote are dropped.
            value = "".join(buf) + "".join(tail).rstrip(" ")
        else:
            value = "".join(buf).strip(" ")
        row.append(value)
        buf.clear()
        tail.clear()
        state = _FIELD_START

    def end_row() -> None:
        nonlocal row
        rows.append(row)
        row = []

    i = 0
    n = len(text)
    while i < n:
        if state == _QUOTED:
            j = text.find('"', i)
            if j == -1:
                # Unterminated quoted field: take the rest of the input.
                buf.append(text[i:])
                i = n
                break
            if j > i:
                buf.append(text[i:j])
            if j + 1 < n and text[j + 1] == '"':
                buf.append('"')        # escaped quote ("")
                i = j + 2
            else:
                state = _AFTER_QUOTE   # closing quote
                i = j + 1
            continue

        ch = text[i]

        if ch == ",":
            end_field()
        elif ch == "\n":
            end_field()
            end_row()
        elif ch == "\r" and i + 1 < n and text[i + 1] == "\n":
            end_field()
            end_row()
            i += 1                     # consume the LF of the CRLF pair
        elif state == _FIELD_START:
            if ch == '"':
                buf.clear()            # discard padding before the quote
                state = _QUOTED
            elif ch == " ":
                buf.append(ch)         # leading space; may be trimmed later
            else:
                buf.append(ch)
                state = _UNQUOTED
        elif state == _UNQUOTED:
            buf.append(ch)
        else:  # _AFTER_QUOTE
            tail.append(ch)
        i += 1

    # Emit the final row unless the input ended right after a row terminator
    # (the single optional trailing newline must not create an extra row).
    if row or buf or state != _FIELD_START:
        end_field()
        end_row()

    return rows


def csv_to_records(text: str) -> list[dict[str, str]]:
    """Parse CSV text into a list of dicts keyed by the header row.

    The first row is the header. Every subsequent row becomes a dict mapping
    header names to string values. Short rows are padded with "", and extra
    fields beyond the header width are ignored. Empty or whitespace-only
    input, as well as header-only input, returns [].
    """
    if not isinstance(text, str):
        raise TypeError(
            f"csv_to_records() expects str, got {type(text).__name__}"
        )

    if text.startswith("\ufeff"):
        text = text[1:]

    if not text.strip():
        return []

    rows = _parse_rows(text)
    if not rows:
        return []

    header = rows[0]
    records: list[dict[str, str]] = []
    for fields in rows[1:]:
        record = dict.fromkeys(header, "")
        for key, value in zip(header, fields):  # zip drops extra fields
            record[key] = value
        records.append(record)
    return records
