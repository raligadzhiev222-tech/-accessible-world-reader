# Third-party software and source

The reader is licensed GPL-3.0-or-later. All third-party libraries are used unmodified under their own licenses. The build downloads their exact npm releases (integrity hashes in package-lock.json); the resulting static application includes their license notices. We bundle only Russian and English eSpeak dictionaries, and the core data manifest. No text is sent to these suppliers or to a speech service during use.

- PDF.js 6.5.438, Apache-2.0: https://github.com/mozilla/pdf.js ; npm package https://www.npmjs.com/package/pdfjs-dist/v/6.5.438 . Used for text extraction.
- fflate 0.8.4, MIT: https://github.com/101arrowz/fflate ; npm package https://www.npmjs.com/package/fflate/v/0.8.4 . Used to extract the document XML from DOCX.
- Spellophone 0.2.1, GPL-3.0-or-later: https://github.com/Spelling-Creator/spellophone/tree/f6dc436c9cd2e9cc38b0f787f7c1235aa838d7e3 ; source archive https://github.com/Spelling-Creator/spellophone/archive/f6dc436c9cd2e9cc38b0f787f7c1235aa838d7e3.tar.gz . This release explicitly pins eSpeak NG to 1.52.0 in vendor/espeak-ng.json and provides the scripts, native wrapper and patches required to build the wasm and dictionaries. Build instructions: https://spellophone.spellingcreator.org/project/building .
- eSpeak NG 1.52.0, GPL-3.0-or-later: https://github.com/espeak-ng/espeak-ng/tree/1.52.0 ; corresponding upstream source archive https://github.com/espeak-ng/espeak-ng/archive/refs/tags/1.52.0.tar.gz .

The source archive contains our entire application source, tests and build instructions. Follow the pinned Spellophone build instructions above to rebuild its engine from source. For local setup use `npm ci --ignore-scripts --omit=optional`, `npm test`, `npm run build`.
