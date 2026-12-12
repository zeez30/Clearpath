# Final academic preparation evidence

## Starting point and scope

The feature branch was based on upstream `master` at `4abb789739927a05c00ed3115a052aba8d1398b8`. The built-in workshop and unused demo helper were removed. The academic disclaimer is shared by the welcome and About screens. The parser algorithms, adaptation thresholds and detection rules are unchanged. Historical evaluation outputs and source documents in `experiments/evaluation` remain intact. Historical workshop scripts and screenshots describe their captured revision.

## Government fixture provenance

| Test file | Source and version | SHA-256 |
| --- | --- | --- |
| `licensing-scheme.txt` | Scottish Government, [Short-term lets: regulation information, Licensing scheme](https://www.gov.scot/publications/short-term-lets/pages/licensing-scheme/). Plain-text derivative captured 12 December 2026 using the Licensing scheme heading and subsequent direct paragraphs. Paragraphs are separated by blank lines. | `da72701683f611a0afe75c8d010754c052fde167b4dd58b4a6105e07332b27b9` |
| `pavement-site-notice.docx` | UK Government, [Pavement licences: guidance](https://www.gov.uk/government/publications/pavement-licences-guidance), published 2 April 2024. [Annex A Word attachment](https://assets.publishing.service.gov.uk/media/664e1ad94f29e1d07fadcd2a/Guidance_Pavement_Licences_-_Publication_-_Annex_A_Site_Notice_.docx), bytes as downloaded. | `8f76f45beed351e541fe9f12134979f6c926e253f1cd9c8a17da147e088cfa1d` |
| `licensing-order-2022-as-made.pdf` | [The Civic Government (Scotland) Act 1982 (Licensing of Short-term Lets) Order 2022](https://www.legislation.gov.uk/ssi/2022/32/pdfs/ssi_20220032_en.pdf), SSI 2022/32, **as made**, bytes as downloaded. Used as a separate legal-format test. | `1aa7b1612d8b7973489619ec61351ef1b390ec9b28095dcd2bac6d2305b0d1a2` |

Government sources contain public-sector information credited to the respective publishers. The test fixtures are outside the application bundle. The statutory instrument is historic and is included for technical testing.

### Original Scottish Government guidance PDF

The exact research input **Scottish Government Short-Term Let Licensing Guidance PDF** was absent from the source checkout, workspace PDF inventory and archived experiment manifest. The publisher has issued multiple editions. The title alone cannot identify the evaluated bytes. The separately tested statutory instrument is not the missing guidance PDF.

For reproduction, obtain the archived PDF used in the original run plus its edition, original source URL and SHA-256 from the original experiment record or archive. Set `CLEARPATH_EVALUATION_PDF` to the file path and `CLEARPATH_EVALUATION_PDF_SHA256` to the independently recorded digest, then run `npm run build` and `npm run test:government`. The test skips when either value is absent. A newly downloaded file and its own digest only identify that download.

## Observations

Chromium imported all three official-source fixtures and located externally checkable text. The TXT produced one heading, the Word form zero, and the statutory PDF 15. The PDF parser flattened numbered provisions, cross-references and adjacent text into shared blocks; the display warns that PDF reading order may be wrong. The statutory PDF produced 45 flags, including a false requirement on the section label “Mandatory licence conditions” and a historic transitional date that could be misleading if read as current. Article 6, which makes the licence subject to Schedule 3 conditions, was extracted but received no flag. This targeted review is not a full accuracy or legal review.

The mobile government fixture checks exercised font-size, line-spacing, letter-spacing and width adjustments, flag-to-source focus, document clearing on reload, and local network and storage observations. The wider automated suite checked Guided suggestions, profile and override resets, High contrast, invalid/unsupported files, visible focus, forced-colours emulation and zoom at 200% and 400%. Existing accessibility checks cover Chromium and selected interface states. Screen readers, other browsers and participant outcomes remain outside this run.

Import timings span Playwright file selection to visible document and first block, including automation and UI rendering. The first run per fixture is a warm-up and five repeats are recorded. The [technical verification log](final-technical-verification.txt) contains the observations, environment, timings, checks and outcomes. These timings apply to the reported machine, not the deployed service.

The first browser iteration passed 11 tests and failed one About locator because both the prior prose and required disclaimer matched the same selector. The final regression uses the exact disclaimer in both locations. Vercel CLI authentication was unavailable locally. Branch preview status should be checked on the pull request. Production promotion and merging are outside this change.
