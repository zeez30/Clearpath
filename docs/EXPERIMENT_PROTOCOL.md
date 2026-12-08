# Clearpath evaluation protocol (for LO3 and LO4)

Protocol version 1.0, 8 December 2026. The aim is **technical feasibility and software-engineering trade-offs**, not proof of dyslexia-related reading benefits.

## Research question and subquestions

**Main question:** To what extent can document-aware, rule-based runtime adaptation be implemented predictably in a modular web reader while preserving extracted content and supporting extensibility?

- **RQ1:** How accurately does the pipeline extract useful document structure and detect possible deadlines and compulsory requirements?
- **RQ2:** Do document-based adaptations and manual overrides behave correctly, and what execution overhead do they introduce?
- **RQ3:** How much change is needed to extend the adaptation system, and what maintainability trade-offs appear?

## Study 1: Structure and document import

**Dataset:** At least five known/reference documents *per format* (TXT, DOCX, text-based PDF). Include normal paragraphs, labelled headings, lists, and deliberately troublesome cases such as tables, multiple columns or footnotes where applicable. Keep synthetic fixtures separate from any documents containing personal information. A scanned PDF and malformed input are expected-failure tests, not extraction successes.

**Gold standard:** Store expected ordered section headings and expected paragraph content/sequence in a manually reviewed manifest. Avoid inventing ground truth from the app's own output.

**Metrics:** (a) heading precision and recall based on matched *heading text*, not heading counts alone; (b) token-level text retention rate relative to the reference after documented whitespace normalisation; (c) reading-order violations, with examples and number of passages out of order; (d) explicit import failures and warnings. Separate results by format.

**Pass/fail examples:** A supported TXT file should import without data loss. For a malformed DOCX or scanned PDF, the program should produce a useful, non-misleading error. Failures are results to discuss.

## Study 2: Deadline/requirement detection

**Freeze the implementation** in a commit and write down the rule definitions first. Then prepare a new and hidden-from-development evaluation set of **at least 60 statements plus 10 full synthetic documents**, including varied obligation wording, optional activities, cancelled dates, dates that are not deadlines and multiple clauses. Assign labels before running the detector. Review a subset independently if a second reviewer is available; if not, disclose that the author labelled all cases.

**Metrics:** Per-class TP, FP, FN, precision `TP/(TP+FP)`, recall `TP/(TP+FN)` and F1 `2PR/(P+R)`; report micro scores, number of documents, and concrete false-positive/false-negative examples. Set explicit conventions for what counts as an actionable deadline or mandatory requirement; document ambiguous cases rather than forcing confident labels.

**Bias control:** `experiments/corpus.json`, `challenge.json` and `diagnostic-cases.json` are **development/diagnostic data only**. Never reuse their scores as estimates on unseen documents. If the unseen set is used to tune rules, it becomes development data and a new holdout is required.

## Study 3: Adaptation correctness

Create a truth table and automated tests for every branch in `suggestAdaptation()` and `getEffectiveSettings()`:

| Condition | Expected behaviour |
|---|---|
| At least two long paragraphs | Suggest guided |
| Average paragraph length greater than 320 characters | Suggest guided |
| More than 600 words and fewer than two headings | Suggest guided |
| Short, well-sectioned document | Suggest standard |
| Manual font or width override | Override wins within selected profile |
| Change profile after a manual override | Record and test whether reset is intentional or should persist |
| Import or clear a document | State and focus are reset as documented |

Check threshold boundaries (350/351 characters; 320/321 average; 600/601 words; 1/2 headings), conflicting settings, and unchanged **extracted content** after UI adjustments. Use browser tests to check that the focused element and scrolling position work with keyboard use. Do not claim preservation of raw PDF/DOCX layout.

## Study 4: Overhead and runtime performance

**Setups:** same machine, OS, browser and release build across runs. Record hardware, browser version, input format, number of words/pages, warnings, and document complexity.

**Method:** warm up 5 times, run 30 repeated trials per case for at least 3 document sizes (about 1k/5k/20k words). Time stages separately: file reading, parsing, document analysis, detection, adaptation rule selection and interface update. Report medians and p95 in milliseconds. Use a manual-only mode as the functional baseline, then measure the *additional* analysis-and-suggestion cost in the adaptive mode on identical inputs. The baseline and adaptive reading views must otherwise be functionally equivalent. Browser import times must not be substituted by the current Node microbenchmarks.

**Validity:** browser caches and different PDF layouts affect timings. Do not treat unmeasured 'reading speed' or 'user benefit' as a performance metric.

## Study 5: Maintainability and extensibility experiment (LO4)

1. Freeze a stable code baseline with `git`, test counts, and a short architecture diagram.
2. Record a change request before coding: *add sentence-level focus that can coexist with paragraph focus without changing document extraction or signal detection.*
3. Implement and measure: files touched, lines added/deleted, complexity of changed methods, duplicated code, test cases added, regressions and time spent. Use `git diff --stat` plus test logs and a short change diary.
4. If a truly equivalent hard-coded comparison is built, repeat the same task and compare modifications. Otherwise report only the modular system's modification impact, **not** unsupported claims of superiority.
5. Discuss negative findings such as new abstractions, increased state complexity and test maintenance.

## Accessibility and privacy verification

- Keyboard: every main control reachable and usable; 'jump to source' places keyboard focus appropriately; focus ring visible and not clipped; verify skipped links and focus mode.
- Contrast, small labels, reflow and zoom: inspect at desktop and mobile widths, and at browser zoom. Automated checks (such as axe) help, but do not replace manual evaluation.
- Storage and network: with a fictional document, inspect `localStorage`, `sessionStorage`, IndexedDB and application requests in DevTools. Differentiate local asset loading from actual document-content exfiltration. Document what was inspected; do not state a completed security audit.
- No recruitment is required for these software tests. Any human usability/comprehension study would require following university ethics procedures.

## Results table to populate only after running the experiments

| Experiment | Inputs | Metric | Measured result | Limitations |
|---|---|---|---|---|
| Document extraction | 5+ per format | Heading P/R, token retention, order errors | Not measured | PDF layout fidelity |
| Signal detection | Frozen independent set | Deadline/requirement P/R/F1 | Not measured | Label and corpus representativeness |
| Rule correctness | Branch/boundary truth table | Passed / total | Not measured | In-browser cases remain |
| Runtime cost | 3 sizes × 30 trials | Median/p95 by stage | Not measured | Depends on device and browser |
| Extension task | Pre-registered change request | Files, lines, complexity, regressions | Not measured | Proxy for real maintainability |
| Accessibility/privacy | Browser test checklist | Checks passed, issues found | Not measured | Not a security certification |

## Papers: safe scope of conclusions

A report could conclude that the tested implementation provides a modular proof of concept *if* browser tests substantiate it. The detector's accuracy must be reported with limitations. Do not claim actual reading improvements or superiority to AdaptForge; the latter addresses a different design-time Flutter architecture and population.
