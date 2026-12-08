# Measured engineering results
Method and reproduction commands are in the [evaluation README](README.md).

## Baseline
- Git commit: unavailable; Git could not locate a repository in this checkout. See the SHA-256 manifest.
- `npm run build`: pass
- `npm test`: pass
- `npm run test:browser`: pass
- [Full baseline logs and versions](results/baseline.json).

## Detection
The comparison covers 60 isolated statements and 40 passages in 10 fictional documents.

| Track | Label | TP | FP | FN | Precision | Recall | F1 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Statements | deadline | 16 | 6 | 9 | 72.7% | 64.0% | 68.1% |
| Statements | requirement | 17 | 4 | 8 | 81.0% | 68.0% | 73.9% |
| Statements | micro | 33 | 10 | 17 | 76.7% | 66.0% | 71.0% |
| Document passages | deadline | 4 | 4 | 6 | 50.0% | 40.0% | 44.4% |
| Document passages | requirement | 10 | 2 | 5 | 83.3% | 66.7% | 74.1% |
| Document passages | micro | 14 | 6 | 11 | 70.0% | 56.0% | 62.2% |

Examples from the held-out results:
- Statements, deadline false positive: “The diary describes the pressure of working to a deadline.”
- Statements, deadline false negative: “Nominations end at noon on Friday.”
- Statements, requirement false positive: “The brochure does not require signatures.”
- Statements, requirement false negative: “Every visitor is obliged to wear a badge.”
- Document passages, deadline false positive: “The previous deadline was withdrawn in January.”
- Document passages, deadline false negative: “The new window ends at midday on 8 March.”
- Document passages, requirement false positive: “The programme may eventually require a second survey.”
- Document passages, requirement false negative: “Record the sampling location to the nearest metre.”
- [Full predictions and error lists](results/detection.json).

## Extraction
| Format | Imported | Token retention | Heading P / R | Order inversions | Missing or fragmented passages |
| --- | ---: | ---: | ---: | ---: | ---: |
| TXT | 5/5 | 100.0% | 100.0% / 100.0% | 0 | 0 |
| DOCX | 5/5 | 100.0% | 100.0% / 100.0% | 0 | 0 |
| PDF | 5/5 | 100.0% | 75.0% / 50.0% | 3 | 0 |

The two-column PDF merged the headings and interleaved adjacent columns. PDF list items were extracted as paragraphs. Word table rows were flattened to text. The image-only PDF and malformed DOCX produced the expected failures. The malformed DOCX message exposed a low-level ZIP error. [Raw blocks, warnings and errors](results/extraction.json).

## Performance
Measured in headless Chromium 159.0.8154.6 on Windows 11 Home, x64, AMD Ryzen 5 5500, 12 logical CPUs, 15.8 GiB RAM. 5 warm-ups and 30 recorded runs per cell.

Cells show median / IQR / p95 in milliseconds. “UI” ends at the document heading commit.

| Format | Words | Import | Read | Extraction residual | Analysis incl. detection | Adaptation | UI |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| TXT | 1000 | 0.60 / 0.10 / 0.80 | 0.40 / 0.10 / 0.50 | 0.20 / 0.10 / 0.30 | 0.20 / 0.10 / 0.30 | 0.00 / 0.00 / 0.00 | 1.80 / 0.80 / 2.30 |
| DOCX | 1000 | 30.85 / 3.00 / 37.30 | 0.30 / 0.10 / 0.40 | 30.50 / 3.00 / 37.10 | 0.20 / 0.00 / 0.40 | 0.00 / 0.00 / 0.00 | 32.95 / 2.00 / 37.40 |
| PDF | 1000 | 75.00 / 2.30 / 86.30 | 0.30 / 0.10 / 0.40 | 74.75 / 2.50 / 86.00 | 0.20 / 0.10 / 0.30 | 0.00 / 0.00 / 0.00 | 76.60 / 2.50 / 90.30 |
| TXT | 5000 | 2.00 / 0.30 / 2.40 | 1.30 / 0.20 / 1.70 | 0.60 / 0.10 / 0.80 | 0.60 / 0.20 / 1.00 | 0.00 / 0.00 / 0.00 | 5.05 / 0.70 / 5.90 |
| DOCX | 5000 | 30.90 / 2.40 / 35.40 | 0.30 / 0.00 / 0.60 | 30.50 / 2.50 / 35.10 | 0.60 / 0.20 / 1.10 | 0.00 / 0.00 / 0.00 | 33.70 / 2.80 / 38.60 |
| PDF | 5000 | 95.50 / 2.10 / 103.60 | 0.30 / 0.10 / 0.60 | 95.15 / 2.30 / 103.20 | 1.10 / 0.30 / 1.80 | 0.00 / 0.00 / 0.00 | 97.05 / 2.50 / 104.00 |
| TXT | 20000 | 7.75 / 0.80 / 9.30 | 4.95 / 0.60 / 5.80 | 2.65 / 0.50 / 3.60 | 2.40 / 0.60 / 4.10 | 0.00 / 0.00 / 0.00 | 13.60 / 1.60 / 16.00 |
| DOCX | 20000 | 34.50 / 2.00 / 39.00 | 0.30 / 0.10 / 0.60 | 34.15 / 2.30 / 38.60 | 2.30 / 0.40 / 4.30 | 0.00 / 0.00 / 0.00 | 39.40 / 2.90 / 46.30 |
| PDF | 20000 | 135.95 / 4.20 / 141.70 | 0.40 / 0.10 / 0.50 | 135.60 / 4.20 / 141.20 | 3.30 / 0.60 / 4.50 | 0.00 / 0.00 / 0.00 | 142.70 / 3.80 / 154.40 |

[Raw trials and all stages](results/performance.json), including stand-alone detection and combined analysis/adaptation overhead.

## Adaptation correctness
Evaluation suite: pass. [Full test log](results/adaptation.json).

## Controlled extension
The variant changed 2 production modules and added 4 tests.
- `src/core/adaptation.ts`: +4 / −0 lines
- `src/core/types.ts`: +1 / −0 lines
- `src/core/adaptation.test.ts`: +25 / −0 lines
- `npm run build`: pass
- `npm test`: pass
- `npm run test:browser`: pass
- `node --test experiments/evaluation/adaptation.test.mjs`: pass
- [Patch](extension.patch) and [full run](results/extension.json).

## Automated accessibility
| State | Contrast findings | Nodes requiring review |
| --- | ---: | ---: |
| desktop-welcome | 15 | 3 |
| desktop-guided-signals | 19 | 8 |
| mobile-high-contrast | 17 | 4 |

Counts are per scan and can include the same element across states. See [axe output](results/accessibility.json) and the [manual follow-up checklist](README.md#accessibility).

