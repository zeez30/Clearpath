# Post-evaluation reader redesign

## Layout

- Welcome uses one centred import area under “Open a document”, a secondary sample action and the existing format, privacy and research notices. About opens inline from the header. The workspace and reading controls are absent until a document opens.
- The reader shows the filename, file actions and a compact toolbar. Outline and Flagged share a collapsible left pane. Reading settings open independently above the reader and include presets, typography, spacing, theme, focus and display controls.
- Panels start closed. At narrow widths open panels stack above the document. Source entries still move keyboard focus to the corresponding passage. Importing, opening the sample or clearing moves focus to the new screen heading. Flagged results retain a warning above their scroll area, including with zero matches.
- The suggestion is shown when its preset can be applied. Its rule, reason and application behaviour are unchanged. The reader retains the format warnings, research and privacy guidance, and source-checking advice.

## Files changed

| File | Purpose |
| --- | --- |
| `src/App.tsx` | Compose document-first layouts, accessible disclosures, compact reader import and screen-transition focus. |
| `src/styles.css` | Replace the three-column workspace and marketing treatment with a forest-green and off-white reader and responsive panels. Retain the accessible themes, focus and highlight styles. |
| `tests/browser.test.mjs` | Exercise new control locations, independent disclosures, available reader width, import, existing notices and source focus. |
| `tests/accessibility.test.mjs` | Drive the new control paths and scan the expanded About section in addition to the existing states. |
| `tests/adaptation-ui.test.mjs`, `package.json` | Run the equivalent session and override regression through the new toolbar alongside the archived adaptation rule cases. |
| `experiments/research-audit/` | Store the redesign record, reproducible verification and separate axe output. |

## Results and reproduction

Run `node experiments/research-audit/verify-redesign.mjs` from the project directory with locked dependencies and Playwright Chromium installed. It reruns the build and current tests, writes only the redesign logs and verifies the unchanged experiment and core/parser hashes.

| Check | Result |
| --- | --- |
| Production build | Passed |
| Core | 15 passed, 0 failed |
| Chromium regressions | 11 passed, 0 failed |
| Adaptation | 12 passed, 0 failed |
| Accessibility | 13 passed, 0 failed |

The archived adaptation browser case timed out when run against the redesign because it expected Guided to be visible before opening settings. The current adaptation command excludes that one archived UI case and runs an equivalent test through the new toolbar, together with the 11 unchanged adaptation rule and override tests. The archived file, results and methodology are retained.

Ten axe scans of the rebuilt UI reported zero violations. Some reader-arrow contrast and accessible-name checks were incomplete. The accessibility tests exercised all four themes, keyboard focus and forced-colours emulation. At actual Chromium zoom of 200% and 400% with text-spacing overrides, document scroll widths matched the respective CSS viewport widths of 632px and 316px. Desktop welcome and reader captures were also visually reviewed. Assistive technology, platform forced-colours themes and additional browsers remain outside this verification.

[Raw verification](redesign-verification.json) and [raw axe and zoom results](redesign-accessibility.json) describe this redesign. The original 52 evaluation files and nine core/parser files matched their recorded SHA-256 values. The redesign changes UI layout and may affect UI timing. No timing data were collected for the redesigned interface, and original performance and accessibility reports retain their original scope.
