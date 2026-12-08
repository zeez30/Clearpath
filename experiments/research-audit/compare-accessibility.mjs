import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = file => JSON.parse(readFileSync(new URL(file,import.meta.url)));
const original = read('../evaluation/results/accessibility.json');
const updated = read('accessibility-updated.json');
const contrast = scan => scan.violations.filter(rule=>rule.id==='color-contrast').flatMap(rule=>rule.nodes);
const incomplete = scan => scan.incomplete.reduce((total, rule)=>total+rule.nodes.length,0);
const lines = [
  '# Accessibility comparison', '',
  'The [original axe JSON](../evaluation/results/accessibility.json) remains in the evaluation directory. The [updated axe JSON](accessibility-updated.json) includes the same three states, four theme scans with reading preferences applied, and warning and error states.', '',
  '| State | Viewport | Original contrast findings | Updated contrast findings | Original incomplete | Updated incomplete |',
  '| --- | --- | ---: | ---: | ---: | ---: |',
];
for (const {variant,result} of original.states) {
  const post = updated.scans.find(scan=>scan.name===variant.name);
  assert.deepEqual(post.viewport,{width:variant.width,height:variant.height});
  assert.equal(post.result.testEngine.version,result.testEngine.version);
  lines.push(`| ${variant.name} | ${variant.width} × ${variant.height} | ${contrast(result).length} | ${contrast(post.result).length} | ${incomplete(result)} | ${incomplete(post.result)} |`);
}
lines.push('', 'Counts are per scan. Controls can recur across states. Incomplete checks are neither verified failures nor passes.', '', '## Original failing elements','');
for (const {variant,result} of original.states) {
  lines.push('### '+variant.name,'',
    '| Selector | Foreground | Background | Measured ratio | Required ratio |',
    '| --- | --- | --- | ---: | ---: |');
  for (const node of contrast(result)) {
    const {fgColor,bgColor,contrastRatio,expectedContrastRatio} = node.any[0].data;
    lines.push(`| \`${node.target.join(' ')}\` | ${fgColor} | ${bgColor} | ${contrastRatio}:1 | ${expectedContrastRatio} |`);
  }
  lines.push('');
}
lines.push('## Reader theme controls and highlights','',
  'The regression calculates contrast from Chromium computed colours. It blends the dimmed layer over the reader surface and uses WCAG relative luminance and (lighter + 0.05) / (darker + 0.05). Values below are rounded to two decimals.', '',
  '| Theme | Dimmed text | Dimmed flag | Selected text | Selected flag | Focus vs selection | Focus vs surface |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const theme of ['Warm paper','White','Dark','High contrast']) {
  const check = updated.checks[theme];
  lines.push('| '+[theme,...['dimmedText','dimmedMarker','selectedText','selectedMarker','focusAgainstBlock','focusAgainstSurface']
    .map(key=>check[key].toFixed(2)+':1')].join(' | ')+' |');
}
lines.push('', '## Zoom and reflow', '',
  'Chromium browser zoom was set with the extension Tabs API. Text spacing was applied at each zoom. The focused heading remained visible to the keyboard focus check, and horizontal page overflow was checked independently.', '',
  '| Zoom | CSS viewport width | Page scroll width |', '| ---: | ---: | ---: |');
for (const zoom of [2,4]) {
  const row=updated.checks['zoom'+zoom];
  lines.push(`| ${zoom*100}% | ${row.viewport}px | ${row.scroll}px |`);
}
lines.push('', '## Remaining review', '',
  'Axe still returns incomplete contrast checks for icons and reader arrows and incomplete label-content checks for the arrow controls. Their accessible names and keyboard operation can be checked in Chromium, but platform assistive-technology output and actual glyph visibility still need manual review. Windows High Contrast was emulated by Chromium. Operating-system themes, other browsers, mobile touch, longer real documents, and manual screen-reader and magnifier workflows remain untested. Nine automated scans do not establish WCAG conformance.', '');
writeFileSync(new URL('ACCESSIBILITY.md',import.meta.url),lines.join('\n'));
