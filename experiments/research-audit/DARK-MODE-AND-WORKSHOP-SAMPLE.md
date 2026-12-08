# Post-evaluation dark theme and workshop sample

The welcome and reader now open with dark charcoal surfaces, soft off-white text and forest-green accents. The reader's Background control still offers Warm paper, White, Dark and High contrast. Warm paper and White also switch the workspace controls to the light palette. High contrast keeps the existing black-and-white document surface. Dark is a presentation default for Standard and Guided; explicit background overrides win. Profile changes, session changes and Reset follow the existing preference reset behaviour. No new persistence was added.

## Files changed

| File | Change |
| --- | --- |
| `src/App.tsx` | Apply the dark presentation default, select the workspace palette and load the fictional workshop sample. |
| `src/styles.css` | Define dark and light interface tokens for text, controls, warning and error states, and preserve focus and signal contrast in the reader. |
| `src/sample.ts` | Store the fictional sample and use the existing plain-text document parser to create its outline and lists. |
| `tests/browser.test.mjs`, `tests/accessibility.test.mjs` | Update the sample navigation targets and test the default, available overrides, dark control contrast, source jumps and focus. |
| `experiments/research-audit/` | Store this record, separate verification data and the sample-only detection review. |

The historical core demo helper and test are retained unchanged for baseline reproduction. The production sample action opens the workshop pack.

## Fictional sample review

“Community Arts Workshop Information Pack” has 835 words by the app counter, six headings and twelve list items split between the schedule and the packing list. The unchanged adaptation engine suggests Guided because of the sample's long passages.

The detector produced seven flags. The manually reviewed correct matches were the registration deadline and the requirements to complete the booking form, check in, wear closed-toe shoes and return shared tools. The optional collage demonstration was unflagged. The following cases show where the wording rules fell short.

| Finding | Passage or rule |
| --- | --- |
| False requirement flag | The open studio after the workshop requires no booking. |
| False requirement flag | The studio supplies paper, ink, rollers and collage materials, so there is no need to buy an art kit. |
| Missed requirement | Places are only available to people aged 16 or over. |
| Missed requirement | Access to the printing table is conditional on attending the safety demonstration. |
| Missed requirement | Please keep food and drinks in the courtyard or meeting room so the work surfaces stay clear. |
| Missed cutoff | Lunch orders are accepted until noon on 19 May. |

See the [sample-only review](workshop-sample-review.json) for exact detector excerpts and source block IDs. These labels describe one fictional UI sample. It was kept out of the research datasets and the previously reported accuracy results.

## Verification

Run the following from the project directory with the locked dependencies and Playwright Chromium installed:

```sh
node experiments/research-audit/review-workshop-sample.mjs
node experiments/research-audit/verify-redesign.mjs dark-workshop
```

| Check | Result |
| --- | --- |
| Production build | Passed |
| Core | 15 passed, 0 failed |
| Chromium regressions | 12 passed, 0 failed |
| Adaptation | 12 passed, 0 failed |
| Accessibility | 14 passed, 0 failed |

Ten axe scans of the rebuilt UI reported zero violations. The measured contrast checks include upload text at 7.65:1, the selected Flagged control text at 6.07:1, its focus ring at 10.70:1 against the toolbar, the dark background select border at 5.16:1, and the dimmed dark reader text at 8.94:1. The dark dimmed flag marker measured 7.27:1. Ratios were calculated from the computed colours using relative luminance, with dimmed text and markers composited over the reading surface. Checks used 4.5:1 for text and 3:1 for indicators and control boundaries. Existing incomplete reader-arrow axe findings still need manual review.

Actual Chromium zoom at 200% and 400% with text-spacing overrides produced no horizontal document overflow at CSS viewport widths of 632px and 316px. Desktop dark welcome and reader screenshots were visually inspected. These are tested states in Chromium. They do not establish full WCAG conformance or accessibility across browsers and assistive technologies.

[Verification log](dark-workshop-verification.json) and [axe, contrast and zoom data](dark-workshop-accessibility.json) are separate from the archived reports. All 52 original evaluation files and nine core/parser files matched their recorded SHA-256 values. No updated performance, participant or accuracy claims were made.
