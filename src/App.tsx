import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, DragEvent } from 'react';
import { analyseDocument, getEffectiveSettings, suggestAdaptation } from './core/adaptation.ts';
import type { DocumentAnalysis, ReadingDocument, ReadingFont, ReadingProfile, ReadingSettings, ReadingTheme } from './core/types.ts';
import { importFile } from './parsers/importFile.ts';

const FONTS: ReadingFont[] = ['Arial','Verdana','Open Sans','Tahoma'];
const PROFILE_LABELS: Record<ReadingProfile,string> = {standard:'Standard',guided:'Guided','high-contrast':'High contrast'};
const THEMES: Array<{value:ReadingTheme;label:string}> = [
  {value:'paper',label:'Warm paper'}, {value:'white',label:'White'},
  {value:'dark',label:'Dark'}, {value:'high-contrast',label:'High contrast'}
];

function RangeControl({label,value,min,max,step,display,onChange}: {
  label:string;value:number;min:number;max:number;step:number;display:string;onChange:(value:number)=>void
}) {
  return <label className="field range-field">
    <span className="range-label"><span>{label}</span><strong>{display}</strong></span>
    <input type="range" min={min} max={max} step={step} value={value}
      onChange={event=>onChange(Number(event.currentTarget.value))} aria-label={label}/>
  </label>;
}
function Switch({label,description,checked,onChange}: {label:string;description?:string;checked:boolean;onChange:(checked:boolean)=>void}) {
  return <label className="switch-row">
    <span><strong>{label}</strong>{description && <small>{description}</small>}</span>
    <input className="switch" type="checkbox" checked={checked} onChange={event=>onChange(event.currentTarget.checked)} />
  </label>;
}


