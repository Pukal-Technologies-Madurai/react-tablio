import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataGrid, type GridColumn } from '@tablio/react';
import { createThemeCss, themeVariables, type ThemeTokens } from '@tablio/react/themes';
import CodeBlock from '../components/CodeBlock';
import { employees, getRowId, money, type Employee } from '../examples/data';
import { packageName } from '../version';

const columns: GridColumn<Employee>[] = [
  { id: 'name', header: 'Employee', width: 190 }, { id: 'role', header: 'Role', width: 190 },
  { id: 'department', header: 'Department', width: 140 }, { id: 'salary', header: 'Salary', width: 120, format: money },
];
type Settings = Required<Omit<ThemeTokens, 'fontSize' | 'borderRadius' | 'cellPadding'>> & { fontSize: number; borderRadius: number; cellPadding: number; rowHeight: number };
const system = 'system-ui, sans-serif';
const light: Settings = { colorScheme: 'light', background: '#ffffff', foreground: '#17212f', headerBackground: '#f4f6f9', headerForeground: '#17212f', surface: '#f4f6f9', border: '#d9dfe7',
  accent: '#265ad9', secondary: '#0e7490', danger: '#b91c1c', selection: '#e8f0ff', hover: '#eef2f7', fontFamily: system, fontSize: 13, borderRadius: 0, cellPadding: 12, rowHeight: 36 };
/** Starting points matching the built-in themes, with solid colors because color inputs have no transparency. */
const presets: Record<string, Settings> = {
  Light: light,
  Dark: { ...light, colorScheme: 'dark', background: '#18212d', foreground: '#edf2fa', headerBackground: '#222f40', headerForeground: '#edf2fa', surface: '#222f40', border: '#40516a', accent: '#8cb9ff', secondary: '#5fd0e6', danger: '#fca5a5', selection: '#283f5b', hover: '#223041' },
  Minimal: { ...light, headerBackground: '#ffffff', headerForeground: '#5a6675', surface: '#ffffff', border: '#e8ebef', cellPadding: 14, hover: '#f5f6f7' },
  Enterprise: { ...light, headerBackground: '#1f3a5f', headerForeground: '#ffffff', surface: '#eaf0f7', border: '#c5cfdb', accent: '#1d5fae', selection: '#dce9f8', hover: '#edf3f9', borderRadius: 4, cellPadding: 10 },
  Spreadsheet: { ...light, headerBackground: '#f1f3f4', surface: '#f1f3f4', border: '#d0d3d6', accent: '#14733b', selection: '#e4f2e9', hover: '#ffffff', fontFamily: 'Calibri, Arial, sans-serif', fontSize: 14, cellPadding: 6, rowHeight: 28 },
};
const colors: [keyof Settings, string][] = [['background', 'Background'], ['foreground', 'Text'], ['headerBackground', 'Header'], ['headerForeground', 'Header text'],
  ['surface', 'Group rows'], ['border', 'Borders'], ['accent', 'Primary'], ['secondary', 'Secondary'], ['danger', 'Errors'], ['selection', 'Selection'], ['hover', 'Hover']];
const sizes: [keyof Settings, string, number, number][] = [['fontSize', 'Font size', 10, 20], ['rowHeight', 'Row height', 24, 64], ['borderRadius', 'Border radius', 0, 20], ['cellPadding', 'Cell padding', 2, 28]];
const fonts = { 'System': system, 'Calibri': 'Calibri, Arial, sans-serif', 'Georgia': 'Georgia, serif', 'Monospace': 'ui-monospace, Consolas, monospace' };

export default function ThemeBuilder() {
  const [settings, setSettings] = useState(light);
  const { rowHeight, ...tokens } = settings;
  const set = (key: keyof Settings, value: string | number) => setSettings(current => ({ ...current, [key]: value }));
  const css = createThemeCss('custom', tokens);
  const style = useMemo(() => ({ ...themeVariables(tokens), colorScheme: tokens.colorScheme }), [settings]);
  function download() {
    const url = URL.createObjectURL(new Blob([css], { type: 'text/css' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'tablio-theme.css'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Theme builder</strong></div>
    <header className="page-heading"><div className="eyebrow">Make it yours</div><h1>Theme builder</h1>
      <p>Choose a starting point, adjust it, then download the CSS. To only set a few colors, use the <Link to="/theming">colors prop</Link> instead.</p></header>
    <fieldset className="demo-controls playground-controls">
      <legend className="visually-hidden">Theme settings</legend>
      <label>Start from<select defaultValue="Light" onChange={event => setSettings(presets[event.target.value])}>{Object.keys(presets).map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Font<select value={settings.fontFamily} onChange={event => set('fontFamily', event.target.value)}>{Object.entries(fonts).map(([name, value]) => <option key={name} value={value}>{name}</option>)}</select></label>
      {colors.map(([key, label]) => <label key={key}>{label}<input type="color" value={String(settings[key])} onChange={event => set(key, event.target.value)} /></label>)}
      {sizes.map(([key, label, min, max]) => <label key={key}>{label}: {settings[key]}px<input type="range" min={min} max={max} value={Number(settings[key])} onChange={event => set(key, Number(event.target.value))} /></label>)}
    </fieldset>
    <DataGrid rows={employees} columns={columns} getRowId={getRowId} height={420} rowHeight={rowHeight} style={style} ariaLabel="Theme preview" enableRowSelection showToolbar />
    <section className="doc-section" id="code"><h2>Use the theme</h2>
      <p>Import the file after the grid's stylesheet. Row height is a grid prop because virtual scrolling needs the number.</p>
      <button type="button" className="button primary" onClick={download}>Download CSS</button>
      <CodeBlock code={css} title="tablio-theme.css" />
      <CodeBlock code={`import '${packageName}/style.css';\nimport './tablio-theme.css';\n\n<DataGrid theme="custom" rowHeight={${rowHeight}} rows={rows} columns={columns} getRowId={getRowId} />`} title="App.tsx" />
    </section>
  </article>;
}
