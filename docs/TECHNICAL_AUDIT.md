# Clearpath: technical baseline audit

Audit date: 8 December 2026. Scope: files in this repository, not a verified browser deployment. This is an engineering audit **of a prototype**, not evidence that the interface improves reading outcomes for people with dyslexia.

## Research alignment

**Proposed research question:** To what extent can a modular, document-aware rule system support predictable runtime reading adaptations while preserving extracted content and remaining maintainable and extensible?

The original AdaptForge publication addresses model-driven **design-time** adaptation of Flutter applications for older users. Clearpath is a distinct, **runtime** React/TypeScript prototype inspired by modelling context and rules. Clearpath does not implement AdaptForge's DSL or source-code transformation system. Dyslexia-specific benefit has not been measured.

## Architecture inspected

| Module | Responsibility | Current status |
|---|---|---|
| `src/parsers/importFile.ts` | Client-side TXT, DOCX and PDF extraction | TXT import exercised; DOCX/PDF need dependency install and browser tests |
| `src/core/document.ts` | Normalised text blocks, heading heuristic and stable block IDs | Tested; found and fixed missing headings for short section labels |
| `src/core/detection.ts` | Sentence-based deadline and requirement rules | Runs; several known false positives and false negatives |
| `src/core/adaptation.ts` | Document statistics, presets and precedence rules | Unit tested for basic branches; boundary coverage incomplete |
| `src/App.tsx` | State, navigation, reading settings, rendering | Written, but production build/browser behaviour not validated |
| `experiments/` | Synthetic classifier evaluations and in-memory benchmarks | Executes; no independent holdout or end-to-end import benchmark yet |

**Strengths:** Separate import, document model, detection and adaptation logic. Source passage IDs connect flags to the reading view. Manual settings take precedence while a profile is selected. No persistence or upload routines are deliberately implemented.

**Architecture caveat:** `analyseDocument()` calls `detectSignals()` directly, so document statistics and signal detection are coupled in that function. Preset rules are nested in `suggestAdaptation()` rather than a declarative, extendable rule registry. These are plausible refactoring opportunities, but their effect on maintainability needs to be **measured**, not assumed.

## Verified work and test findings

1. Existing initial suite: **11/11 pass** on core logic.
2. Reproduced TXT fixture issue: 5 intended headings (title plus four section labels) produced only 1 heading. The four short headings were merged into nearby body paragraphs.
3. Updated the TXT heading heuristic to recognise a short, blank-line-delimited heading even when body text follows immediately. Added import/validation regression tests. **13/13 tests now pass**. This fix might misclassify other short lines and therefore needs wider corpus testing.
4. Initial synthetic development corpus: 49 statements with reported 100% scores. The examples influenced rule development, **so this is not unbiased accuracy**.
5. New 26-case **post-review diagnostic stress set**: **18/26 exact labels**, with deadline P=71.4%, R=62.5%, F1=66.7%; requirement P=100.0%, R=72.7%, F1=84.2%. This set was *constructed after reviewing the code*, so it is a debugging aid, **not an independent validation sample**.
6. Existing Node benchmark: around 836 / 4,142 / 16,530 words. Measures only in-memory analysis and rules. It **does not** measure Word/PDF import, React rendering or reading effectiveness.
7. Full dependency install attempted. npm registry could not be reached (`EAI_AGAIN`). Therefore `npm run build`, complete type-checking, and browser-based DOCX/PDF imports remain **unverified**. The first type-check attempt also exposed two unused declarations; those were removed, but a full type-check still requires React dependencies.

### Examples of diagnostic failures

| Input pattern | Expected | Current outcome |
|---|---|---|
| `The workshop is optional, but the report must include the final tests.` | Requirement | Missed: negation applied to whole sentence |
| `Applications close on 14 January 2027.` | Deadline | Missed: phrasing not covered |
| `The deadline was cancelled on 21 October 2026.` | None | False positive |
| `No submission deadline has been announced.` | None | False positive |
| `Submit the signed declaration with your assignment.` | Requirement | Missed: imperative not covered |

All diagnostic cases, labels and predictions are in `experiments/diagnostic-cases.json`, `diagnose.ts`, and `results/diagnostic-results.json`.

## Prioritised deficiencies

### Blocking before using results as research evidence

1. **Production build and real import verification**: install dependencies in an environment with network access; run `npm run build`; test TXT, DOCX and PDF examples in the browser. Do not equate passing Node tests with a working app.
2. **Document integrity**: real DOCX/PDF structures, reading order, tables and heading identification are not yet scored against reference material. React displays extracted text, not the original file verbatim.
3. **Independent validation**: create and freeze a *new* labelled evaluation set before tuning detection further. The shipped samples are contaminated by development.
4. **Accessibility testing**: keyboard navigation and focus after jumping to a paragraph, screen-reader tab semantics, control target sizes and contrast are not yet audited. Several settings-panel labels use 10-12px fonts, a concern for an accessibility tool.
5. **Maintainability experiment**: no pre-registered extension/change task has been performed or quantified yet.

### Important engineering improvements

- **False negatives due to sentence-wide negation:** current rule returns `[]` for an entire sentence if any optional/negated phrase is present, even when a separate clause is mandatory.
- **False positives from generic `deadline`:** statements about cancellation, unknown or future tentative deadlines can be flagged as actionable.
- **More detection patterns needed:** some 'applications close ...' and 'is due ...' formulations are missed. Rules are a transparent baseline, not a semantic understanding system.
- **Focus behaviour:** source-jump functions scroll to an element, but do not move keyboard focus to it. Setting `tabIndex=0` on every paragraph may also cause excessive tab stops.
- **Async state race:** clearing or opening a demo document during a slow import may be overwritten when the old import finishes; cancellation/versioning should be added.
- **Privacy:** not using storage/upload APIs in the source is a design intention, not a completed network/security verification.
- **PDF layout:** line grouping is mainly based on y-coordinate and simple heading-size rules, which may reorder multi-column pages and flatten tables.

## What the final paper can fairly claim now

- A modular research prototype and a replicable set of **core logic tests** exist.
- A TXT heading-import bug was identified using a fixture and addressed with regression tests.
- A reproducible post-review diagnostic evaluation exposes several rule-detector failure modes.
- A technical evaluation protocol has been specified.

## What the paper cannot claim yet

- That the full React/PDF/DOCX app successfully builds or works across browsers.
- That 100% on the development corpus is generalisable detection accuracy.
- That users with dyslexia read faster, comprehend better or miss fewer requirements.
- That runtime adaptation is empirically easier to maintain than another implementation.
- That imported document text is always complete or in the correct order.

See `docs/EXPERIMENT_PROTOCOL.md` for the evaluation design and recording templates.
