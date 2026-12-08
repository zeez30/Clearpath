# Clearpath engineering evaluation

**Research question**  
How effectively can a modular, rule-based architecture support document-aware interface adaptation while maintaining software correctness, performance and extensibility?

The [original protocol](../../docs/EXPERIMENT_PROTOCOL.md) and [technical audit](../../docs/TECHNICAL_AUDIT.md) are historical records. This directory contains the execution methodology and evidence. The extension task below supersedes the proposed sentence-focus feature for this evaluation.

## Reproduce

From the project directory, on Node 24 with npm, Git, Python 3 and Playwright Chromium available:

```sh
npm ci
npx playwright install chromium
python experiments/evaluation/make-fixtures.py
npm run build
node experiments/evaluation/baseline.mjs experiments/evaluation/results/baseline-rerun.json
node experiments/evaluation/detection.mjs
node experiments/evaluation/run-adaptation.mjs
node experiments/evaluation/browser.mjs
node experiments/evaluation/extension.mjs
node experiments/evaluation/summarize.mjs
```

On Windows, `py` can replace `python`. The held-out labels are inputs. Leave them unchanged when reproducing this run. The browser and detection scripts overwrite their corresponding result JSON files. Retain a copy if comparing machines or source versions. Run the performance script on its own and record significant background activity. Add `--without-benchmark` to rerun only extraction and accessibility. The baseline script records check output and exit status, even on failure. The separate `baseline-rerun.json` path preserves the original pre-evaluation dependency snapshot. The extension script validates its original source anchors against that snapshot and uses a disposable copy under the ignored `.vite` directory. The [first run](results/extension-pilot.json) used a path under `node_modules`, where Node refused to strip TypeScript types. The recorded rerun uses the same patch outside `node_modules`.

## Baseline and controls

The archived [baseline](results/baseline.json) records the source/configuration/test hashes, lockfile hash, resolved direct dependencies, hardware, runtime and full console output. Git reported that this directory was outside a repository, so the commit field is null. The SHA-256 manifest identifies the measured source files. The original dependency snapshot was recorded before adding axe-core as an evaluation-only development dependency. No application source was altered for the main experiments.

See [measured results](RESULTS.md) for all studies. The [benchmark pilot log](results/benchmark-pilot.txt) records a harness timeout before the measured run.

## Detection

The two holdout files were authored and labelled for this evaluation before prediction. The 60 stand-alone statements cover two positive classes, both labels and negative cases. The ten complete fictional documents each contain a title and four passages. Exact normalised text overlap is checked against the three development/diagnostic corpora and within the holdout. The evaluated rules were frozen. The holdout is synthetic, single-labelled and produced by an author familiar with the system. It is independent of rule tuning, with no external rater or population sampling.

A deadline label denotes an operative time limit or a scheduled action, including relative cut-offs. A requirement label denotes a compulsory action, eligibility condition or unequivocal instruction. Both apply when the passage provides independent evidence for both aspects. Ordinary dates, hypothetical or superseded deadlines and optional activities receive neither label unless a separate clause qualifies. Bare requests paired only with dates were coded as timing signals in several examples. Directive strength and scheduling are judgement calls, so plausible alternative labels should be recorded in a separately versioned review rather than silently changed for this run.

The statement track invokes the existing statement classifier. The document track constructs document blocks and invokes the block detector with source references. It isolates detection from extraction. The unit is a statement or document passage, and each binary label is scored independently. Precision is TP/(TP+FP), recall is TP/(TP+FN) and F1 is 2TP/(2TP+FP+FN). Zero denominators produce null. Micro scores pool TP, FP and FN across labels within each track. Raw predictions, signal matches and every error are retained.

## Extraction

The fixture generator writes each source and its expected passage order from an authored reference. It never uses the reader's output as ground truth. Five positive fixtures per format share ordinary notice, checklist, wrapped-text and unstructured cases. The final fixture adds accented TXT, a DOCX table, or a two-column PDF with column-wise ground truth. Two negative cases cover an image-only PDF (a minimal embedded bitmap, not a real scan) and malformed Word data. Fixture SHA-256 digests and raw returned blocks, warnings and errors are retained.

Heading precision and recall match whitespace-normalised heading text with multiplicity. Text retention matches case-sensitive Unicode letter, mark and number tokens with multiplicity and disregards punctuation. Order is scored separately by counting inversions among located reference passages. A passage must match a contiguous token sequence. Missing or fragmented passages are listed and excluded from inversion counts. The fixtures use distinct passages, so first-occurrence matching is sufficient here. Retention can be perfect while heading classification, list structure or reading order fails. The output preserves block kinds for inspection. This is coverage of targeted layouts, with no claim about layout fidelity on arbitrary documents.

## Performance

The probe is a separate production Vite entry using the same importer, detector and adaptation modules. It never ships with the reader. Each format uses the same generated input words at 1,000, 5,000 and 20,000 words, formatted for that container. Each cell has five warm-ups followed by 30 sequential trials with hot assets. Fresh in-memory File objects are created each time. The PDF parser still creates a new loading task for each import. Browser file system selection, fixture generation, downloads, cold startup, human activity and display paint are outside these timings.

The probe times total import, the awaited File read calls, analysis including detection, and rule selection plus settings resolution. Extraction residual subtracts the intercepted File-read time from total import and therefore contains parse, normalisation, worker lifecycle and orchestration. Stand-alone detection is a separate repeated invocation on the same extracted blocks, already warmed by analysis. The adaptive processing overhead relative to import-only is the separately timed analysis plus adaptation stages. There is no separate manual-only UI variant. The actual production app also measures file-input dispatch to the React heading mutation, separately from the probe. This includes import, analysis and UI commit. Each row retains raw samples, input bytes and actual words, block count and PDF pages. Reports include median, nearest-rank p95, IQR and range in milliseconds. Values at zero reflect timer resolution.

## Adaptation and extension

The evaluation suite checks thresholds, rule precedence, manual values including zero and false, settings changes, preserved extracted text, and profile/import/clear reset behaviour. The [controlled change request](EXTENSION-REQUEST.md) defines one new rule and its expected precedence. The [patch](extension.patch) affects the isolated variant. The runner records the changed modules, lines, elapsed automated setup/copy time and regression logs. Automated setup time is not developer effort or a comparison to another architecture.

## Accessibility

Axe waits for fonts and finite animations to settle and runs the recorded WCAG A/AA tag set on desktop welcome, desktop Guided with Flagged open, and mobile-sized High contrast. Raw results retain element selectors, failure details, passes and incomplete checks. Keep incomplete findings separate from violations. Automated checks and existing keyboard tests are partial evidence.

Manual work remains for keyboard-only navigation and focus visibility, skip-link behaviour, focus movement and scroll positioning, screen-reader announcements and reading order (including heading and list semantics), 200% zoom and narrow reflow, touch targets, text-spacing overrides, forced colours and every reader theme. Repeat the checks with real browsers and assistive technologies, including sessions with long documents and import errors. Contrast failures are recorded in the results without changing the frozen app.
