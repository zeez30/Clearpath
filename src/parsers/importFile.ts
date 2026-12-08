import { createDocument, fromPlainText } from '../core/document.ts';
import type { DocumentBlock, ReadingDocument } from '../core/types.ts';

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_PAGES = 100;

function assertSupported(file: File): 'txt' | 'docx' | 'pdf' {
  const ext = /\.([^.]+)$/.exec(file.name)?.[1]?.toLowerCase();
  if (file.size > MAX_FILE_BYTES) throw new Error('File is too large. Choose a document smaller than 12 MB.');
  if (file.size === 0) throw new Error('This file is empty.');
  if (ext !== 'txt' && ext !== 'docx' && ext !== 'pdf') {
    throw new Error('Unsupported file. Please choose a .txt, .docx or text-based .pdf document.');
  }
  return ext;
}

// Read only semantic text from Mammoth's intermediate HTML; never insert
// converted Word HTML into the application DOM.
function docxHtmlToBlocks(html: string): Omit<DocumentBlock, 'id'>[] {
  // Template contents remain inert, including resource-bearing elements.
  const template = document.createElement('template');
  template.innerHTML = html;
  const blocks: Omit<DocumentBlock, 'id'>[] = [];
  const add = (kind: DocumentBlock['kind'], text: string, level?: number) => {
    if (text.trim()) blocks.push({kind,text: text.trim(),...(level ? {level} : {})});
  };
  const visit = (element: Element) => {
    const tag = element.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) { add('heading',element.textContent ?? '',Number(tag[1])); return; }
    if (tag === 'p') { add('paragraph', element.textContent ?? ''); return; }
    if (tag === 'li') {
      const nestedLists = [...element.children].filter(child => child.matches('ol, ul'));
      const text = [...element.childNodes].filter(node => !nestedLists.includes(node as Element))
        .map(node => node.textContent).join('');
      add('list', text);
      for (const list of nestedLists) visit(list);
      return;
    }
    if (tag === 'tr') {
      add('paragraph', Array.from(element.querySelectorAll('td,th')).map(el=>el.textContent?.trim() ?? '').join(' | '));
      return;
    }
    for (const child of element.children) visit(child);
  };
  for (const child of template.content.children) visit(child);
  return blocks;
}

async function importDocx(file: File): Promise<ReadingDocument> {
  const { default: mammoth } = await import('mammoth');
  const converted = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, {
    externalFileAccess: false,
    includeEmbeddedStyleMap: false,
    convertImage: mammoth.images.imgElement(async () => ({ src: 'data:,' }))
  });
  const warnings = converted.messages.map(message => message.message);
  const blocks = docxHtmlToBlocks(converted.value);
  if (!blocks.length) throw new Error('No readable text was found in the Word document.');
  return createDocument(file.name,'docx',blocks,warnings);
}

type PdfItem = Pick<import('pdfjs-dist/types/src/display/api').TextItem, 'str' | 'transform' | 'height'>;
function groupPdfLines(items: PdfItem[]): Array<{text: string; size: number; y: number}> {
  const rows = new Map<number, Array<{x:number; str:string; size:number}>>();
  for (const item of items) {
    if (!item.str.trim()) continue;
    const y = item.transform[5] ?? 0;
    const yBucket = Math.round(y / 2) * 2;
    const size = Math.max(1,Math.abs(item.height ?? item.transform[3] ?? 12));
    const row = rows.get(yBucket) ?? [];
    row.push({x: item.transform[4] ?? 0, str: item.str, size});
    rows.set(yBucket,row);
  }
  return [...rows.entries()].sort((a,b)=>b[0]-a[0]).map(([y,row]) => {
    const itemsSorted = row.sort((a,b)=>a.x-b.x);
    const text = itemsSorted.map(item=>item.str).join(' ').replace(/\s+/g,' ').trim();
    const size = itemsSorted.reduce((acc,item)=>Math.max(acc,item.size),0);
    return {text,size,y};
  }).filter(row => row.text.length > 0);
}
function pdfLinesToBlocks(lines: ReturnType<typeof groupPdfLines>, page: number): Omit<DocumentBlock, 'id'>[] {
  if (!lines.length) return [];
  const sortedSizes = lines.map(x=>x.size).sort((a,b)=>a-b);
  const medianSize = sortedSizes[Math.floor(sortedSizes.length/2)] ?? 12;
  const blocks: Omit<DocumentBlock,'id'>[] = [];
  let working: string[] = [];
  let previousY: number | undefined;
  const flush = () => {
    if (working.length) {blocks.push({kind:'paragraph',text:working.join(' '),page}); working=[];}
  };
  for (const line of lines) {
    const heading = (line.size >= medianSize * 1.25 && line.text.length < 110) ||
      (/^[A-Z\d\s:&-]{5,80}$/.test(line.text) && line.text.split(' ').length <= 9);
    if (heading) {
      flush(); blocks.push({kind:'heading',text:line.text,page,level:2});
    } else {
      const gap = previousY === undefined ? 0 : previousY-line.y;
      if (gap > Math.max(19,medianSize*1.65)) flush();
      working.push(line.text);
    }
    previousY=line.y;
  }
  flush();
  return blocks;
}

async function importPdf(file: File): Promise<ReadingDocument> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const task = pdfjs.getDocument({data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: false, disableFontFace: true});
  try {
    const pdf = await task.promise;
    if (pdf.numPages > MAX_PAGES) throw new Error(`This PDF has ${pdf.numPages} pages. The current limit is ${MAX_PAGES}.`);
    const blocks: Omit<DocumentBlock,'id'>[] = [];
    for (let pageNumber=1; pageNumber<=pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const items = content.items.filter(item => 'str' in item);
      blocks.push(...pdfLinesToBlocks(groupPdfLines(items),pageNumber));
      page.cleanup();
    }
    if (!blocks.length) {
      throw new Error('This PDF contains no extractable text. Scanned PDFs require OCR and are not supported.');
    }
    return createDocument(file.name,'pdf',blocks,[
      'PDF reading order can be incorrect for columns, tables and complex layouts. Check the original document before relying on detected information.'
    ]);
  } finally {
    await task.destroy();
  }
}

export async function importFile(file: File): Promise<ReadingDocument> {
  const type = assertSupported(file);
  if (type === 'txt') {
    const text = await file.text();
    if (!text.trim()) throw new Error('No readable text was found in this file.');
    return fromPlainText(file.name,text);
  }
  if (type === 'docx') return importDocx(file);
  return importPdf(file);
}
