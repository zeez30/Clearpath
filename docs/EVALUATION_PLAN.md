# Evaluation protocol - Clearpath

## Aim and claims

Evaluate the **engineering properties** of a browser-only document-aware adaptive reader. Do **not** infer improvements in dyslexic reading speed, comprehension, literacy or ability to notice information. Those outcomes would require an appropriate human research design and institutional review.

### Research question

> To what extent can a modular, document-aware rule engine support predictable runtime adaptation while preserving content integrity and facilitating maintenance and extension?

### RQ1 - Detection accuracy

1. Create a new, **independent** validation set of at least 60 distinct statements and 10 complete synthetic documents. Freeze it before making further changes to the detector.
2. Label exact date/deadline and requirement statements manually, with documented definitions. Have a second rater review a subset if available.
3. Record TP, FP and FN separately for date/deadline vs requirements. Report precision, recall and F1, not just accuracy.
4. Report 5-10 concrete false positives and false negatives with explanations. Note that regex cannot always distinguish past dates, hypotheticals, recommendations or context-dependent obligations.
5. The supplied development and challenge corpora were used during iteration; they are **demonstrations of the testing pipeline, not unbiased generalisation estimates**.

### RQ2 - Document structure and content preservation

For each of 3-5 files per supported format (TXT, DOCX, text-based PDF), compare extracted text, heading count and reading order to a reference extraction annotated by a human. Report headings found/expected and examples of damaged order. Test one scanned PDF and one invalid file as expected failures. Be honest about limitations from two-column PDFs, tables and style mappings.

### RQ3 - Adaptation correctness

Write a truth table that maps documented properties and manual reading preferences to expected preset rules. Unit-test each branch, boundary condition and user override. Verify that changing settings cannot alter the extracted original text. Include accessibility-focused manual tests for focus and keyboard navigation.

### RQ4 - Performance

Use at least three input sizes, with a warm-up and 30 repeated runs. Report median and 95th-percentile time for each stage: TXT/Word/PDF import, structure analysis, signal detection and UI display. Use the same hardware, browser and OS for comparisons; include device specifications. The existing Node benchmark covers *only* analysis and rules.

### RQ5 - Maintainability / extensibility (LO4)

Before implementation, record a controlled change request: **add a new sentence-level focus mode** (or a new signal category). Once the baseline is stable:

1. Add the feature through the existing rule engine without editing unrelated code.
2. Record changed files, lines touched, new/modified tests, code duplication and failing regressions.
3. Explain trade-offs: a modular system may introduce abstraction and complexity that are not justified for small applications.
4. If time permits, build a second simple hard-coded implementation for the same change request and compare the modification effort. Do not compare unequal functionality.

### Privacy

Verify imported text is not written to localStorage, sessionStorage, IndexedDB or application network requests. Inspect the built deployment separately from dev-server asset requests. Inspect third-party code and do not claim independent security certification.

## Threats to validity

- Test fixtures are small and synthetic, not representative of complex university/administrative documents.
- The detector was refined using the provided challenge examples; scores on those examples are optimistic.
- Different file formats have different structure quality; an apparent model failure may originate in extraction.
- Performance depends on browser, machine, file complexity and cache effects.
- Maintainability metrics are proxies, not direct measures of future developer effort.
- The application has not been evaluated with actual readers; accessibility benefit claims are hypotheses only.

## Results reporting template

| Study | Dataset / versions | Metric | Result | Main limitation |
|---|---|---|---|---|
| Detection | Independent validation set | Precision, recall, F1 | Not measured | Dataset design pending |
| Document import | TXT/DOCX/PDF fixtures | Structural precision/recall | Not measured | Complex PDF layouts |
| Rules | Truth table | Passed / total | 11 core tests pass initially | Browser tests pending |
| Runtime performance | 3 sizes x 30 repeats | Median and p95 (ms) | Not measured | End-to-end benchmarking pending |
| Extensibility | New rule extension task | Files and lines touched | Not measured | Change request pending |

Do not put fabricated values into the final assessed report. Cite all claims about external research separately from the metrics produced by this application.
