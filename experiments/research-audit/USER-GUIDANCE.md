# Post-evaluation user guidance

The welcome screen identifies Clearpath as a research prototype. Import guidance explains supported formats and extraction limitations, with the format text associated with the document-import group. The adjacent privacy notice describes the browser-based implementation. The Flagged panel places a headed warning outside the scrolling results, including when there are no matches. Existing entries still jump to the extracted source passage. The About section explains the academic purpose, adjustable reading settings, evidence limits and need to consult the source document.

## Files changed

| File | Change |
| --- | --- |
| `src/App.tsx` | Add and place the welcome, import, privacy, detection and About guidance. Preserve the existing import, settings and navigation handlers. |
| `src/styles.css` | Use existing contrast colours and warning treatment with readable notice sizes. Remove superseded privacy styles. |
| `index.html` | Describe the research prototype in page metadata. |
| `tests/browser.test.mjs` | Verify notice placement, persistence during flagged-list scrolling, keyboard source jumps, empty results and stricter privacy observations for all three formats. |
| `experiments/research-audit/` | Record this change and its separate verification and axe data. |

## Privacy verification

Before the UI change, the production build and eight Chromium regressions passed, including the three existing import network tests. The app entry and source were reviewed for hosted scripts, analytics, error reporting, content uploads and persistence. The production entry loads the bundled app, fonts, import libraries and PDF worker. No external analytics or error-reporting integration was found.

The final Chromium regression monitored the browser context from navigation through import, rendering and opening Flagged for each fictional TXT, DOCX and text-based PDF fixture. Only same-origin GET requests for the page and bundled assets were observed, with no request bodies, URL query strings or WebSocket connections. The tests found no local or session storage entries, cookies, IndexedDB databases or Cache Storage entries. These checks cover the tested local production bundle and fixture paths. A public hosting environment was outside the verification.

## Results

The production build passed. Core tests passed 15/15, Chromium regressions 10/10, accessibility regressions 13/13, and adaptation correctness 12/12. Nine axe scans reported zero violations, with existing incomplete checks for some icons and reader arrow controls. The accessibility suite also exercised keyboard focus, 200% and 400% browser zoom with text spacing, and emulated forced colours. Platform assistive-technology testing remains open.

See the [command and integrity logs](guidance-verification.json) and [raw accessibility results](guidance-accessibility.json). The verification matched all 52 original evaluation files and nine core/parser source and test files against their recorded SHA-256 values. Original detection, extraction, adaptation, performance and accessibility reports were preserved. The layout and copy changes can affect UI timing. Updated interface performance, if needed, requires a new measurement.
