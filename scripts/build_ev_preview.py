"""Bundle the disconnected preview. Never include a private picture or prices in Git."""
import argparse
import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UI = ROOT / "examples/ev-maison"
DEMO = dict(model="Électrique", variant="Modèle de démonstration", capacity=40,
            efficiency=80, rate=0.30, since="2032-01-01", day="2032-04-25")


def build(settings=None, picture=None):
    config = DEMO | (settings or {})
    if set(config) != set(DEMO):
        raise ValueError("Unexpected configuration key")
    image = (UI / "car.svg").read_bytes() if picture is None else picture
    if picture is not None and (image[:4] != b"RIFF" or image[8:12] != b"WEBP"):
        raise ValueError("Expected WebP")
    config["image"] = ("data:image/" + ("svg+xml" if picture is None else "webp")
                       + ";base64," + base64.b64encode(image).decode())
    data = json.dumps(config, ensure_ascii=False).replace("<", r"\u003c")
    template = (UI / "page.html").read_text()
    for name in ("theme.css", "icons.js", "model.js", "app.js"):
        template = template.replace("{{" + name + "}}", (UI / name).read_text())
    return template.replace("{{config}}", data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--settings", type=Path)
    parser.add_argument("--picture", type=Path)
    args = parser.parse_args()
    if (args.picture or args.settings) and args.output.resolve().is_relative_to(ROOT):
        parser.error("Choose a private destination outside the repository")
    page = build(json.loads(args.settings.read_text()) if args.settings else None,
                 args.picture.read_bytes() if args.picture else None)
    with args.output.open("x", encoding="utf-8") as stream:
        stream.write(page)
