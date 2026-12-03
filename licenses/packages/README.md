# Vendored package notices

Licence texts for code that reaches the browser but whose installed npm package
carries none, or that is not installed at all because pdfmake inlines it into
`pdfmake/build/pdfmake.js`. `scripts/generate-licenses.ts` reads them, so the
build needs no network. Files are named `<package>@<version>.txt` (`/` becomes
`__`); upgrading a package makes the generator report its notice as missing.

pdfmake 0.3.3 publishes no lockfile: for the packages it inlines that are not
installed here, the version is the newest one matching its declared (or
transitive) major range on 2026-01-18, its publication date. core-js 3.47.0 is
confirmed by the version string in the bundle.

## Provenance

- `radix-ui-primitives.txt`: https://raw.githubusercontent.com/radix-ui/primitives/fcef0668a5c827e5a4baac405474d75680f9a4eb/LICENSE
- `fontkit@2.0.4.txt`: https://raw.githubusercontent.com/foliojs/fontkit/c0e1b51dc75a209926cd93eee531f32a4046984d/LICENSE
- `html-parse-stringify@3.0.1.txt`: https://raw.githubusercontent.com/HenrikJoreteg/html-parse-stringify/ada9e1448f34a57c17e7e23ba4af6d217e3d7baf/LICENSE
- `react-remove-scroll-bar@2.3.8.txt`: https://raw.githubusercontent.com/theKashey/react-remove-scroll-bar/8ca9ba5ea52de03308fe8ced94f7b159a44d28ff/LICENSE
- `type-fest@2.19.0.txt`: https://raw.githubusercontent.com/sindresorhus/type-fest/v2.19.0/license-mit
- `svg-to-pdfkit@b091ebd.txt`: https://raw.githubusercontent.com/alafr/SVG-to-PDFKit/b091ebd4e7b7d2310eb1003511cd5de480f7e0e1/LICENSE
- `assert@2.1.0.txt`: `LICENSE` from https://registry.npmjs.org/assert/-/assert-2.1.0.tgz
- `buffer@6.0.3.txt`: `LICENSE` from https://registry.npmjs.org/buffer/-/buffer-6.0.3.tgz
- `core-js@3.47.0.txt`: `LICENSE` from https://registry.npmjs.org/core-js/-/core-js-3.47.0.tgz
- `process@0.11.10.txt`: `LICENSE` from https://registry.npmjs.org/process/-/process-0.11.10.tgz
- `file-saver@2.0.5.txt`: `LICENSE.md` from https://registry.npmjs.org/file-saver/-/file-saver-2.0.5.tgz
- `expose-loader@5.0.1.txt`: `LICENSE` from https://registry.npmjs.org/expose-loader/-/expose-loader-5.0.1.tgz
- `browserify-zlib@0.2.0.txt`: `LICENSE` from https://registry.npmjs.org/browserify-zlib/-/browserify-zlib-0.2.0.tgz
- `stream-browserify@3.0.0.txt`: `LICENSE` from https://registry.npmjs.org/stream-browserify/-/stream-browserify-3.0.0.tgz
- `util@0.12.5.txt`: `LICENSE` from https://registry.npmjs.org/util/-/util-0.12.5.tgz
- `ieee754@1.2.1.txt`: `LICENSE` from https://registry.npmjs.org/ieee754/-/ieee754-1.2.1.tgz
- `inherits@2.0.4.txt`: `LICENSE` from https://registry.npmjs.org/inherits/-/inherits-2.0.4.tgz
- `is-arguments@1.2.0.txt`: `LICENSE` from https://registry.npmjs.org/is-arguments/-/is-arguments-1.2.0.tgz
- `is-nan@1.3.2.txt`: `LICENSE` from https://registry.npmjs.org/is-nan/-/is-nan-1.3.2.tgz
- `object-is@1.1.6.txt`: `LICENSE` from https://registry.npmjs.org/object-is/-/object-is-1.1.6.tgz
- `readable-stream@3.6.2.txt`: `LICENSE` from https://registry.npmjs.org/readable-stream/-/readable-stream-3.6.2.tgz
- `string_decoder@1.3.0.txt`: `LICENSE` from https://registry.npmjs.org/string_decoder/-/string_decoder-1.3.0.tgz
- `util-deprecate@1.0.2.txt`: `LICENSE` from https://registry.npmjs.org/util-deprecate/-/util-deprecate-1.0.2.tgz
- `events@3.3.0.txt`: `LICENSE` from https://registry.npmjs.org/events/-/events-3.3.0.tgz
- `../feather-MIT.txt`: https://raw.githubusercontent.com/feathericons/feather/3dc050d97405062eba78aa57115c0a15c63abdaa/LICENSE
- `../roboto-OFL.txt`: https://raw.githubusercontent.com/googlefonts/roboto-classic/5166f3d07889bf7d3732fb72e09623d7e52f862b/OFL.txt
- `brotli@1.3.3.txt`: no upstream file; package.json declaration and standard MIT wording (brotli: plus the header of its dec/ sources)
- `dfa@1.2.0.txt`: no upstream file; package.json declaration and standard MIT wording (brotli: plus the header of its dec/ sources)
- `tiny-case@1.0.3.txt`: no upstream file; package.json declaration and standard MIT wording (brotli: plus the header of its dec/ sources)

Checked against the npm registry `gitHead` of the installed versions:

- Radix (all eleven packages share fcef066) and type-fest 2.19.0 (d07df21): the
  notice is identical to the file at that commit.
- fontkit 2.0.4 (fbf3b9e), html-parse-stringify 3.0.1 (ce46022) and
  react-remove-scroll-bar 2.3.8 (b3b1287): no LICENSE file at that commit. The
  text is the one the repository added later, at the commit linked above.
- brotli 1.3.3 (e360513), dfa 1.2.0 (3f5e603) and tiny-case 1.0.3 (5685dec): no
  licence file at that commit either; package.json there declares MIT.
