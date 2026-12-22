#!/usr/bin/env python3
"""Gera um pacote de distribuição contendo apenas os arquivos usados pela extensão."""

import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent.parent
manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
files = [
    "manifest.json",
    "LICENSE",
    "background/background.js",
    "content/detector.js",
    "content/overlay.js",
    "content/overlay.css",
    *(f"icons/icon-{size}.png" for size in (16, 32, 48, 96, 128)),
]
for name in files:
    if not (root / name).is_file():
        raise SystemExit(f"Arquivo ausente: {name}")

output = root / "dist" / f"live-lyrics-{manifest['version']}.zip"
output.parent.mkdir(exist_ok=True)
with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
    for name in files:
        archive.write(root / name, arcname=name)
print(f"Pacote criado: {output}")
