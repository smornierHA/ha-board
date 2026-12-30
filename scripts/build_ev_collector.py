"""Build the passive HA integration only, or an explicitly selected Maison edition."""

import argparse
import hashlib
import json
from pathlib import Path
import zipfile


ROOT = Path(__file__).resolve().parents[1]
CANDIDATE = ROOT / "src/candidate"
BASE = CANDIDATE / "ev_collector"
DOMAIN = "ev_collector"
COMPONENT = ("__init__.py", "config_flow.py", "const.py", "diagnostics.py", "sensor.py",
             "translations/en.json", "translations/fr.json")
ENGINE = ("__init__.py", "adapter.py", "collector.py", "detection.py", "history.py",
          "ledger.py", "pricing.py", "report.py", "notifications.py", "supervision.py")


def members(maison=False, *, mobile_lab=False, delivery=False):
    if delivery and (not maison or mobile_lab):
        raise ValueError("Production delivery requires Maison without the lab")
    if mobile_lab and not maison:
        raise ValueError("The isolated mobile test profile needs Maison")
    files = {f: (BASE / f).read_bytes() for f in COMPONENT}
    files.update({"ev_charging/" + f: (CANDIDATE / "ev_charging" / f).read_bytes()
                  for f in ENGINE})
    manifest = json.loads((BASE / "manifest.json").read_text(encoding="utf-8"))
    files["edition.py"] = f"MAISON = {maison!r}\nMOBILE_LAB = {mobile_lab!r}\nDELIVERY = {delivery!r}\n".encode()
    if delivery:
        for name in ("delivery.py", "services.yaml"):
            files[name] = (BASE / name).read_bytes()
    if mobile_lab:
        files["mobile.py"] = (BASE / "mobile.py").read_bytes()
    if maison:
        files["home_zone.py"] = (BASE / "home_zone.py").read_bytes()
        files["maison.py"] = (BASE / "maison.py").read_bytes()
        for module in ("analysis.py", "alerts.py"):
            files["ev_charging/" + module] = (CANDIDATE / "ev_charging" / module).read_bytes()
        manifest.update(version="0.6.2", dependencies=["websocket_api"])
    files["manifest.json"] = (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode()
    return {"custom_components/" + DOMAIN + "/" + key: files[key] for key in sorted(files)}


def build(output, *, maison=False, mobile_lab=False, delivery=False):
    if output.resolve().is_relative_to(ROOT):
        raise ValueError("Choose a destination outside the repository")
    tree = members(maison, mobile_lab=mobile_lab, delivery=delivery)
    with zipfile.ZipFile(output, "x", compression=zipfile.ZIP_STORED) as target:
        for path, data in tree.items():
            entry = zipfile.ZipInfo(path, date_time=(2026, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            target.writestr(entry, data)
    with zipfile.ZipFile(output) as target:
        if tree != {name: target.read(name) for name in target.namelist()}:
            raise ValueError("Build verification failed")
    return hashlib.sha256(output.read_bytes()).hexdigest()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--maison", action="store_true", help="Include the optional local Maison API")
    parser.add_argument("--delivery", action="store_true", help="Include opt-in iOS delivery with Maison")
    args = parser.parse_args()
    print(build(args.output, maison=args.maison, delivery=args.delivery))
