"""Export the current HPA application as a self-contained static website.

Usage: python3 -B export_web.py --output ../sites/hpa-aircraft-design/dist
The desktop Python server and source UI remain unchanged.
"""
import argparse
import hashlib
import re
import json
from pathlib import Path
import shutil
import tempfile

from layouts import build_layout
from export_aero_geometry import geometry

BASE = Path(__file__).resolve().parent
REPLACEMENTS = {
    "flight-sizing-ui.js": ("'/api/model?layout='+layout", "'./models/'+layout+'.json'"),
}


def version_assets(stage):
    """Keep module imports, workers and entry points on the same deployed build."""
    files = sorted(p for p in stage.iterdir() if p.suffix in ('.js', '.mjs', '.css'))
    digest = hashlib.sha256()
    for file in files:
        digest.update(file.name.encode())
        digest.update(file.read_bytes())
    version = digest.hexdigest()[:12]
    # Only local code URLs; vendor imports and external sources are left intact.
    for file in files:
        if file.suffix == '.css':
            continue
        text = file.read_text()
        text = re.sub(r'''(from\s+['"]|import\(\s*['"])(\./[^'"?]+\.(?:mjs|js))(?:\?[^'"]*)?(['"])''',
                      lambda m: m[1] + m[2] + '?build=' + version + m[3], text)
        text = re.sub(r'''(new Worker\(\s*['"])([^'"?]+\.mjs)(?:\?[^'"]*)?(['"])''',
                      lambda m: m[1] + m[2] + '?build=' + version + m[3], text)
        file.write_text(text)
    for file in stage.glob('*.html'):
        text = re.sub(r'''((?:src|href)=['"])([^'"?:]+\.(?:js|mjs|css))(?:\?[^'"]*)?(['"])''',
                      lambda m: m[1] + m[2] + '?build=' + version + m[3], file.read_text())
        file.write_text(text)
    return version


def export(output):
    output = output.resolve()
    if output == BASE or BASE in output.parents or output == BASE.parent:
        raise ValueError("Choose a separate site output directory outside hpa3d")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".hpa-export-", dir=output.parent) as temp:
        stage = Path(temp) / "dist"
        shutil.copytree(BASE / "static", stage,
                        ignore=shutil.ignore_patterns("test-*.mjs", ".DS_Store", "BNazanin.ttf"))
        for filename, (old, new) in REPLACEMENTS.items():
            file = stage / filename
            source = file.read_text(encoding="utf-8")
            if source.count(old) != 1:
                raise ValueError(f"Unexpected model-loading code in {filename}")
            file.write_text(source.replace(old, new), encoding="utf-8")
        stylesheet = stage / "style.css"
        stylesheet.write_text(stylesheet.read_text(encoding="utf-8").replace(
            "@font-face{font-family:BN;src:url('BNazanin.ttf')}", ""), encoding="utf-8")
        (stage / "models").mkdir()
        models = {layout+suffix: build_layout(layout, design) for layout in ("pusher", "tractor") for suffix,design in [("","baseline"),("-refined","refined")]}
        for layout, model in models.items():
            (stage / "models" / f"{layout}.json").write_text(
                json.dumps(model, ensure_ascii=False, separators=(",", ":"), allow_nan=False),
                encoding="utf-8")
        (stage / "aero-geometry.json").write_text(
            json.dumps(geometry(), separators=(",", ":"), allow_nan=False), encoding="utf-8")
        (stage / "aero-geometry-refined.json").write_text(json.dumps(geometry("refined"), separators=(",", ":"), allow_nan=False), encoding="utf-8")
        version = version_assets(stage)
        for file in stage.rglob("*"):
            if file.suffix in (".js", ".mjs", ".html", ".css"):
                content = file.read_text(encoding="utf-8")
                if "/api/model" in content or "127.0.0.1" in content or "localhost:" in content:
                    raise ValueError(f"A local-server dependency remains: {file.name}")
        # Replace only an output produced by this exporter, never an arbitrary folder.
        marker = output.parent / ".hpa-static-export"
        if output.exists():
            if not marker.exists() or marker.read_text().strip() != str(output):
                raise ValueError("Existing output is not a recognized HPA export")
            shutil.rmtree(output)
        shutil.move(str(stage), output)
        marker.write_text(str(output) + "\n")
    return {"output": str(output), "asset_build": version, "files": sum(p.is_file() for p in output.rglob("*")),
            "models": {k: {"revision": m.get("revision"), "parts": len(m["parts"]),
                           "mass_kg": m["flight_mass"]} for k, m in models.items()}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(export(args.output), ensure_ascii=False, indent=2))
