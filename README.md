# Clearpath - Document-aware adaptive reader

A privacy-first **React + TypeScript** research prototype inspired by AdaptForge. The purpose is to investigate how document structure and user-selected needs can drive runtime interface adaptation for people who find dense digital text difficult to read or navigate, including some people with dyslexia.

This is a **software engineering research prototype**, not an evidence-based dyslexia treatment or a guarantee that every important requirement will be found.

## What the first version does

- Opens **TXT**, **DOCX**, and **text-based PDF** files directly in the browser (no server-side upload).
- Extracts paragraphs, lists and any identifiable headings into a common document structure.
- Offers four font options (Arial, Verdana, Open Sans and Tahoma), font size, line/letter spacing, line width and light/dark/high-contrast backgrounds.
- Supports paragraph focus, keyboard-friendly navigation, and clickable document headings.
- Flags **possible** dates/deadlines and mandatory language using transparent, replaceable text rules. Each flag points back to its original passage.
- Analyses paragraph length and heading structure to suggest a reading preset. The reader can accept, ignore or override the preset.
- Keeps the file contents and preferences **in React/browser memory only**. Refreshing or clearing removes them. No accounts, document database, localStorage or intentionally initiated file uploads.
- Includes a fictional demo brief so the app can be explored without importing personal information.

### Important limitations

- PDF text extraction is imperfect, especially for tables, complex layouts, footnotes and multiple columns. **Scanned PDFs are not supported.**
- Complex Word formatting is not reproduced. The application prioritises readable text and structural elements, not pixel-exact document layout.
- Detection rules are simple heuristics, not semantic understanding. **A missing flag never means a document contains no important information.**
- The suggested presets are design hypotheses. They have not been tested with people with dyslexia.
- Speech synthesis is intentionally excluded from this version, because some browser speech voices may use online services. It can be evaluated later with an explicit privacy policy.

## Run locally

Requires Node.js 22.13 or newer and npm. The initial `npm ci` downloads dependencies; **the documents you open after the app starts are not sent to the dependency registry**.

```bash
npm ci
npm run dev
```

Open the local address shown in your terminal, usually `http://127.0.0.1:5173`.

For a production bundle:

```bash
npm run build
npm run preview
```

> Do not deploy the Vite development server publicly. The project is intended for local evaluation first. Deployment requires reviewing security headers and the privacy statement.

## Test and evaluate

Run the core tests and synthetic evaluation scripts with Node.js:

```bash
npm test
npm run evaluate
node --experimental-strip-types experiments/evaluate.ts --challenge
npm run diagnose
npm run bench
```

- `npm test` checks paragraph parsing, TXT fixture import, rejected files, source references, negation, rule selection and manual preference precedence.
- `npm run evaluate` scores a **49-statement development corpus**.
- `--challenge` scores a **22-statement challenge corpus**. This set was used while refining the rules, so it is **NOT an independent holdout estimate** and should not be reported as generalisation accuracy.
- `npm run diagnose` runs a **post-review** 26-case stress set; it found known failures and is **not independent validation**.
- `npm run bench` times in-memory analysis across synthetic documents. These times exclude actual Word/PDF parsing and browser rendering.
- Reports are written to `experiments/results/` as JSON.

See `docs/EVALUATION_PLAN.md` for a plan to build a truly unseen, manually labelled external validation set before making generalisable accuracy claims.

Run the Chromium regression suite against the production bundle:

```bash
npx playwright install chromium
npm run build
npm run test:browser
```

The suite covers TXT, DOCX and text-based PDF imports, observed network and storage activity, import failures, pending import replacement and keyboard navigation. It uses fictional fixtures.

## Architecture

```text
Local file (TXT / DOCX / text-based PDF)
               |
               v
     Client-side file parsers
               |
               v
  DocumentBlock[] (text, kind, page)
               |
       +-------+-------+
       |               |
       v               v
Document analysis  Signal detection
       |               |
       v               v
 Adaptation rule   Flagged excerpt
       engine          + source ID
       |               |
       +-------+-------+
               |
               v
     React reading interface
   (user overrides take priority)
```

- `src/core/document.ts`: normalisation, TXT parsing, demo data.
- `src/core/detection.ts`: date/deadline and requirement heuristics.
- `src/core/adaptation.ts`: document statistics, preset rules, preference precedence.
- `src/parsers/importFile.ts`: browser-only file import, Mammoth DOCX conversion, PDF.js extraction.
- `src/App.tsx`: UI state, document navigation, reading settings and focus.
- `src/styles.css`: responsive reader layout and accessibility states.
- `experiments/`: labelled synthetic statements, repeatable evaluation and benchmarks.

## Privacy and security design

All opened files are handled in memory on the device. Source text is rendered using React text children rather than raw HTML. Word conversion generates intermediate HTML, but only its text and structure are read; that HTML is **never inserted into the app's live DOM**. PDF.js uses a bundled worker. No accounts, analytics, cookies or persistence APIs are implemented.

These are architectural design choices, **not a security audit**. Production deployment should verify runtime requests, downloaded dependencies, content-security policy, import limits and browser behaviour. Test network requests using browser DevTools. A local development server naturally sends app assets over localhost; this is different from uploading document contents.

## Research connection

AdaptForge models user context and applies adaptation rules to Flutter application source at design time. Clearpath deliberately investigates a different architecture: document-aware runtime presentation in React. The focus is **technical feasibility, correctness, maintainability and extensibility**. Improving reading comprehension, reducing missed requirements or offering diagnostic benefits **cannot be claimed without controlled human-participant research**.

Useful starting references:

- Wickramathilaka et al. (2025), *Adaptive and Accessible User Interfaces for Seniors Through Model-Driven Engineering*. https://doi.org/10.1007/s10515-025-00547-z
- Zorzi et al. (2012), *Extra-large letter spacing improves reading in dyslexia*. https://doi.org/10.1073/pnas.1205566109
- Schneps et al. (2013), *Shorter lines facilitate reading in those who struggle*. https://doi.org/10.1371/journal.pone.0071161
- W3C, *WCAG 2.2: Text Spacing*. https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html

## Remaining work before an assessed release

1. Extend browser coverage beyond Chromium and test with assistive technology.
2. Evaluate the tool with an **independent** corpus containing realistic documents and ambiguous language. Record false positives and false negatives.
3. Extend fixture coverage to complex document layouts and verify extraction against source documents.
4. Measure **end-to-end** import time in the browser, not just the rule engine.
5. Run a broader accessibility audit, including contrast and control sizes.
6. Complete the maintainability/extensibility experiment and write your findings honestly; see `docs/EVALUATION_PLAN.md`.
7. Check the university's submission/extension situation. The assessment brief originally listed 30 November 2026.

This source tree deliberately excludes `node_modules` and build output. Install from npm on your own computer.

## Engineering evaluation

See the [reproduction guide](experiments/evaluation/README.md) and [measured results](experiments/evaluation/RESULTS.md) for the frozen technical evaluation, fixtures and raw results.

## Code audit and research evaluation (8 December 2026)

See `docs/TECHNICAL_AUDIT.md` for reproducible findings, including the TXT-heading regression fix and detector failure modes. See `docs/EXPERIMENT_PROTOCOL.md` for the frozen test plan, comparison methodology, and the evidence still required for the assessed publication-style paper.
