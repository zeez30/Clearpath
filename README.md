# Clearpath

Clearpath is a browser-based React and TypeScript reader developed for an MEng Software Engineering research project. It investigates whether document characteristics such as paragraph length and structure can drive predictable, rule-based reading interface recommendations. The separate information detector flags possible deadlines and requirements using wording rules.

**Live website**

[clearpath-alpha-two.vercel.app](https://clearpath-alpha-two.vercel.app/)

## Academic Demonstration

Clearpath is a prototype developed as part of an MEng Software Engineering research project. It is intended for demonstration and evaluation purposes only and should not be relied upon for important decisions.

## Use Clearpath

1. Open the live website and choose or drop a TXT, DOCX or text-based PDF up to 12 MB. PDFs are limited to 100 pages.
2. Review the suggested mode when one appears and choose **Apply** to accept it. You can also open **Reading settings** and choose **Standard** or **Guided**. Select **High contrast** manually in the same panel.
3. Adjust the font, text size, line and letter spacing, reading width or background. Overrides take precedence while the current preset is selected. Changing presets or selecting **Reset** clears the overrides.
4. Open **Outline** to navigate extracted headings. Open **Flagged** to review possible requirements or deadlines and jump to their source passages. Check the original document before acting.
5. Choose **Clear** to end the session or **Open another** to replace the current document.

Files are processed in the browser. The app has no accounts and does not upload documents or persist a reading session. Reloading clears the current session.

The public website now uses cookieless Vercel Web Analytics for aggregate page visits only. No document contents, filenames, reading settings or custom interaction events are sent. Analytics is limited to the production site hostname; reported page URLs are reduced to the site root. Browser Do Not Track and Global Privacy Control signals are respected. Visitors can disable analytics in the import guidance; only the opt-out preference is stored locally, not any document or reading data. This is a post-evaluation deployment change and does not change the historical evaluated revision. [Vercel Analytics privacy](https://vercel.com/docs/analytics/privacy-policy).

## Run locally

Use Node.js 24 LTS and npm. The technical verification used Node.js 24.18.0. Use the checked-in lockfile for reproducible dependencies.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Vercel builds the Vite application and serves its `dist` directory. Feature-branch previews and the approved production release must be checked against the evaluated Git commit.

## Testing

```sh
npx playwright install chromium
npm run typecheck
npm run build
npm test
npm run test:browser
npm run test:adaptation
npm run test:accessibility
npm run test:government
```

The browser suites use the production build. [Final evaluation instructions](docs/FINAL-EVALUATION.md) list the five original sources, document checksums and commands. The five document files are supplied separately and are absent from this repository. [Earlier verification](docs/FINAL-VERIFICATION.md) describes the release candidate before this evaluation. [The original evaluation](experiments/evaluation/RESULTS.md) and [research audit](experiments/research-audit/README.md) are historical records. Reproduce historical interface experiments from their original code revision.

## Final evaluation documents

- [Scottish Government short-term let licensing guidance, Part 1](https://www.gov.scot/publications/short-term-lets-licensing-scheme-part-1-guidance-hosts-operators/)
- [PSG Due Diligence Questionnaire v29](https://psglegal.co.uk/due-diligence-questionnaire/)
- [PSG Model Commercial Lease, Office 01 v12](https://psglegal.co.uk/leases-based-on-the-model-commercial-lease-mcl/)
- [PSG Offer to Grant a Lease v12](https://psglegal.co.uk/offers/)
- [PSG Completion Checklist v6](https://psglegal.co.uk/completion-checklist/)

## Limitations

- DOCX and PDF extraction can lose formatting, merge table content or change reading order. Scanned PDFs require OCR, which Clearpath does not provide.
- Heading and signal detection use heuristics. Headings can be missed, dates may be historical, and a flag still needs interpretation in context. A successful import establishes only that the tested reader could display extracted text.
- The project has no reader participant validation. The tests do not establish improved reading, usability for all users or accessibility conformance.
