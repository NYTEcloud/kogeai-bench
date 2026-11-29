import importlib.util
import os
import sys
import unittest
from pathlib import Path


def load_mod():
    path = Path(os.environ["SOLUTION_DIR"]) / "csv_to_records.py"
    spec = importlib.util.spec_from_file_location("csv_to_records", path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod


class CsvTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Store on the class via staticmethod so unittest does not bind the instance as the text arg.
        cls.fn = staticmethod(load_mod().csv_to_records)

    def test_empty(self):
        self.assertEqual(self.fn(""), [])
        self.assertEqual(self.fn("   \n"), [])

    def test_header_only(self):
        self.assertEqual(self.fn("a,b,c"), [])
        self.assertEqual(self.fn("a,b,c\n"), [])

    def test_simple(self):
        self.assertEqual(
            self.fn("name,age\nAda,36\nBob,7"),
            [{"name": "Ada", "age": "36"}, {"name": "Bob", "age": "7"}],
        )

    def test_quoted_comma_and_quotes(self):
        text = 'name,city\n"Lovelace, Ada","Portland, OR"\n"She said ""hi""",X'
        self.assertEqual(
            self.fn(text),
            [
                {"name": "Lovelace, Ada", "city": "Portland, OR"},
                {"name": 'She said "hi"', "city": "X"},
            ],
        )

    def test_newline_in_quotes(self):
        text = 'h,n\n"ok","line1\nline2"\n'
        self.assertEqual(self.fn(text), [{"h": "ok", "n": "line1\nline2"}])

    def test_crlf(self):
        self.assertEqual(
            self.fn("a,b\r\n1,2\r\n3,4\r\n"),
            [{"a": "1", "b": "2"}, {"a": "3", "b": "4"}],
        )

    def test_trim_unquoted_keep_quoted_spaces(self):
        self.assertEqual(
            self.fn("a,b\n x ,\" y \"\n"),
            [{"a": "x", "b": " y "}],
        )

    def test_ragged_rows(self):
        self.assertEqual(
            self.fn("a,b,c\n1,2\n9,8,7,6"),
            [{"a": "1", "b": "2", "c": ""}, {"a": "9", "b": "8", "c": "7"}],
        )


if __name__ == "__main__":
    unittest.main()
