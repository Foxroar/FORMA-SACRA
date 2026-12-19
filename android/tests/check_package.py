"""Inspect the built Android package against the canonical web source."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
import tempfile
from zipfile import ZipFile

root = Path(__file__).resolve().parents[2]
bundle = Path(sys.argv[1])
prefix = "assets/web/" if bundle.suffix == ".apk" else "base/assets/web/"
with ZipFile(bundle) as z:
    assert z.testzip() is None
    record = json.loads(z.read(prefix + "android-build.json"))
    assert record["commit"] == subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
    assert record["source"] == "studio-v133"
    for name, digest in record["sha256"].items():
        raw = (root/"studio-v133"/name).read_bytes()
        assert hashlib.sha256(raw).hexdigest() == digest
        assert z.read(prefix+name) == raw, name
    assert set(n[len(prefix):] for n in z.namelist() if n.startswith(prefix) and not n.endswith("/")) == set(record["sha256"]) | {"android-build.json"}
    js = z.read(prefix+"app.js").decode()
    assert "window.SynergyAndroid.save(name" in js
    assert "sections.js" in z.read(prefix+"index.html").decode()
    print(f"All {len(record['sha256'])} bundled web files match the source and commit")

java = Path(__import__("os").environ["JAVA_HOME"])/"bin"
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run([str(java/"javac"),"-d",tmp,str(root/"android/StudioFiles.java"),
                    str(root/"android/tests/StudioFilesTest.java")],check=True)
    subprocess.run([str(java/"java"),"-cp",tmp,"com.luxconvergence.synergy.test.StudioFilesTest",
                    *[name for name in record["sha256"] if name != "sw.js"]],check=True)
