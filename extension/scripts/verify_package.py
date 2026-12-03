#!/usr/bin/env python3
"""Static checks for the packaged extension.

Run after ``package_extension.py``:

    python3 scripts/verify_package.py

It fails loudly if the ZIP would be rejected by Chrome or would break at
runtime: missing manifest targets, broken relative references inside HTML,
missing ES-module imports, or i18n keys present in one language only.
"""

from __future__ import annotations

import json
import os
import re
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DIST = os.path.join(ROOT, "..", "dist")

problems: list[str] = []
notes: list[str] = []


def fail(msg: str) -> None:
    problems.append(msg)


def check_manifest(zf: zipfile.ZipFile, names: set[str]) -> dict:
    try:
        manifest = json.loads(zf.read("manifest.json").decode("utf-8"))
    except Exception as exc:  # noqa: BLE001
        fail(f"manifest.json is not valid JSON: {exc}")
        return {}

    if manifest.get("manifest_version") != 3:
        fail("manifest_version must be 3")

    refs: list[str] = []
    action = manifest.get("action", {})
    if "default_popup" in action:
        refs.append(action["default_popup"])
    for path in (action.get("default_icon") or {}).values():
        refs.append(path)
    for path in (manifest.get("icons") or {}).values():
        refs.append(path)
    bg = manifest.get("background", {})
    if "service_worker" in bg:
        refs.append(bg["service_worker"])
    opts = manifest.get("options_ui", {})
    if "page" in opts:
        refs.append(opts["page"])

    for ref in refs:
        if ref not in names:
            fail(f"manifest references missing file: {ref}")

    if "default_locale" in manifest:
        for loc in ("en", "ar"):
            if f"_locales/{loc}/messages.json" not in names:
                fail(f"missing _locales/{loc}/messages.json")

    perms = set(manifest.get("permissions") or [])
    for broad in ("tabs", "history", "webRequest", "<all_urls>"):
        if broad in perms:
            fail(f"over-broad permission present: {broad}")

    for host in manifest.get("host_permissions") or []:
        notes.append(f"host permission: {host}")

    return manifest


def check_html(zf: zipfile.ZipFile, names: set[str], page: str) -> None:
    html = zf.read(page).decode("utf-8")
    for match in re.finditer(r'(?:src|href)="([^"#:]+)"', html):
        ref = match.group(1)
        if ref.startswith(("http", "//", "data:", "mailto:")):
            continue
        base = ref.split("#")[0].split("?")[0]
        if base and base not in names:
            fail(f"{page} references missing file: {base}")


def check_imports(zf: zipfile.ZipFile, names: set[str], script: str) -> None:
    source = zf.read(script).decode("utf-8")
    for match in re.finditer(r'from\s+[\'"](\.{1,2}/[^\'"]+)[\'"]', source):
        ref = match.group(1)
        base = os.path.normpath(os.path.join(os.path.dirname(script), ref)).replace(os.sep, "/")
        if base not in names:
            fail(f"{script} imports missing module: {base}")


def check_i18n_keys(zf: zipfile.ZipFile, names: set[str], pages: list[str]) -> None:
    source = zf.read("lib/i18n.js").decode("utf-8")
    # Split the two dictionaries on the ar: / en: markers.
    ar_block = source.split("ar:", 1)[-1].split("en:", 1)[0] if "en:" in source else source
    en_block = source.split("en:", 1)[-1] if "en:" in source else source
    ar_keys = set(re.findall(r"^\s{4}([a-zA-Z][\w]*):", ar_block, re.M))
    en_keys = set(re.findall(r"^\s{4}([a-zA-Z][\w]*):", en_block, re.M))

    # Drop keys that only exist because the split cut a dictionary mid-way.
    only_ar = ar_keys - en_keys
    only_en = en_keys - ar_keys
    for key in sorted(only_ar):
        fail(f"i18n key '{key}' exists in ar but not en")
    for key in sorted(only_en):
        fail(f"i18n key '{key}' exists in en but not ar")

    used: set[str] = set()
    for page in pages:
        html = zf.read(page).decode("utf-8")
        used |= set(re.findall(r'data-i18n="([\w]+)"', html))
        used |= set(re.findall(r'data-i18n-placeholder="([\w]+)"', html))
    for key in sorted(used - ar_keys):
        fail(f"HTML uses i18n key '{key}' that is not defined")

    notes.append(f"i18n keys: {len(ar_keys)} ar / {len(en_keys)} en, {len(used)} used in HTML")


def check_messages(zf: zipfile.ZipFile, manifest: dict) -> None:
    for loc in ("en", "ar"):
        path = f"_locales/{loc}/messages.json"
        if path not in zf.namelist():
            continue
        data = json.loads(zf.read(path).decode("utf-8"))
        for key in ("appName", "appDesc"):
            if key not in data:
                fail(f"{path} missing '{key}'")
        desc = data.get("appDesc", {}).get("message", "")
        name = data.get("appName", {}).get("message", "")
        if len(desc) > 132:
            fail(f"{path}: description is {len(desc)} chars (max 132)")
        if len(name) > 45:
            fail(f"{path}: name is {len(name)} chars (max 45)")
        notes.append(f"{loc}: name {len(name)} chars, description {len(desc)} chars")


def main() -> None:
    zips = sorted(
        os.path.join(DIST, f) for f in os.listdir(DIST) if f.endswith(".zip")
    ) if os.path.isdir(DIST) else []
    if not zips:
        print("no ZIP found — run scripts/package_extension.py first")
        raise SystemExit(1)
    path = zips[-1]
    print(f"checking {os.path.basename(path)}")

    with zipfile.ZipFile(path) as zf:
        names = set(zf.namelist())
        if "manifest.json" not in names:
            fail("manifest.json missing from the archive root")
        manifest = check_manifest(zf, names)
        for page in ("popup.html", "options.html", "privacy.html"):
            if page not in names:
                fail(f"missing page: {page}")
            else:
                check_html(zf, names, page)
        for script in ("popup.js", "options.js", "background.js", "lib/api.js"):
            if script not in names:
                fail(f"missing script: {script}")
            else:
                check_imports(zf, names, script)
        check_i18n_keys(zf, names, ["popup.html", "options.html"])
        check_messages(zf, manifest)

        # A stray top-level folder is the most common upload rejection.
        tops = {n.split("/")[0] for n in names}
        for top in sorted(tops):
            if top in {"test", "scripts", "store", "node_modules", "__MACOSX"}:
                fail(f"development folder included in package: {top}/")

    for note in notes:
        print("  note:", note)

    if problems:
        print("\nFAILED")
        for problem in problems:
            print("  -", problem)
        raise SystemExit(1)

    print("\nOK — package is self-consistent and ready to upload")


if __name__ == "__main__":
    main()
