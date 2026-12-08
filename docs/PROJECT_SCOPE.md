# Agreed project scope

**Problem:** Dense documents can be hard to navigate and may cause readers to overlook information. Some people with dyslexia and other information-processing difficulties benefit from flexible ways of presenting written content, but no one layout works for everyone.

**Proposed solution:** A private browser-based document reader offering adjustable typography, document structure navigation, paragraph focus and *suggested* reading modes based on document length/structure. A rules engine flags possible deadlines and mandatory statements with links to the source passages.

**Research foundation:** Wickramathilaka et al. (2025) AdaptForge uses context modelling and adaptation rules to generate Flutter application variants during development. This project tests runtime presentation changes in React; it does not reproduce the original framework or claim that AdaptForge's older-user study validates dyslexia-specific benefit.

**Languages:** TypeScript + React, with browser-based Mammoth and PDF.js parsers.

**Privacy:** No accounts, server uploads or saved documents. Each session ends with refresh/clear. Browser-only TTS is not enabled without verification of the available voice service.

**In scope:** TXT, DOCX and text-based PDF; structure extraction; adjustable settings; paragraph focus; presets; suggested profiles; rule-based date/requirement flags; automated unit tests; synthetic detection evaluation; documented performance methodology.

**Out of scope:** Scanned PDF OCR; AI summarisation or rewriting; medical diagnosis; guaranteed document comprehension improvements; live adaptive disability profiling; cloud storage; accounts; fine-grained PDF formatting reconstruction.

**Research risk:** The adaptation engine is only one part of usability support. Without representative users and controlled tests, improvements in actual reading performance remain unknown.
