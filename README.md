# Доступный мир / Accessible World Reader

**Version 0.1.0 — early prototype**

A free, local-first web reader for people who prefer listening or need larger, higher-contrast text. It reads text from files you choose and text you paste. It is not a replacement for a full screen reader.

## Возможности / Features

- TXT/Markdown (UTF-8, UTF-16 BOM, legacy Windows-1251), DOCX, and text-based PDF up to 20 MB.
- Text-to-speech using local browser voices plus an embedded offline Russian and English eSpeak NG fallback, with adjustable speed, pause, stop, and fragment navigation.
- Large, labeled controls, keyboard navigation, visible focus, light/dark/high-contrast themes and adjustable text size.
- Local document processing. No account, telemetry, file uploads, or document history.
- Russian interface; other languages can be read using installed voices. An English interface and user testing are roadmap items.

## Run locally

Requires Node.js 24+ and npm. The dependencies are downloaded at build time, then the static app can be served without internet access.

```sh
npm ci --ignore-scripts --omit=optional
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8080 in a browser with speech synthesis support. On Windows, use `py -m http.server 8080 --bind 127.0.0.1 --directory dist`. Use a local OS voice or the built-in eSpeak NG backup. The browser may not expose all voices installed on a device.

## Privacy and limitations

Documents are parsed in the browser, not uploaded; the app makes same-origin requests for bundled parser assets. No analytics, cloud speech service, local document persistence, or external accounts. The built-in backup voice loads bundled speech-engine assets from the app origin, then runs locally in the browser; it has a mechanical sound. It does not send text away. The system/browser is outside the app's control. Use offline mode to verify.

Scanned PDFs need OCR, which is not yet implemented. Password-protected PDFs are not supported. Complex PDF reading order, charts, equations, footnotes, tables, and Word layouts may not be reproduced accurately. For important documents, compare the extracted text with the original. Files are limited to 20 MB; PDF to 500 pages; extracted text to one million characters. The interface uses semantic HTML and keyboard controls, but has not yet been audited against WCAG or tested by people using assistive technologies.

## Roadmap

- Test with NVDA, VoiceOver, TalkBack and keyboard-only users with lived experience.
- Improve PDF reading order; add offline OCR after review.
- English UI and translation resources.
- Accessibility feedback and automated regression tests.

Feedback is welcome. Use anonymized sample documents; never attach private data.

## Development and license

Core source lives in `src/`. Run `npm test` before submitting changes. `npm run build` produces static files in `dist/`. PDF.js (Apache-2.0), fflate (MIT), and Spellophone/eSpeak NG (GPL-3.0-or-later) retain their licenses. The project is distributed under GPL-3.0-or-later; see LICENSE and THIRD_PARTY_NOTICES.md. This permits copying, use and improvements; distributed modifications must retain the applicable GPL terms. The source and dependency build instructions are available alongside the demo.