function FilePicker({onFile,busy,compact = false}: {onFile:(file:File)=>void;busy:boolean;compact?:boolean}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging,setDragging] = useState(false);
  const onDrop = (event:DragEvent<HTMLDivElement>) => {
    event.preventDefault(); setDragging(false);
    const file = event.dataTransfer.files[0]; if(file && !busy) onFile(file);
  };
  return <>
    <input ref={inputRef} hidden type="file" accept=".txt,.docx,.pdf,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      aria-label="Choose a text, Word or PDF document" onChange={(event:ChangeEvent<HTMLInputElement>)=>{
        const file=event.target.files?.[0]; if(file) onFile(file); event.target.value='';
      }}/>
    <div role="group" aria-label="Document import" aria-describedby={compact ? undefined : "import-guidance"} className={`${compact ? "compact-import" : "upload-zone"} ${dragging?'dragging':''}`}
      onDragOver={event=>{event.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={onDrop}>
      {!compact && <><strong>Drop a document here</strong><span>TXT, DOCX or text-based PDF · up to 12 MB</span></>}
      <button className={compact ? "button" : "button primary"} type="button" disabled={busy} onClick={()=>inputRef.current?.click()}>
        {busy ? 'Reading document...' : compact ? 'Open another' : 'Choose document'}
      </button>
    </div>
  </>;
}

function jumpToBlock(id: string) {
  const block = document.getElementById(id);
  block?.focus();
  block?.scrollIntoView({ block: 'center' });
}

function Reader({document,analysis,settings,focusId,onFocus}: {
  document:ReadingDocument;analysis:DocumentAnalysis;settings:ReadingSettings;
  focusId:string|null;onFocus:(id:string)=>void;
}) {
  const signalled = useMemo(()=>new Set(analysis.signals.map(s=>s.blockId)),[analysis]);
  const activeId = focusId ?? document.blocks.find(block=>block.kind !== 'heading')?.id ?? document.blocks[0]?.id;
  const focusedIndex = document.blocks.findIndex(block=>block.id===activeId);
  const readingStyle = {
    '--reader-font': settings.font === 'Open Sans' ? "'Open Sans', sans-serif" : `${settings.font}, sans-serif`,
    '--reader-size': `${settings.fontSize}px`,
    '--reader-leading': settings.lineHeight,
    '--reader-tracking': `${settings.letterSpacing}px`,
    '--reader-width': `${settings.width}ch`
  } as CSSProperties;
  const moveFocus = (delta:number) => {
    const next = Math.max(0,Math.min(document.blocks.length-1, focusedIndex+delta));
    const block=document.blocks[next];if(block){ onFocus(block.id);globalThis.document.getElementById(block.id)?.scrollIntoView({block:'center'}); }
  };
  return <section className={`reader-surface reader-${settings.theme}`} aria-label="Reading document" style={readingStyle}>
    {settings.focus && <div className="reader-focus-tools" role="group" aria-label="Reading focus controls">
      <span role="status">Reading focus · {Math.max(focusedIndex+1,1)} of {document.blocks.length}</span>
      <div><button type="button" onClick={()=>moveFocus(-1)} disabled={focusedIndex<=0} aria-label="Previous reading block">←</button>
        <button type="button" onClick={()=>moveFocus(1)} disabled={focusedIndex>=document.blocks.length-1} aria-label="Next reading block">→</button></div>
    </div>}
    <div className="reader-content">
      {document.blocks.map(block=>{
        const className = `text-block ${settings.focus && block.id!==activeId ? 'dimmed' : ''} ${settings.focus && block.id===activeId ? 'selected-block' : ''} ${settings.showSignals && signalled.has(block.id)?'has-signals':''}`;
        const common = {id:block.id, className, tabIndex:-1, onClick:settings.focus ? ()=>onFocus(block.id) : undefined};
        if(block.kind==='heading') return <h2 key={block.id} {...common}>{block.text}</h2>;
        if(block.kind==='list') return <p key={block.id} {...common} className={`${className} list-text`}><span aria-hidden="true">• </span>{block.text}</p>;
        return <p key={block.id} {...common}>{block.text}</p>;
      })}
    </div>
  </section>;
}

function formatError(error:unknown):string {return error instanceof Error ? error.message : 'Something went wrong while reading the document.';}

function AcademicDisclaimer() {
  return <div className="academic-disclaimer">
    <strong>Academic Demonstration</strong>
    <p>Clearpath is a prototype developed as part of an MEng Software Engineering research project. It is intended for demonstration and evaluation purposes only and should not be relied upon for important decisions.</p>
  </div>;
}

function DocumentGuidance() {
  const [analyticsDisabled,setAnalyticsDisabled] = useState(()=>{
    if(document.documentElement.dataset.visitAnalytics === 'off') return true;
    try{ return localStorage.getItem('clearpath-analytics-disabled') === 'yes'; }catch{ return false; }
  });
  const stopAnalytics=()=>{
    document.documentElement.dataset.visitAnalytics='off';
    try{ localStorage.setItem('clearpath-analytics-disabled','yes'); }catch{ /* Current page still opted out. */ }
    setAnalyticsDisabled(true);
  };
  return <div className="import-notes">
        <p id="import-guidance" className="document-guidance">Clearpath supports TXT, DOCX and text-based PDF files. Complex layouts, tables and multi-column PDFs may not display correctly. Scanned PDFs are not currently supported.</p>
        <p className="document-guidance">Clearpath is designed to process documents in your browser without uploading their contents to an application server or saving them to an account.</p>
        <p className="document-guidance">The public website uses Vercel Web Analytics for anonymous aggregate visit statistics without analytics cookies. It does not send document contents, filenames, reading settings or interactions. Browser privacy signals are respected. <a href="https://vercel.com/docs/analytics/privacy-policy" rel="noreferrer">About Vercel Analytics privacy</a>.</p>
        <p className="document-guidance"><button className="text-button" type="button" disabled={analyticsDisabled} onClick={stopAnalytics}>{analyticsDisabled?'Visit analytics disabled':'Disable visit analytics'}</button> {analyticsDisabled && <span role="status">Your browser preference is saved if browser storage is available.</span>}</p>
  </div>;
}

export default function App() {
  const importVersion = useRef(0);
  const [activeDoc,setActiveDoc] = useState<ReadingDocument|null>(null);
  const [profile,setProfile] = useState<ReadingProfile>('standard');
  const [overrides,setOverrides] = useState<Partial<ReadingSettings>>({});
  const [focusId,setFocusId] = useState<string|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [panel,setPanel] = useState<'outline'|'signals'|null>(null);
  const [settingsOpen,setSettingsOpen] = useState(false);
  const [aboutOpen,setAboutOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moveToHeading = useRef(false);
  useEffect(() => {
    if (moveToHeading.current) {
      headingRef.current?.focus();
      moveToHeading.current = false;
    }
  }, [activeDoc]);
  const analysis=useMemo(()=>activeDoc?analyseDocument(activeDoc):null,[activeDoc]);
  const suggested=useMemo(()=>analysis?suggestAdaptation(analysis):null,[analysis]);
  const settings = useMemo(() => getEffectiveSettings(profile, {
    ...(profile === 'high-contrast' ? {} : { theme: 'dark' }),
    ...overrides
  }), [profile, overrides]);
  const setSetting = <K extends keyof ReadingSettings>(key:K,value:ReadingSettings[K])=>{
    setOverrides(old=>({...old,[key]:value}));
  };
  const openDocument=(doc:ReadingDocument)=>{
    importVersion.current++;
    setBusy(false);
    setActiveDoc(doc); setProfile('standard'); setOverrides({}); setFocusId(null);setError('');setPanel(null);
    moveToHeading.current = true;
  };
  const openFile=async(file:File)=>{
    const version = ++importVersion.current;
    setBusy(true);setError('');
    try {
      const doc = await importFile(file);
      if (version === importVersion.current) openDocument(doc);
    } catch (e) {
      if (version === importVersion.current) {
        setError(formatError(e));
        setBusy(false);
      }
    }
  };
  const closeDocument=()=>{moveToHeading.current = true;setSettingsOpen(false);setPanel(null);importVersion.current++;setBusy(false);setActiveDoc(null);setOverrides({});setProfile('standard');setFocusId(null);setError('');};
  const jumpTo=(id:string)=>{setFocusId(id);jumpToBlock(id);};
  const headings=activeDoc?.blocks.filter(block=>block.kind==='heading') ?? [];
  const showError = error && <div role="alert" className="error-banner"><strong>Couldn't open the document.</strong><p>{error}</p></div>;
  const togglePanel = (next: 'outline' | 'signals') => setPanel(current => current === next ? null : next);
  return <div className="app-shell" data-theme={activeDoc ? settings.theme : 'dark'}>
    <a className="skip-link" href="#main-content">Skip to reader</a>
    <header className="app-header">
      <strong className="brand">Clearpath</strong>
      <button className="text-button" type="button" aria-expanded={aboutOpen} aria-controls="project-information"
        onClick={()=>setAboutOpen(!aboutOpen)}>About Clearpath</button>
    </header>
    <div id="project-information" className="project-information" hidden={!aboutOpen}>
        <section className="about-note" aria-labelledby="about-clearpath">
          <h3 id="about-clearpath">About Clearpath</h3>
          <p>Clearpath is an MEng Software Engineering research project. It explores how a reading interface can use rules based on a document's structure to suggest settings you can adjust, such as text size and spacing.</p>
          <p>Participant studies have yet to establish its accessibility or usability benefits. Clearpath is still under development and may contain errors. Always check the original document.</p>
          <AcademicDisclaimer/>
        </section>
      {activeDoc && <DocumentGuidance/>}
    </div>
    <main id="main-content" tabIndex={-1} className={activeDoc ? 'document-workspace' : 'welcome'}>
      {!activeDoc || !analysis ? <section aria-label="Reading workspace">
        <h1 ref={headingRef} tabIndex={-1}>Open a document</h1>
        {showError}
        <FilePicker onFile={openFile} busy={busy}/>
        <AcademicDisclaimer/>
        <DocumentGuidance/>
      </section> : <>
        <div className="document-toolbar">
          <div className="document-heading">
            <h1 ref={headingRef} tabIndex={-1}>{activeDoc.name}</h1>
            <p className="document-stats">{activeDoc.format.toUpperCase()} · {analysis?.words.toLocaleString()} words</p>
          </div>
          <div className="toolbar-actions">
            <FilePicker onFile={openFile} busy={busy} compact/>
            <button type="button" className="text-button" onClick={closeDocument}>Clear</button>
          </div>
        </div>
        <div className="toolbar-controls" role="group" aria-label="Document tools">
          {settings.showOutline && <button className="button" type="button" aria-controls="document-navigation"
            aria-expanded={panel==='outline'} onClick={()=>togglePanel('outline')}>Outline</button>}
          <button className="button" type="button" aria-controls="document-navigation"
            aria-expanded={panel==='signals'} onClick={()=>togglePanel('signals')}>Flagged {analysis?.signals.length}</button>
          <button className="button" type="button" aria-controls="reading-settings" aria-expanded={settingsOpen}
            onClick={()=>setSettingsOpen(!settingsOpen)}>Reading settings</button>
        </div>
        <section id="reading-settings" className="reading-settings" aria-label="Reading settings" hidden={!settingsOpen}>
          <section className="settings-section"><h3>Reading mode</h3><p className="help-text">Presets change several settings together. Fine-tune any control afterwards.</p>
            <div className="profile-buttons" role="group" aria-label="Reading mode">
              {(Object.keys(PROFILE_LABELS) as ReadingProfile[]).map(id=><button type="button" key={id} onClick={()=>{setProfile(id);setOverrides({});}}
                aria-pressed={profile===id} className={profile===id?'selected':''}>{PROFILE_LABELS[id]}</button>)}
            </div>
          </section>
          <section className="settings-section"><h3>Typography</h3>
            <label className="field"><span className="control-label">Font family</span><select value={settings.font} onChange={event=>setSetting('font',event.currentTarget.value as ReadingFont)}>
              {FONTS.map(font=><option key={font} value={font}>{font}</option>)}
            </select></label>
            <RangeControl label="Text size" value={settings.fontSize} min={14} max={28} step={1} display={`${settings.fontSize}px`} onChange={v=>setSetting('fontSize',v)}/>
            <RangeControl label="Line spacing" value={settings.lineHeight} min={1.2} max={2.5} step={0.05} display={`${settings.lineHeight.toFixed(2)}×`} onChange={v=>setSetting('lineHeight',v)}/>
            <RangeControl label="Letter spacing" value={settings.letterSpacing} min={0} max={2.5} step={0.1} display={`${settings.letterSpacing.toFixed(1)}px`} onChange={v=>setSetting('letterSpacing',v)}/>
            <RangeControl label="Line width" value={settings.width} min={40} max={95} step={5} display={`${settings.width}ch`} onChange={v=>setSetting('width',v)}/>
          </section>
          <section className="settings-section"><h3>Display</h3>
            <label className="field"><span className="control-label">Background</span><select value={settings.theme} onChange={event=>setSetting('theme',event.currentTarget.value as ReadingTheme)}>
              {THEMES.map(theme=><option key={theme.value} value={theme.value}>{theme.label}</option>)}
            </select></label>
            <Switch label="Paragraph focus" description="Dim surrounding paragraphs" checked={settings.focus} onChange={v=>setSetting('focus',v)}/>
            <Switch label="Show key information" description="Mark blocks with possible requirements" checked={settings.showSignals} onChange={v=>setSetting('showSignals',v)}/>
            <Switch label="Show outline" description="Keep navigation available" checked={settings.showOutline} onChange={v=>{setSetting('showOutline',v);if(!v)setPanel('signals');}}/>
          </section>
          <button type="button" className="text-button" onClick={()=>{setProfile('standard');setOverrides({});}}>Reset</button>
        </section>
        {showError}
        <div className={panel ? 'reader-layout with-navigation' : 'reader-layout'}>
          <aside id="document-navigation" className="document-navigation" aria-label="Document navigation" hidden={!panel}>
            {panel ? (panel==='outline' ? <nav className="outline-list" aria-label="Document headings">
            {headings.length ? headings.map(h=><button type="button" key={h.id} className="outline-link" onClick={()=>jumpTo(h.id)}>{h.text}</button>)
              : <p className="help-text">No headings identified. Try the guided reading controls to move between paragraphs.</p>}
          </nav> : <section aria-labelledby="flagged-heading">
            <div className="warning-banner detection-warning">
              <h4 id="flagged-heading">Check the original document</h4>
              <p>Clearpath may miss important information or highlight something incorrectly. Always check the original document, especially for deadlines and requirements.</p>
            </div>
            <div className="signals-list">
            {analysis.signals.length ? analysis.signals.map(signal=><button type="button" className="signal-item" key={signal.id} onClick={()=>jumpTo(signal.blockId)}>
              <span className={`signal-tag ${signal.kind}`}>{signal.kind==='deadline'?'Date / deadline':signal.kind}</span><span>{signal.excerpt}</span><small>{signal.page?`Page ${signal.page} · `:''}Jump to source ↗</small>
            </button>) : <p className="help-text">No possible deadlines or requirements detected.</p>}
            </div>
          </section>) : null}
          </aside>
          <section className="reading-workspace" aria-label="Reading workspace">
            {activeDoc.warnings.length>0 && <div className="warning-banner" role="status">{activeDoc.warnings.slice(0,2).map((w,i)=><p key={i}>{w}</p>)}</div>}
            {suggested && profile!==suggested.profile && <div className="suggestion"><p role="status">{suggested.reason}</p>
              <button type="button" className="button" onClick={()=>{setProfile(suggested.profile);setOverrides({});}}>Apply {PROFILE_LABELS[suggested.profile].toLowerCase()}</button>
            </div>}
            <Reader document={activeDoc} analysis={analysis} settings={settings} focusId={focusId} onFocus={setFocusId}/>
            <p className="under-reader">Original content is not intentionally rewritten. Extraction may change reading order or omit complex formatting. Check the source document for important decisions.</p>
          </section>
        </div>
      </>}
    </main>
  </div>;
}
