import type { DocumentAnalysis, ReadingDocument, ReadingProfile, ReadingSettings } from './types.ts';
import { detectSignals } from './detection.ts';

export const DEFAULT_SETTINGS: ReadingSettings = {
  font: 'Arial', fontSize: 18, lineHeight: 1.65, letterSpacing: 0.2,
  width: 70, theme: 'paper', focus: false, showOutline: true, showSignals: true
};

export const PROFILE_SETTINGS: Record<ReadingProfile, ReadingSettings> = {
  standard: { ...DEFAULT_SETTINGS },
  guided: { ...DEFAULT_SETTINGS, font: 'Verdana', fontSize: 19, lineHeight: 1.85, letterSpacing: 0.5, width: 60, focus: true, showOutline: true },
  'high-contrast': { ...DEFAULT_SETTINGS, fontSize: 20, lineHeight: 1.8, width: 65, theme: 'high-contrast' }
};

export function analyseDocument(document: ReadingDocument): DocumentAnalysis {
  const paragraphs = document.blocks.filter(block => block.kind === 'paragraph' || block.kind === 'list');
  const lengths = paragraphs.map(b => b.text.length);
  const words = document.blocks.reduce((total, b) => total + (b.text.match(/\b[\p{L}\p{N}]+\b/gu)?.length ?? 0), 0);
  return {
    words,
    headings: document.blocks.filter(block => block.kind === 'heading').length,
    paragraphs: paragraphs.length,
    longParagraphs: lengths.filter(length => length > 350).length,
    averageParagraphLength: lengths.length ? lengths.reduce((a, b) => a + b, 0) / lengths.length : 0,
    signals: detectSignals(document.blocks)
  };
}

export type AdaptationSuggestion = { profile: ReadingProfile; reason: string };
export function suggestAdaptation(analysis: DocumentAnalysis): AdaptationSuggestion {
  if (analysis.longParagraphs >= 2 || analysis.averageParagraphLength > 320) {
    return { profile: 'guided', reason: 'Several long passages were detected. Guided reading may make them easier to follow.' };
  }
  if (analysis.words > 600 && analysis.headings < 2) {
    return { profile: 'guided', reason: 'This document has limited section headings. A narrower guided reading layout may help navigation.' };
  }
  return { profile: 'standard', reason: 'The standard layout is a reasonable starting point. You can adjust any setting.' };
}

export function getEffectiveSettings(
  profile: ReadingProfile,
  overrides: Partial<ReadingSettings> = {}
): ReadingSettings {
  return { ...PROFILE_SETTINGS[profile], ...overrides };
}
