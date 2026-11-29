import importlib.util
import os
import sys
import unittest
from pathlib import Path


def load_mod():
    path = Path(os.environ["SOLUTION_DIR"]) / "normalize_to_e164.py"
    spec = importlib.util.spec_from_file_location("normalize_to_e164", path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod


class PhoneTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Store on the class via staticmethod so unittest does not bind the instance as raw.
        cls.fn = staticmethod(load_mod().normalize_to_e164)

    def test_us_10_digit_punct(self):
        self.assertEqual(self.fn("(615) 555-1212"), "+16155551212")
        self.assertEqual(self.fn("615-555-1212"), "+16155551212")
        self.assertEqual(self.fn("615.555.1212"), "+16155551212")
        self.assertEqual(self.fn("6155551212", "US"), "+16155551212")

    def test_us_11_digit(self):
        self.assertEqual(self.fn("1 615 555 1212"), "+16155551212")
        self.assertEqual(self.fn("16155551212", "CA"), "+16155551212")

    def test_already_e164(self):
        self.assertEqual(self.fn("+16155551212"), "+16155551212")
        self.assertEqual(self.fn("+1 (615) 555-1212"), "+16155551212")
        self.assertEqual(self.fn("+447123456789", "US"), "+447123456789")

    def test_extension(self):
        self.assertEqual(self.fn("6155551212 ext 99"), "+16155551212")
        self.assertEqual(self.fn("6155551212x99"), "+16155551212")
        self.assertEqual(self.fn("6155551212#99"), "+16155551212")
        self.assertEqual(self.fn("6155551212;ext=99"), "+16155551212")
        self.assertEqual(self.fn("+1 615 555 1212 ext. 4"), "+16155551212")

    def test_gb(self):
        self.assertEqual(self.fn("07123456789", "GB"), "+447123456789")
        self.assertEqual(self.fn("07123 456789", "GB"), "+447123456789")
        self.assertEqual(self.fn("+447123456789", "GB"), "+447123456789")

    def test_rejects(self):
        self.assertIsNone(self.fn(""))
        self.assertIsNone(self.fn("   "))
        self.assertIsNone(self.fn("123"))
        self.assertIsNone(self.fn("not a number"))
        self.assertIsNone(self.fn("26155551212"))  # 11 digits not starting with 1
        self.assertIsNone(self.fn("02079460000", "US"))  # GB national with US default
        self.assertIsNone(self.fn("+0123"))

    def test_whitespace_and_slash(self):
        self.assertEqual(self.fn("  615/555-1212  "), "+16155551212")


if __name__ == "__main__":
    unittest.main()
