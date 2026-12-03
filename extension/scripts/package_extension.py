#!/usr/bin/env python3
"""Build the Chrome Web Store ZIP.

Only the runtime files are included — tests, tooling and store artwork are left
out (Chrome rejects packages with stray top-level folders it does not expect,
and a lean ZIP uploads faster).

Usage:
    python3 scripts/package_extension.py [--out ../../dist]
"""

from __future__ import annotations

import hashlib
import json
import os
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

INCLUDE_FILES = [
    "manifest.json",
    "background.js",
    "popup.html",
    "popup.css",
    "popup.js",
    "options.html",
    "options.css",
    "options.js",
    "privacy.html",
]
INCLUDE_DIRS = ["lib", "icons", "_locales"]


def version() -> str:
    with open(os.path.join(ROOT, "manifest.json"), encoding="utf-8") as fh:
        return json.load(fh)["version"]


def main() -> None:
    out_dir = os.path.join(ROOT, "..", "dist")
    if "--out" in sys.argv:
        out_dir = sys.argv[sys.argv.index("--out") + 1]
    out_dir = os.path.abspath(out_dir)
    os.makedirs(out_dir, exist_ok=True)

    zip_path = os.path.join(out_dir, f"domainscout-pro-extension-{version()}.zip")

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for name in INCLUDE_FILES:
            path = os.path.join(ROOT, name)
            if not os.path.exists(path):
                raise SystemExit(f"missing required file: {name}")
            zf.write(path, name)

        for folder in INCLUDE_DIRS:
            base = os.path.join(ROOT, folder)
            for dirpath, _dirnames, filenames in os.walk(base):
                for filename in sorted(filenames):
                    if filename.startswith("."):
                        continue
                    full = os.path.join(dirpath, filename)
                    rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
                    zf.write(full, rel)

    size = os.path.getsize(zip_path)
    with open(zip_path, "rb") as fh:
        digest = hashlib.sha256(fh.read()).hexdigest()
    with zipfile.ZipFile(zip_path) as zf:
        entries = zf.namelist()

    print(f"built  {zip_path}")
    print(f"size   {size / 1024:.1f} KB ({len(entries)} files)")
    print(f"sha256 {digest}")
    print("files:")
    for entry in entries:
        print("  ", entry)


if __name__ == "__main__":
    main()
