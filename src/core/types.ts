export type BlockKind = 'heading' | 'paragraph' | 'list';
export type DocumentFormat = 'txt' | 'docx' | 'pdf' | 'demo';
export type DocumentBlock = {
  id: string;
  kind: BlockKind;
  text: string;
  level?: number;
  page?: number;
};
export type ReadingDocument = {
  name: string;
  format: DocumentFormat;
  blocks: DocumentBlock[];
  warnings: string[];
};
export type SignalKind = 'deadline' | 'requirement';
export type DetectedSignal = {
  id: string;
  blockId: string;
  kind: SignalKind;
  excerpt: string;
  page?: number;
  reason: string;
};
export type DocumentAnalysis = {
  words: number;
  headings: number;
  paragraphs: number;
  longParagraphs: number;
  averageParagraphLength: number;
  signals: DetectedSignal[];
};
export type ReadingProfile = 'standard' | 'guided' | 'high-contrast';
export type ReadingTheme = 'paper' | 'white' | 'dark' | 'high-contrast';
export type ReadingFont = 'Arial' | 'Verdana' | 'Tahoma' | 'Open Sans';
export type ReadingSettings = {
  font: ReadingFont;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  width: number;
  theme: ReadingTheme;
  focus: boolean;
  showOutline: boolean;
  showSignals: boolean;
};
