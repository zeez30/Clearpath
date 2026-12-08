import type { DetectedSignal, DocumentBlock, SignalKind } from './types.ts';

// A transparent heuristic baseline, NOT a semantic classifier. Each match is
// deliberately presented as a *possible* signal linked to original text.
const mandatory = /\b(must|shall|required|requires?|mandatory|compulsory|need(?:s)? to|have to|has to|expected to|essential|should be (?:signed|attached|included|submitted|completed))\b/i;
const dateToken = String.raw`(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?)`;
const duePhrase = new RegExp(String.raw`\b(?:due\s+(?:date|on|by)|submit(?:ted)?\s+by|no\s+later\s+than|last\s+date\s+for\b.{1,55}?\bis\s+${dateToken}|(?:submission|applications?|registration|entries?)\s+close(?:s)?\s+(?:at\s+[^.]+\s+)?on\s+${dateToken}|close(?:s)?\s+at\s+[^.]+\s+on\s+${dateToken}|(?:presentation|exam|appointment)\s+(?:is|was)\s+(?:scheduled\s+for|on)\s+(?:${dateToken}|(?:mon|tues|wednes|thurs|fri|satur|sun)day)|scheduled\s+for\s+(?:${dateToken}|(?:mon|tues|wednes|thurs|fri|satur|sun)day))`, 'i');
const byDate = new RegExp(String.raw`\b(?:by|before)\s+${dateToken}\b`, 'i');
const actionVerb = /\b(?:must|shall|submit|upload|send|apply|pay|complete|return|deliver|arrive|due|file|receive)\b/i;
const relativeDate = /\b(?:return|submit|upload|complete|send|pay)\b.{0,60}\bwithin\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:days?|weeks?)\b/i;
const negated = /\b(optional|not required|not mandatory|not compulsory|do not need to|does not need to|need not|not necessary|required\s*\?\s*no)\b/i;
const excludedDateContext = /\b(?:deadline was removed|deadline (?:(?:has been|was) )?cancelled|no (?:submission )?deadline has been announced|deadline may be introduced|deadline may be extended|no deadline (?:has been|is)|discuss deadlines|due date has not yet been decided|study of deadlines|studies deadlines?|studies deadline|discusses deadlines?|research into deadlines?)\b/i;

export function classifyStatement(statement: string): SignalKind[] {
  const clauses = statement.split(/\s*,?\s+\b(?:but|whereas)\b\s+/i);
  if (clauses.length > 1) {
    const matches = clauses.flatMap(classifyStatement);
    return (['deadline', 'requirement'] as const).filter(kind => matches.includes(kind));
  }
  if (negated.test(statement)) return [];
  const kinds: SignalKind[] = [];
  const isDateSignal = !excludedDateContext.test(statement) && (
    duePhrase.test(statement) || relativeDate.test(statement) ||
    /\bdeadline\b/i.test(statement) ||
    (byDate.test(statement) && actionVerb.test(statement))
  );
  if (isDateSignal) kinds.push('deadline');
  if (mandatory.test(statement)) kinds.push('requirement');
  return kinds;
}

export function splitStatements(text: string): string[] {
  return text.replace(/\n+/g,' ')
    .split(/(?<=[.!?])\s+(?=["'“‘A-Z0-9])/u)
    .map(s=>s.trim()).filter(Boolean);
}

export function detectSignals(blocks: DocumentBlock[]): DetectedSignal[] {
  const signals: DetectedSignal[] = [];
  for (const block of blocks) {
    if (block.kind === 'heading') continue;
    for (const [statementIndex, sentence] of splitStatements(block.text).entries()) {
      for (const kind of classifyStatement(sentence)) {
        signals.push({
          id: `${block.id}-${statementIndex}-${kind}`,
          blockId: block.id,
          kind,
          excerpt: sentence.length > 240 ? sentence.slice(0,237)+'...' : sentence,
          page: block.page,
          reason: kind==='deadline' ? 'Possible date or deadline wording' : 'Possible mandatory wording'
        });
      }
    }
  }
  return signals;
}
