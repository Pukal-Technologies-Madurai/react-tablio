import { Suspense, useEffect, useState } from 'react';
import { Code2, ExternalLink, Eye, RotateCcw } from 'lucide-react';
import type { Example } from '../examples/registry';
import { javascriptName, loadJavaScript, sharedSources } from '../examples/registry';
import { loadDemoStyles, openOnline } from './onlineEditor';
import Choices from './Choices';
import GridSkeleton from './GridSkeleton';
import CodeBlock from './CodeBlock';
import { packageVersion } from '../version';

const views = [['preview', <><Eye size={16} />Preview</>], ['code', <><Code2 size={16} />View code</>]] as const;
const languages = [['ts', 'TypeScript'], ['js', 'JavaScript']] as const;
type Language = typeof languages[number][0];
// Stays while the reader goes from page to page.
let lastLanguage: Language = 'ts';

export default function ExamplePreview({ example }: { example: Example }) {
  const [mode, setMode] = useState<'preview' | 'code'>('preview');
  const [fileIndex, setFileIndex] = useState(0);
  const [revision, setRevision] = useState(0);
  const [language, setLanguage] = useState(lastLanguage);
  const [javascript, setJavascript] = useState<Record<string, string>>({});
  // The card has only the rim of a pane (`lit`): a grid in full screen has to rise above the page, and cannot from inside glass.
  const Demo = example.component;
  const files = [{ name: example.file, code: example.source }, ...sharedSources], file = files[fileIndex];
  useEffect(() => {
    if (mode !== 'code' || language !== 'js' || javascript[file.name]) return;
    let current = true;
    loadJavaScript(file.name).then(code => { if (current) setJavascript(all => ({ ...all, [file.name]: code })); });
    return () => { current = false; };
  }, [mode, language, file.name, javascript]);
  const nameOf = (name: string) => language === 'js' ? javascriptName(name) : name;
  // These two demonstrate light and dark themselves, so they do not follow the site.
  const ownTheme = ['controls', 'colors'].includes(example.id) || undefined;
  return <section className="example-card lit" data-paper={ownTheme} aria-label={`${example.title} playground`}>
    <div className="example-bar">
      <Choices className="segmented" label="Example view" value={mode} onChange={setMode} options={views} />
      <button className="button subtle online" onPointerEnter={loadDemoStyles} onFocus={loadDemoStyles} onClick={() => openOnline(example)} title="Opens this example in StackBlitz, in a new tab"><ExternalLink size={15} />Edit online</button>
      <button className="icon-button" title="Reset example" aria-label="Reset example" onClick={() => setRevision(value => value + 1)}><RotateCcw size={16} /></button>
    </div>
    <div hidden={mode !== 'preview'}><Suspense fallback={<GridSkeleton label="Loading example…" rows={7} />}><Demo key={revision} /></Suspense></div>
    {mode === 'code' && <div className="source-panel">
      <Choices className="segmented languages" label="Language" value={language} onChange={next => { lastLanguage = next; setLanguage(next); }} options={languages} />
      <div className="file-tabs" aria-label="Source files">{files.map((item, index) => (
        <button key={item.name} aria-pressed={fileIndex === index} onClick={() => setFileIndex(index)}>{nameOf(item.name)}</button>
      ))}</div>
      <CodeBlock key={nameOf(file.name)} code={language === 'ts' ? file.code : javascript[file.name] ?? 'Loading…'} language={language === 'ts' ? 'tsx' : 'jsx'} title={nameOf(file.name)} />
      <p className="source-note">This is the running example’s source. Copy the example and its shared files into the same folder. Demo styles are in <code>src/styles.css</code>.</p>
    </div>}
    <div className="example-footnote"><span className="live-dot" />Interactive example<span className="push-right">@tablio/react · v{packageVersion}</span></div>
  </section>;
}
