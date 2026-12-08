# Clearpath independent research audit

This bundle separates the original engineering evaluation from the subsequent accessibility corrections. The detector, adaptation rules, importers and React components are the evaluated versions. The current stylesheet is a post-evaluation change. No participant study or academic paper is included.

## Architecture

| Layer | Key modules | Responsibility |
| --- | --- | --- |
| Browser input | [App.tsx](../../src/App.tsx), [importFile.ts](../../src/parsers/importFile.ts) | Accept files, keep session state in memory, reject unsupported inputs, parse TXT, convert DOCX with Mammoth, extract text from PDF using a bundled PDF.js worker |
| Document model | [document.ts](../../src/core/document.ts), [types.ts](../../src/core/types.ts) | Normalise text and represent ordered blocks with IDs, kinds and optional PDF pages |
| Detection | [detection.ts](../../src/core/detection.ts) | Match possible deadlines and obligations and retain links to their source blocks |
| Adaptation | [adaptation.ts](../../src/core/adaptation.ts) | Compute document statistics and signals, recommend a reading preset, merge user overrides |
| Presentation | [App.tsx](../../src/App.tsx), [styles.css](../../src/styles.css) | Render extracted text, outline, flags and reading controls. Apply the chosen style in the browser |
| Verification | [Core tests](../../src/core), [Browser tests](../../tests), [Evaluation scripts](../evaluation) | Run deterministic domain regressions, built-app browser checks and separate research experiments |

The pipeline is file → extracted blocks → statistics and signals → suggested preset → user-controlled reader. The analysis module directly calls detection. The rule engine uses ordered conditions within the adaptation module.

## Evidence map

| Evidence | Original artifacts |
| --- | --- |
| Protocol and method | [Experiment protocol](../../docs/EXPERIMENT_PROTOCOL.md), [executed methodology and commands](../evaluation/README.md) |
| Baseline and dependency fingerprint | [Version, hashes and test logs](../evaluation/results/baseline.json) |
| Detector stimuli and labels | [Statements](../evaluation/holdout-statements.txt), [fictional documents](../evaluation/holdout-documents.json) |
| Detector predictions and errors | [Raw predictions](../evaluation/results/detection.json) |
| Extraction reference and derived output | [Reference manifest](../evaluation/fixtures/reference.json), [fixtures](../evaluation/fixtures), [raw extraction](../evaluation/results/extraction.json) |
| Performance | [Raw trials and summaries](../evaluation/results/performance.json), [benchmark pilot timeout](../evaluation/results/benchmark-pilot.txt) |
| Adaptation and extension | [Adaptation tests and logs](../evaluation/results/adaptation.json), [change request](../evaluation/EXTENSION-REQUEST.md), [patch](../evaluation/extension.patch), [successful extension run](../evaluation/results/extension.json), [failed extension harness pilot](../evaluation/results/extension-pilot.json) |
| Accessibility | [Original axe scans](../evaluation/results/accessibility.json), [updated axe and browser results](accessibility-updated.json), [element-by-element comparison and limits](ACCESSIBILITY.md) |

The [original results report](../evaluation/RESULTS.md) and original raw files are preserved. [The SHA-256 manifest](original-evidence-sha256.json) covers the original evaluation subtree. The post-correction verifier checked every listed file before and after the regression commands.

## Original measured results

### Detection

The two tracks used 60 isolated statements and 40 passages in 10 fictional documents, respectively. Labels were frozen before scoring, separate from development examples. Precision is TP/(TP+FP), recall is TP/(TP+FN), and F1 is 2TP/(2TP+FP+FN). Values below are copied from the original report.

| Track | Label | TP | FP | FN | Precision | Recall | F1 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Statements | Deadline | 16 | 6 | 9 | 72.7% | 64.0% | 68.1% |
| Statements | Requirement | 17 | 4 | 8 | 81.0% | 68.0% | 73.9% |
| Document passages | Deadline | 4 | 4 | 6 | 50.0% | 40.0% | 44.4% |
| Document passages | Requirement | 10 | 2 | 5 | 83.3% | 66.7% | 74.1% |

### Extraction

| Format | Imported | Token retention | Heading precision / recall | Order inversions |
| --- | ---: | ---: | ---: | ---: |
| TXT | 5/5 | 100% | 100% / 100% | 0 |
| DOCX | 5/5 | 100% | 100% / 100% | 0 |
| Text PDF | 5/5 | 100% | 75% / 50% | 3 |

Token retention matches normalised Unicode tokens with multiplicity. Heading scoring matches reference heading strings and reading order separately. The malformed DOCX and image-only PDF failed as expected. The DOCX error exposed low-level ZIP wording. The PDF checklist was flattened to paragraphs and the two-column PDF interleaved passages. These are fixture results.

### Performance

