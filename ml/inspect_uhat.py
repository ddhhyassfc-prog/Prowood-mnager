#!/usr/bin/env python3
"""Download and inspect the UHaT archive without guessing digit folder labels."""
from collections import Counter
from pathlib import Path
import json
import urllib.request
import zipfile

URL = "https://zenodo.org/records/3670611/files/data.zip?download=1"
ROOT = Path("uhat-inspection")
ARCHIVE = ROOT / "data.zip"
EXTRACTED = ROOT / "extracted"
ROOT.mkdir(exist_ok=True)
request = urllib.request.Request(URL, headers={"User-Agent": "WoodWorkPro-UrduDigitResearch/1.0"})
with urllib.request.urlopen(request, timeout=90) as response, ARCHIVE.open("wb") as target:
    while chunk := response.read(1024 * 1024):
        target.write(chunk)
with zipfile.ZipFile(ARCHIVE) as archive:
    archive.extractall(EXTRACTED)
image_exts = {".png", ".jpg", ".jpeg", ".bmp", ".tif", ".tiff"}
counts = Counter()
dirs = []
for path in EXTRACTED.rglob("*"):
    if path.is_dir():
        dirs.append(path.relative_to(EXTRACTED).as_posix())
    elif path.suffix.lower() in image_exts:
        counts[path.parent.relative_to(EXTRACTED).as_posix()] += 1
report = {
    "source": URL,
    "archive_bytes": ARCHIVE.stat().st_size,
    "directories": sorted(dirs),
    "image_counts_by_parent": dict(sorted(counts.items())),
    "total_images": sum(counts.values()),
}
(ROOT / "dataset-layout.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(report, ensure_ascii=False, indent=2))
if not counts:
    raise SystemExit("No image files found; inspect archive layout before training.")
