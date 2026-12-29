"""Browser-independent checks for the optional, read-only projection."""

from pathlib import Path
import subprocess
import unittest


class ReconciliationTests(unittest.TestCase):
    def test_isolated_legacy_fallback(self):
        subprocess.run(["node", Path(__file__).with_name("ev-reconciliation.mjs")],
                       check=True, timeout=15)