The original environment was Windows 11 Home x64, Ryzen 5 5500, 12 logical CPUs, 15.8 GiB RAM, Node 24.18.0 and headless Chromium 159.0.8154.6. Each cell has five warm-ups and 30 measured hot-asset trials. Times are milliseconds and show median / IQR / nearest-rank p95 for total import, copied from the original report. The [full stage table](../evaluation/RESULTS.md#performance) includes file read, extraction residual, analysis, adaptation and the production UI commit. A reported 0.00 ms for adaptation reflects timer resolution.

| Format | 1,000 words | 5,000 words | 20,000 words |
| --- | ---: | ---: | ---: |
| TXT | 0.60 / 0.10 / 0.80 | 2.00 / 0.30 / 2.40 | 7.75 / 0.80 / 9.30 |
| DOCX | 30.85 / 3.00 / 37.30 | 30.90 / 2.40 / 35.40 | 34.50 / 2.00 / 39.00 |
| PDF | 75.00 / 2.30 / 86.30 | 95.50 / 2.10 / 103.60 | 135.95 / 4.20 / 141.20 |

### Correctness and extensibility

The original production build, 15 core tests, eight Chromium tests and 12 adaptation checks passed. The isolated extension adds a Guided suggestion when a document contains at least six list items and list items are at least half the reading blocks. Existing rules retain precedence. The patch adds four lines to `src/core/adaptation.ts`, one line to `src/core/types.ts` and 25 lines to the adaptation test file. Its final build, 19 core tests, eight Chromium tests and 12 adaptation checks passed. The first run failed because Node type stripping does not work under `node_modules`. The rerun relocated the same patch outside that directory. The experiment measures modification impact for this change request.

## Post-evaluation change

| File or directory | Purpose |
| --- | --- |
| `src/styles.css` | Improve low-contrast text and indicators using darkened existing hues. Improve field/button borders and reader focus colours. Keep selected flags visible with a dashed marker. Provide forced-colours states and allow the header, long filename and recommendation controls to reflow. |
| `tests/accessibility.test.mjs` | Reproduce axe states and check all themes, preference extremes, warning/error states, keyboard focus, icon/switch contrast, forced colours and real Chromium zoom with text spacing. |
| `package.json` | Add the `test:accessibility` command for the existing axe-core and Playwright development dependencies. |
| `experiments/research-audit/` | Preserve a hash-verified baseline stylesheet, original evidence fingerprints, updated raw results, verification logs, audit notes and reproduction scripts. |

The initial post-correction test run passed the three original axe scans but failed four theme assertions and the 400% check. The theme probes sampled colours during CSS transitions, and Chromium returned 3.9999999999999996 for 400%. The harness now settles transitions and compares the reported zoom within a narrow floating-point tolerance. A [later verification run](verification-pilot.json) failed the added icon/switch probe because of an escaped numeric regex in the test. The [final verification log](verification.json) records the rerun after fixing the probe.

The stylesheet can affect rendering, reflow and UI commit cost. A new performance evaluation is necessary before quoting timing results for this updated build. The parser, detector and adaptation implementation and dependencies were untouched, so the existing extraction, detection and rule results still describe those components and the specified inputs. No updated performance or detector results were generated.

## Reproduce

From the repository root, use the lockfile and install Playwright Chromium:

```sh
npm ci
npx playwright install chromium
node experiments/research-audit/verification.mjs
node experiments/research-audit/compare-accessibility.mjs
```

These commands update post-correction reports only. For the original studies, use a **disposable copy** of the repository, restore [the baseline stylesheet](baseline-styles.css) to `src/styles.css` in that copy, and follow the [original evaluation commands](../evaluation/README.md). Those commands write original report paths. The archived stylesheet matches the SHA-256 value in the original baseline. The checkout has no Git metadata, so the recorded hashes are the source identifier. The original build used the frozen app code and the dependency versions documented in the baseline. Axe was added as an evaluation-only dependency before the original accessibility scan.

## Weaknesses and threats to validity

- Detection uses simple wording rules. Dates in examples or cancelled events can be flagged, while implicit deadlines and obligations can be missed. Labels were supplied by one author familiar with the system. Neither the samples nor the labels independently represent a target population.
- The extraction set is small and synthetic. PDF token retention can coexist with broken structure and reading order. Scans with no text are outside supported input, and complex layouts remain a weakness.
- Performance is specific to the recorded machine, browser, cache state and input complexity. File selection, cold asset downloads and final display paint were outside the measured interval. There was no competing architecture or manual-only UI variant.
- One extension task establishes a concrete change footprint. It does not measure future developer effort or establish superiority to another design.
- Automated accessibility scans and browser assertions cover selected states. Screen readers, platform forced-colours themes, real touch interaction and longer real documents still need manual verification. See [the accessibility comparison](ACCESSIBILITY.md).
- Browser-only parsing and test observations support a local-processing design claim. They do not establish security certification or privacy guarantees for all deployments.

## Claims supported by the evidence

- The evaluated build passed the recorded software checks on the specified environment, and separate post-correction checks covered the updated stylesheet.
- Clearpath imported the supported fixtures with the recorded text and structure outcomes. The held-out detector results document both missed and spurious signals.
- The existing architecture accommodated the isolated list-density rule with the recorded production and test changes.
- The three original axe states had zero reported violations after the corrections. The recorded incomplete checks still require review.

## Claims outside the evidence

- Improved reading speed, comprehension, fewer missed requirements or other outcomes for people with dyslexia.
- Generalised detection accuracy or complete extraction from arbitrary documents.
- WCAG conformance, cross-browser accessibility or usability across assistive technologies.
- Performance of the updated interface, broad maintainability superiority or independently certified privacy.
