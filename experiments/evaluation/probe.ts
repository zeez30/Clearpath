import { importFile } from '../../src/parsers/importFile.ts';
import { analyseDocument, getEffectiveSettings, suggestAdaptation } from '../../src/core/adaptation.ts';
import { detectSignals } from '../../src/core/detection.ts';

Object.assign(window, {
  async inspect(name: string, bytes: number[]) {
    const file = new File([new Uint8Array(bytes)], name);
    let readMs = 0;
    const timeRead = async <T>(read: () => Promise<T>) => {
      const start = performance.now();
      try { return await read(); }
      finally { readMs += performance.now() - start; }
    };
    const text = file.text.bind(file);
    const arrayBuffer = file.arrayBuffer.bind(file);
    file.text = () => timeRead(text);
    file.arrayBuffer = () => timeRead(arrayBuffer);
    try {
      const start = performance.now();
      const doc = await importFile(file);
      const importMs = performance.now() - start;
      const analysisStart = performance.now();
      const analysis = analyseDocument(doc);
      const analysisMs = performance.now() - analysisStart;
      const ruleStart = performance.now();
      const suggestion = suggestAdaptation(analysis);
      getEffectiveSettings(suggestion.profile);
      const adaptationMs = performance.now() - ruleStart;
      const detectionStart = performance.now();
      detectSignals(doc.blocks);
      const detection = performance.now() - detectionStart;
      return { doc, words: analysis.words, timings: { fileRead: readMs, import: importMs,
        extractionResidual: Math.max(0, importMs - readMs), analysisIncludingDetection: analysisMs,
        adaptation: adaptationMs, adaptivePipeline: analysisMs + adaptationMs, detectionStandalone: detection } };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }
});
