# Accessibility comparison

The [original axe JSON](../evaluation/results/accessibility.json) remains in the evaluation directory. The [updated axe JSON](accessibility-updated.json) includes the same three states, four theme scans with reading preferences applied, and warning and error states.

| State | Viewport | Original contrast findings | Updated contrast findings | Original incomplete | Updated incomplete |
| --- | --- | ---: | ---: | ---: | ---: |
| desktop-welcome | 1440 × 900 | 15 | 0 | 3 | 3 |
| desktop-guided-signals | 1440 × 900 | 19 | 0 | 8 | 6 |
| mobile-high-contrast | 390 × 844 | 17 | 0 | 4 | 2 |

Counts are per scan. Controls can recur across states. Incomplete checks are neither verified failures nor passes.

## Original failing elements

### desktop-welcome

| Selector | Foreground | Background | Measured ratio | Required ratio |
| --- | --- | --- | ---: | ---: |
| `.left-pane > .pane-heading > div > .eyebrow` | #7e8f84 | #ffffff | 3.41:1 | 4.5:1 |
| `.source-text > span` | #7c8680 | #fbfcfa | 3.65:1 | 4.5:1 |
| `.upload-zone > span` | #77827c | #fcfdfc | 3.9:1 | 4.5:1 |
| `.privacy-copy` | #89968d | #ffffff | 3.08:1 | 4.5:1 |
| `.welcome-kicker` | #587b65 | #f6f7f5 | 4.4:1 | 4.5:1 |
| `span:nth-child(1) > b` | #73927a | #ffffff | 3.43:1 | 4.5:1 |
| `span:nth-child(2) > b` | #73927a | #ffffff | 3.43:1 | 4.5:1 |
| `span:nth-child(3) > b` | #73927a | #ffffff | 3.43:1 | 4.5:1 |
| `.welcome-footnote` | #859187 | #f6f7f5 | 3.05:1 | 4.5:1 |
| `.right-pane > .pane-heading > div > .eyebrow` | #7e8f84 | #ffffff | 3.41:1 | 4.5:1 |
| `.help-text` | #79877d | #ffffff | 3.76:1 | 4.5:1 |
| `.switch-row:nth-child(3) > span > small` | #8a948a | #ffffff | 3.14:1 | 4.5:1 |
| `.switch-row:nth-child(4) > span > small` | #8a948a | #ffffff | 3.14:1 | 4.5:1 |
| `.switch-row:nth-child(5) > span > small` | #8a948a | #ffffff | 3.14:1 | 4.5:1 |
| `.privacy-note > p` | #738075 | #f1f5f0 | 3.75:1 | 4.5:1 |

### desktop-guided-signals

| Selector | Foreground | Background | Measured ratio | Required ratio |
| --- | --- | --- | ---: | ---: |
| `.left-pane > .pane-heading > div > .eyebrow` | #7e8f84 | #ffffff | 3.41:1 | 4.5:1 |
| `.source-text > span` | #7c8680 | #fbfcfa | 3.65:1 | 4.5:1 |
| `.upload-zone > span` | #77827c | #fcfdfc | 3.9:1 | 4.5:1 |
| `.tab-bar > button:nth-child(1)` | #69736c | #f1f3f0 | 4.4:1 | 4.5:1 |
| `.small` | #79877d | #ffffff | 3.76:1 | 4.5:1 |
| `.deadline` | #9e691b | #fff0d9 | 4.16:1 | 4.5:1 |
| `.privacy-copy` | #89968d | #ffffff | 3.08:1 | 4.5:1 |
| `.document-heading > .eyebrow` | #7e8f84 | #f6f7f5 | 3.17:1 | 4.5:1 |
| `.document-stats > span:nth-child(1)` | #738176 | #ffffff | 4.09:1 | 4.5:1 |
| `.document-stats > span:nth-child(2)` | #738176 | #ffffff | 4.09:1 | 4.5:1 |
| `.document-stats > span:nth-child(3)` | #738176 | #ffffff | 4.09:1 | 4.5:1 |
| `.suggestion-label` | #587a64 | #eaf1eb | 4.17:1 | 4.5:1 |
| `.under-reader` | #78877c | #f6f7f5 | 3.51:1 | 4.5:1 |
| `.right-pane > .pane-heading > div > .eyebrow` | #7e8f84 | #ffffff | 3.41:1 | 4.5:1 |
| `.settings-section:nth-child(2) > .help-text` | #79877d | #ffffff | 3.76:1 | 4.5:1 |
| `.switch-row:nth-child(3) > span > small` | #8a948a | #ffffff | 3.14:1 | 4.5:1 |
| `.switch-row:nth-child(4) > span > small` | #8a948a | #ffffff | 3.14:1 | 4.5:1 |
| `.switch-row:nth-child(5) > span > small` | #8a948a | #ffffff | 3.14:1 | 4.5:1 |
| `.privacy-note > p` | #738075 | #f1f5f0 | 3.75:1 | 4.5:1 |

