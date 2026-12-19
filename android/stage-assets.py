"""Stage the current web studio and record exactly which sources were bundled."""
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
destination = Path(sys.argv[1])
destination.mkdir(parents=True, exist_ok=True)
assets = sorted(p for p in (root / "studio-v133").iterdir()
                if p.suffix in {".html", ".js", ".css", ".png", ".svg", ".webmanifest"})
for path in assets:
    shutil.copyfile(path, destination / path.name)
record = {
    "source": "studio-v133",
    "commit": subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip(),
    "sha256": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in assets}
}
(destination / "android-build.json").write_text(json.dumps(record, indent=2) + "\n")
