# Third-party components

Every runtime dependency is **pinned and self-hosted** under `assets/`. A bundle
makes no request to a CDN or model host, so it works offline on a kiosk and doesn't
change under a client. `npm run lint` checks every file below against its SHA-256,
and fails if a file is vendored without a row here.

## MediaPipe Tasks Vision 0.10.20 (Google), Apache License 2.0

- Source: npm `@mediapipe/tasks-vision@0.10.20` (`npm pack`). It was previously
  loaded from jsDelivr at the same version.
- Licence: Apache-2.0, as declared in the package's `package.json` (copied
  alongside). Project: <https://github.com/google-ai-edge/mediapipe>, whose
  `LICENSE` is Apache 2.0.
- Attribution: keep this file and the copied `package.json` with any redistribution.

| file | sha256 |
|---|---|
| `assets/vendor/mediapipe/tasks-vision-0.10.20/vision_bundle.mjs` | `964e1a8ec2a3d1a662138cbe113a99f29de67714e9ee032cf61259a211041dfd` |
| `assets/vendor/mediapipe/tasks-vision-0.10.20/wasm/vision_wasm_internal.js` | `4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb` |
| `assets/vendor/mediapipe/tasks-vision-0.10.20/wasm/vision_wasm_internal.wasm` | `f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7` |
| `assets/vendor/mediapipe/tasks-vision-0.10.20/wasm/vision_wasm_nosimd_internal.js` | `927def7b465c51b86e4b3060f93646aca4e27121f4b8fc0483786e407ea9cf1f` |
| `assets/vendor/mediapipe/tasks-vision-0.10.20/wasm/vision_wasm_nosimd_internal.wasm` | `3821ea9b1f7fb8c549ef2a064ef5c85750bf375c545a49fd6eea0df44a95f1f4` |

## MediaPipe Hair Segmenter model, float32 v1 (Google), Apache License 2.0

- Source: `https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/1/hair_segmenter.tflite`.
  The app used to fetch `…/float32/latest/…`. On 2026-12-23 `latest` and `1`
  were byte-identical, so the pin changes nothing.
- Licence: Apache-2.0. The model's official card on Hugging Face
  (<https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-Hair>,
  linked from Google's Image Segmenter guide at
  <https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter>)
  declares `license: apache-2.0` and lists the same SHA-256. The older model-card
  PDF (Google Drive) is the source for intended-use and fairness notes.
- Use: on-device hair segmentation only. Frames never leave the device.

| file | sha256 |
|---|---|
| `assets/models/hair_segmenter.float32.v1.tflite` | `2628cf3ce5f695f604cbea2841e00befcaa3624bf80caf3664bef2656d59bf84` |

## PocketBase JavaScript SDK (UMD build), MIT

- Source: <https://github.com/pocketbase/js-sdk> (`dist/pocketbase.umd.js`),
  vendored 2026-08-14. The file carries no version banner.
- Licence: MIT © Gani Georgiev.

| file | sha256 |
|---|---|
| `assets/vendor/pocketbase.umd.js` | `2b3a9b917b3f9c84c116e98c647540f728e1974e88e297696760c6906a6f17c8` |

## QR Code Generator for JavaScript, MIT

- © 2009 Kazuhiko Arase, <http://www.d-project.com/>. Licence: MIT (header of the file).
- "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

| file | sha256 |
|---|---|
| `assets/vendor/qrcode.js` | `18ae399f81182bc9de916e9c77b195df20cc58d6f2d55a62b085a299f1bf1780` |

## Not part of any build

`gettyimages-983350002-640_adpp.mp4` and
`stock-footage-young-woman-shaking-her-head-and-make-her-hair-dance.webm` in the
repo root are local test clips under **Getty Images / Shutterstock licences**. They
are git-ignored (`*.mp4`, `*.webm`), no app file references them (`npm run lint`
checks), and `scripts/build.mjs` copies only an allow-list of app files and refuses
to finish if a bundle contains any `getty` / `shutterstock` / `stock-footage` /
`.mp4` / `.webm` / `.mov` file. Never commit or deploy them.

## Client material

`clients/<client>/` holds each client's own logo, product names and copy. That
material belongs to the client and is licensed to us for their deployment only. It
is not covered by the licences above.
