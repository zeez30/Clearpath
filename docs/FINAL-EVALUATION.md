# Final five-document evaluation

Use the five privately downloaded inputs below with `npm run test:government`. No original is tracked in Git or included in the deployed web app. The earlier evaluation and PR verification logs are historical.

| Document | Publisher and edition | Source |
| --- | --- | --- |
| Short Term Lets in Scotland Licensing Scheme – Part 1 Guidance for Hosts and Operators | Scottish Government, 25 March 2026, 54 pages | [Publication](https://www.gov.scot/publications/short-term-lets-licensing-scheme-part-1-guidance-hosts-operators/) |
| Due Diligence Questionnaire | Property Standardisation Group, v29 | [Publication](https://psglegal.co.uk/due-diligence-questionnaire/) |
| Lease based on Model Commercial Lease Building (Office 01) | Property Standardisation Group, MCL v1.9, PSG v12 | [Publication](https://psglegal.co.uk/leases-based-on-the-model-commercial-lease-mcl/) |
| Offer to Grant a Lease | Property Standardisation Group, v12 | [Publication](https://psglegal.co.uk/offers/) |
| Completion Checklist | Property Standardisation Group, v6 | [Publication](https://psglegal.co.uk/completion-checklist/) |

The [fixture manifest](../tests/final-document-manifest.json) records original filenames, download URLs, capture date and SHA-256 values. The PSG pages link to publisher-managed Google Docs. The test copies are the unchanged Word downloads returned by those links' DOCX download endpoint, using the download-provided filenames. No extra conversion or editing was performed. The Scottish Government file is the official PDF for this new evaluation. Its identity with any earlier research input has not been established.

## Reproduce

1. Obtain the publisher copies in the manifest and keep them outside the source checkout. Under the submission layout, `Source_Code/../Test_Documents` is the default.
2. Run `npm ci`, `npx playwright install chromium` and `npm run build`.
3. If necessary set `CLEARPATH_TEST_DOCUMENTS` to the input folder. Optionally set `CLEARPATH_TEST_RESULTS` to an external output folder for the raw metrics JSON and screenshots, and `CLEARPATH_EVALUATED_COMMIT` to the source revision if running from an archive without Git metadata.
4. Run `npm run test:government`. Missing inputs are identified individually and skipped. A SHA-256 mismatch is a test failure. No alternative document is used.

Each fixture uses one warm-up and five measured runs in headless Chromium at 1440 × 900. Timing starts before Playwright assigns the file and ends at the visible first reading block. These end-to-end times include browser and automation overhead. The same run checks adaptive recommendations, controls, preservation after styling, links where available, mobile reflow and privacy observations. The general browser suite uses identified synthetic fixtures for format boundaries, invalid inputs and precise reproducible interactions. Those tests are separate from this evaluation.

## Reuse

The Scottish Government guidance is Crown copyright. See its [reuse terms](https://www.gov.scot/crown-copyright/) and the Open Government Licence for attribution and exclusions. PSG owns the Word documents and reserves all intellectual property rights. Its [terms](https://psglegal.co.uk/terms-and-conditions-of-use-and-privacy-statement/) permit local use of unmodified material and require prior written consent to transmit or distribute it. Accordingly, the four Word files stay in the local evaluation folder and are excluded from the shareable submission. Examiners can obtain copies from the publisher. The exported evidence records PSG counts, timings and qualitative observations without reproducing the Word files or their extracted text.
