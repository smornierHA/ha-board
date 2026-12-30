"""Build the separate HA dashboard resource or a private offline preview with Home Plan."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re

if __package__:
    from .build_ev_preview import DEMO, ROOT, UI
else:
    from build_ev_preview import DEMO, ROOT, UI

CARD = ROOT / "src/candidate/ev_maison"
PLAN_HASH = "14b598ea8a6b840f8389f90af7c3b027e2fbd962b14efb33d65f0e6ec70396d5"


def bundle(preview=False, settings=None, picture=None, *, garage=False, recette=False):
    if recette and not garage:
        raise ValueError("The isolated tag requires Garage")
    if garage and preview:
        raise ValueError("Garage requires the connected profile")
    if not preview and settings:
        raise ValueError("A live card obtains its settings from the registry")
    config = DEMO | (settings or {}) if preview else dict(
        model="Véhicule", variant="Électrique", day="2000-01-01", rate=None)
    if set(config) != set(DEMO) and preview:
        raise ValueError("Unknown preview setting")
    if picture is not None and (picture[:4] != b"RIFF" or picture[8:12] != b"WEBP"):
        raise ValueError("Expected a WebP image")
    image = picture if picture else (UI / "car.svg").read_bytes()
    prefix = "data:image/webp" if picture else "data:image/svg+xml"
    config["image"] = prefix + ";base64," + base64.b64encode(image).decode()
    css = (UI / "theme.css").read_text().replace(":root", ":host").replace("body", ".ev-surface")
    css += "\n" + (CARD / "home.css").read_text()
    if garage:
        css += "\n" + (CARD / "garage.css").read_text()
    # A dashboard column can be much narrower than the containing viewport.
    css = css.replace("@media(max-width:", "@container (max-width:").replace("vw,", "cqw,")
    parts = [
        "/* Maison EV " + ("0.5.4 Garage" if garage else "0.5.0") + " | separate Home Plan */",
        "const garageTag=" + json.dumps("home-plan-garage-check-card" if recette else "home-plan-garage-card") + ";",
        "const withGarage=" + json.dumps(garage) + ";",
        "const planStyle=" + json.dumps((CARD / "plan.css").read_text()) + ";" if garage else "",
        (CARD / "plan.js").read_text() if garage else "",
        "const demo=" + json.dumps(preview) + ";",
        "const defaults=" + json.dumps(config, ensure_ascii=False).replace("<", r"\u003c") + ";",
        "const styleText=" + json.dumps(css, ensure_ascii=False) + ";",
        "function startSurface(runtime,preset){",
        (UI / "icons.js").read_text(), (UI / "model.js").read_text(),
        (UI / "app.js").read_text(), (CARD / "bridge.js").read_text(),
        (CARD / "garage-reconciliation.js").read_text() if garage else "",
        (CARD / "garage-costs.js").read_text() if garage else "",
        (CARD / "garage.js").read_text() if garage else "",
        "return begin();}", (CARD / "card.js").read_text()]
    return "\n".join(parts)


def render(plan, settings=None, picture=None):
    if hashlib.sha256(plan).hexdigest() != PLAN_HASH:
        raise ValueError("Unexpected Home Plan bundle. Validate the new dependency first.")
    def inline(code):
        return re.sub("</script", r"<\\/script", code, flags=re.I)
    template = (UI / "maison.html").read_text()
    return (template.replace("{{plan}}", inline(plan.decode()))
            .replace("{{card}}", inline(bundle(True, settings, picture)))
            .replace("{{host}}", inline((UI / "host.js").read_text())))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--plan", type=Path, help="Build a preview with the verified Home Plan bundle")
    parser.add_argument("--settings", type=Path)
    parser.add_argument("--picture", type=Path)
    parser.add_argument("--garage", action="store_true", help="Build the connected compact Garage module")
    parser.add_argument("--recette", action="store_true", help="Use a separate tag for private acceptance")
    args = parser.parse_args()
    if args.recette and not args.garage:
        parser.error("--recette requires --garage")
    if args.plan and args.garage:
        parser.error("Garage is a connected resource only")
    if args.output.resolve().is_relative_to(ROOT):
        parser.error("Choose an output outside Git")
    photo = args.picture.read_bytes() if args.picture else None
    if args.plan:
        data = render(args.plan.read_bytes(),
                      json.loads(args.settings.read_text()) if args.settings else None, photo)
    elif args.settings:
        parser.error("Cost settings belong only in the offline preview")
    else:
        data = bundle(picture=photo, garage=args.garage, recette=args.recette)
    with args.output.open("xb") as file:
        file.write(data.encode())
    print(hashlib.sha256(data.encode()).hexdigest())
