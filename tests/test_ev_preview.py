"""Public, offline HTML bundle and JavaScript contracts. No external services."""

import base64
from contextlib import contextmanager
import errno
import json
import os
import shutil
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
import unittest

from scripts import build_ev_preview as preview
from scripts import build_ev_maison as maison


@contextmanager
def chrome_directory():
    # A Chrome helper can finish a profile write after the browser exits.
    # Retry only transient directory races and propagate any persistent error.
    temp = TemporaryDirectory()
    try:
        yield temp.name
    finally:
        for attempt in range(6):
            try:
                temp.cleanup()
                break
            except OSError as exc:
                if exc.errno != errno.ENOTEMPTY or attempt == 5:
                    raise
                time.sleep(0.1 * (attempt + 1))


def config(page):
    return json.JSONDecoder().raw_decode(page.split("const preset = ", 1)[1])[0]


class PreviewTests(unittest.TestCase):
    def test_self_contained_bundle_and_script_syntax(self):
        page = preview.build()
        self.assertEqual(page, preview.build())
        settings = config(page)
        image = settings.pop("image")
        self.assertEqual(settings, preview.DEMO)
        self.assertTrue(image.startswith("data:image/svg+xml;base64,"))
        self.assertEqual(base64.b64decode(image.split(",")[1]), (preview.UI / "car.svg").read_bytes())
        self.assertIn("Content-Security-Policy", page)
        for policy in ("default-src 'none'", "connect-src 'none'", "form-action 'none'", "img-src data:"):
            self.assertIn(policy, page)
        for name in ("theme.css", "icons.js", "model.js", "app.js"):
            self.assertNotIn("{{" + name + "}}", page)
            self.assertIn((preview.UI / name).read_text(), page)
        self.assertEqual(page.count("<script>"), 1)
        script = page.split("<script>")[1].split("</script>")[0]
        result = subprocess.run(["node", "--check", "-"], input=script, text=True,
                                capture_output=True, timeout=10)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_embedded_settings_cannot_close_script_or_mutate_defaults(self):
        before = preview.DEMO.copy()
        value = 'Démo <test> "</script><script>1</script>'
        page = preview.build({"model": value})
        self.assertEqual(page.count("</script>"), 1)
        self.assertEqual(config(page)["model"], value)
        self.assertEqual(preview.DEMO, before)
        with self.assertRaises(ValueError):
            preview.build({"unknown_option": 1})
        for invalid in (b"", b"not a picture", b"RIFF1234jpeg"):
            with self.assertRaises(ValueError):
                preview.build(picture=invalid)

    def test_optional_image_is_embedded(self):
        # A single synthetic pixel, without external assets.
        pixel = base64.b64decode("UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==")
        image = config(preview.build(picture=pixel))["image"]
        self.assertTrue(image.startswith("data:image/webp;base64,"))
        self.assertEqual(base64.b64decode(image.split(",")[1]), pixel)

    def test_cli_guards_output_and_refuses_overwrite(self):
        command = [sys.executable, preview.__file__]
        for option in ("--settings", "--picture"):
            rejected = subprocess.run(command + [preview.ROOT, option, "unused"],
                                      text=True, capture_output=True, timeout=10)
            self.assertEqual(rejected.returncode, 2)
            self.assertIn("outside the repository", rejected.stderr)
        with TemporaryDirectory() as directory:
            output = Path(directory) / "demo.html"
            subprocess.run(command + [output], check=True, timeout=10)
            self.assertEqual(output.read_text(encoding="utf-8"), preview.build())
            output.write_text("existing", encoding="utf-8")
            second = subprocess.run(command + [output], text=True, capture_output=True, timeout=10)
            self.assertNotEqual(second.returncode, 0)
            self.assertEqual(output.read_text(encoding="utf-8"), "existing")

    def test_public_model_without_dom(self):
        result = subprocess.run(["node", Path(__file__).with_name("ev-preview.mjs")],
                                input=json.dumps(preview.DEMO), text=True, capture_output=True,
                                timeout=15)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_offline_plan_and_live_defaults_are_separate(self):
        with self.assertRaises(ValueError):
            maison.render(b"unexpected plan version")
        with self.assertRaises(ValueError):
            maison.bundle(settings=preview.DEMO)
        self.assertIn("const demo=false;", maison.bundle())
        self.assertNotIn("callService(", maison.bundle())

    def test_connected_card_with_local_websocket_double(self):
        page = '<!doctype html><body><script type="module">' + maison.bundle() + '</script></body>'
        self._browser(page, "card passed", "--connected")

    def test_garage_with_local_plan_and_readonly_transport(self):
        js = maison.bundle(garage=True)
        page = '<!doctype html><body><script type="module">' + js + '</script></body>'
        self._browser(page, "garage passed", "--garage")

    def test_mobile_navigation_in_chromium(self):
        self._browser(preview.build(), "preview passed")

    def _browser(self, html, expected, *options):
        chrome = (os.environ.get("CHROME_BIN") or shutil.which("google-chrome")
                  or shutil.which("chromium") or shutil.which("chromium-browser"))
        if not chrome:
            self.skipTest("Chromium required for the mobile browser test")
        with chrome_directory() as directory:
            page = Path(directory) / "public.html"
            page.write_text(html, encoding="utf-8")
            script = Path(__file__).with_name("ev-browser.mjs")
            args = ["node", "--experimental-websocket", script, chrome, page.as_uri(), directory, *options]
            result = subprocess.run(args, text=True, capture_output=True, timeout=30)
            self.assertEqual(result.returncode, 0, result.stderr[-1500:])
            self.assertIn(expected, result.stdout)
