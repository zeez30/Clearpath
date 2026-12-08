import type { DocumentBlock, DocumentFormat, ReadingDocument } from './types.ts';

export function normaliseText(value: string): string {
  return value.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
}

export function createDocument(
  name: string,
  format: DocumentFormat,
  blocks: Omit<DocumentBlock, 'id'>[],
  warnings: string[] = []
): ReadingDocument {
  const clean = blocks
    .map(block => ({ ...block, text: normaliseText(block.text) }))
    .filter(block => block.text.length > 0);
  return {
    name,
    format,
    warnings,
    blocks: clean.map((block, index) => ({ ...block, id: `block-${index}` }))
  };
}

function isHeading(line: string, nextLine = '', previousLine = ''): boolean {
  if (line.length < 3 || line.length > 100) return false;
  if (/\b(must|required|deadline|due|submit|shall)\b/i.test(line)) return false;
  if (/^(chapter|section|part)\s+\d+\b/i.test(line)) return true;
  if (/^\d+(?:\.\d+)*\s+[A-Z][\w\s,:-]{2,75}$/.test(line)) return true;
  if (/^[A-Z][A-Z\s\d\-&:]{4,80}$/.test(line) && /[A-Z]{3,}/.test(line)) return true;
  if (nextLine === '' && line.length <= 60 && !/[.!?]$/.test(line) && /^\p{Lu}/u.test(line)) return true;
  // TXT headings frequently have a blank line before them but no blank line after.
  // This is a conservative heuristic, not evidence that a line is always a heading.
  if (previousLine === '' && nextLine !== '' && line.length <= 60 &&
      line.split(/\s+/).length <= 6 && !/[.!?]$/.test(line) && /^\p{Lu}/u.test(line)) return true;
  return false;
}

export function fromPlainText(name: string, text: string, format: DocumentFormat = 'txt'): ReadingDocument {
  const normalized = text.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const blocks: Omit<DocumentBlock, 'id'>[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) {
      blocks.push({ kind: 'paragraph', text: paragraph.join(' ') });
      paragraph = [];
    }
  };
  for (let i = 0; i < lines.length; i++) {
    const line = normaliseText(lines[i] ?? '');
    const nextLine = normaliseText(lines[i + 1] ?? '');
    const previousLine = normaliseText(lines[i - 1] ?? '');
    if (!line) { flush(); continue; }
    if (/^(?:[-*•]\s+|\d+[.)]\s+)/.test(line)) {
      flush(); blocks.push({ kind: 'list', text: line.replace(/^(?:[-*•]\s+|\d+[.)]\s+)/, '') }); continue;
    }
    if (isHeading(line, nextLine, previousLine)) {
      flush(); blocks.push({ kind: 'heading', text: line, level: 2 }); continue;
    }
    paragraph.push(line);
  }
  flush();
  return createDocument(name, format, blocks);
}

export const DEMO_TEXT = `RESEARCH PROJECT ASSESSMENT BRIEF\n\nOverview\nStudents will develop a software engineering project that applies a current research topic. The project should demonstrate analysis, design, implementation and testing. This sample is fictional and provided only for demonstrating the reader.\n\nSubmission requirements\nAll students must submit a technical report and source code by 30 November 2026. The report must include a discussion of maintainability and extensibility. A project reflection is also required.\n\nOptional activities\nThe optional revision workshop is not required. Students may attend for additional feedback.\n\nEvaluation criteria\nYour report must explain your test methodology. You should discuss the limitations of your approach.\n\nHelpful information\nThe library is open during normal university hours. This is general information rather than a submission requirement.\n\nFurther guidance\nPlease review your work before submission. No changes are needed after the report is approved.`;

export function getDemoDocument(): ReadingDocument {
  return fromPlainText('Sample assessment brief (fictional)', DEMO_TEXT, 'demo');
}