### mobile-high-contrast

| Selector | Foreground | Background | Measured ratio | Required ratio |
| --- | --- | --- | ---: | ---: |
| `.left-pane > .pane-heading > div > .eyebrow` | #7e8f84 | #ffffff | 3.41:1 | 4.5:1 |
| `.source-text > span` | #7c8680 | #fbfcfa | 3.65:1 | 4.5:1 |
| `.upload-zone > span` | #77827c | #fcfdfc | 3.9:1 | 4.5:1 |
| `.tab-bar > button:nth-child(2)` | #69736c | #f1f3f0 | 4.4:1 | 4.5:1 |
| `.privacy-copy` | #89968d | #ffffff | 3.08:1 | 4.5:1 |
| `.document-heading > .eyebrow` | #7e8f84 | #f6f7f5 | 3.17:1 | 4.5:1 |
| `.document-stats > span:nth-child(1)` | #738176 | #ffffff | 4.09:1 | 4.5:1 |
| `.document-stats > span:nth-child(2)` | #738176 | #ffffff | 4.09:1 | 4.5:1 |
| `.document-stats > span:nth-child(3)` | #738176 | #ffffff | 4.09:1 | 4.5:1 |
| `.suggestion-label` | #587a64 | #eaf1eb | 4.17:1 | 4.5:1 |
| `.under-reader` | #78877c | #f6f7f5 | 3.51:1 | 4.5:1 |
| `.right-pane > .pane-heading > div > .eyebrow` | #7e8f84 | #ffffff | 3.41:1 | 4.5:1 |
| `.help-text` | #79877d | #ffffff | 3.76:1 | 4.5:1 |
| `.switch-row:nth-child(3) > span > small` | #8a948a | #ffffff | 3.14:1 | 4.5:1 |
| `.switch-row:nth-child(4) > span > small` | #8a948a | #ffffff | 3.14:1 | 4.5:1 |
| `.switch-row:nth-child(5) > span > small` | #8a948a | #ffffff | 3.14:1 | 4.5:1 |
| `.privacy-note > p` | #738075 | #f1f5f0 | 3.75:1 | 4.5:1 |

## Reader theme controls and highlights

The regression calculates contrast from Chromium computed colours. It blends the dimmed layer over the reader surface and uses WCAG relative luminance and (lighter + 0.05) / (darker + 0.05). Values below are rounded to two decimals.

| Theme | Dimmed text | Dimmed flag | Selected text | Selected flag | Focus vs selection | Focus vs surface |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Warm paper | 7.27:1 | 3.79:1 | 11.99:1 | 5.09:1 | 5.37:1 | 6.06:1 |
| White | 9.21:1 | 4.00:1 | 14.33:1 | 5.09:1 | 5.37:1 | 6.54:1 |
| Dark | 9.14:1 | 6.90:1 | 9.17:1 | 6.77:1 | 6.92:1 | 10.14:1 |
| High contrast | 13.08:1 | 9.13:1 | 9.87:1 | 6.77:1 | 6.92:1 | 14.71:1 |

## Zoom and reflow

Chromium browser zoom was set with the extension Tabs API. Text spacing was applied at each zoom. The focused heading remained visible to the keyboard focus check, and horizontal page overflow was checked independently.

| Zoom | CSS viewport width | Page scroll width |
| ---: | ---: | ---: |
| 200% | 632px | 632px |
| 400% | 316px | 316px |

## Remaining review

Axe still returns incomplete contrast checks for icons and reader arrows and incomplete label-content checks for the arrow controls. Their accessible names and keyboard operation can be checked in Chromium, but platform assistive-technology output and actual glyph visibility still need manual review. Windows High Contrast was emulated by Chromium. Operating-system themes, other browsers, mobile touch, longer real documents, and manual screen-reader and magnifier workflows remain untested. Nine automated scans do not establish WCAG conformance.
