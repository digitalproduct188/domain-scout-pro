#!/usr/bin/env python3
"""Pin every Flutter plugin's Android buildscript to the locally cached AGP/KGP.

Several Flutter plugins declare their own AGP/Kotlin versions in their
`android/build.gradle(.kts)`. On an offline / proxied device those versions
trigger long sdkmanager/Maven downloads. This script rewrites those classpath
declarations to the versions already used by this project (AGP 8.11.1,
Kotlin 2.2.20). It only touches the local pub cache, never the app source.

Run before `flutter build apk` on this device:
    python3 scripts/patch_pub_cache_versions.py
"""
from __future__ import annotations

import glob
import os
import re
import sys

PUB_CACHE = os.environ.get(
    "PUB_CACHE",
    os.path.expanduser("~/.pub-cache/hosted/pub.dev"),
)
AGP = "8.11.1"
KGP = "2.2.20"


def main() -> int:
    files: list[str] = []
    for pattern in ("*/android/build.gradle", "*/android/build.gradle.kts"):
        files.extend(glob.glob(os.path.join(PUB_CACHE, pattern)))
    if not files:
        print(f"No plugin Android build files found under {PUB_CACHE}")
        return 1

    changed = 0
    for path in sorted(files):
        with open(path, encoding="utf-8") as handle:
            original = handle.read()
        text = re.sub(
            r"(com\.android\.tools\.build:gradle:)\d+\.\d+\.\d+",
            r"\g<1>" + AGP,
            original,
        )
        text = re.sub(
            r"(org\.jetbrains\.kotlin:kotlin-gradle-plugin:)\$?[A-Za-z_$][A-Za-z0-9_$]*",
            r"\g<1>" + KGP,
            text,
        )
        text = re.sub(
            r"(org\.jetbrains\.kotlin:kotlin-gradle-plugin:)\d+\.\d+\.\d+",
            r"\g<1>" + KGP,
            text,
        )
        if text != original:
            with open(path, "w", encoding="utf-8") as handle:
                handle.write(text)
            print("patched", os.path.basename(os.path.dirname(os.path.dirname(path))))
            changed += 1
    print(f"Done: {changed} plugin build files patched to AGP {AGP} / KGP {KGP}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
