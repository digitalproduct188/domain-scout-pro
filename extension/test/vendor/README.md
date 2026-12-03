# test/vendor

`linkedom.mjs` is a **test-only** dependency used by `test/node-harness.mjs` to
run `popup.js` against a real DOM in Node (no browser needed).

* Package: [linkedom](https://github.com/WebReflection/linkedom) v0.18.15
* License: ISC
* Built by esm.sh (`linkedom@0.18.15?bundle`), single self-contained file.

The `test/` folder is **not** included in the Chrome Web Store ZIP
(see `scripts/package-extension.sh`). You can delete the vendor file if you prefer
`npm i linkedom` on your own machine — the harness resolves either.
