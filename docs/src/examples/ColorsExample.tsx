import { useState } from 'react';
import { DataGrid, type Aggregation, type GridColors } from '@tablio/react';
import { palettes, type PaletteName } from '@tablio/react/themes';
import '@tablio/react/style.css';
import { employees, getRowId } from './data';
import { columns } from './columns';

type Mode = 'light' | 'dark' | 'auto';
const names = Object.keys(palettes) as PaletteName[];
const aggregations: Record<string, Aggregation> = { salary: 'avg' };
const initialState = { groupBy: ['department'], aggregations };
const fields = [['primary', 'Primary'], ['secondary', 'Secondary'], ['background', 'Background'], ['text', 'Text']] as const;

export default function ColorsExample() {
  const [mode, setMode] = useState<Mode>('dark');
  const [palette, setPalette] = useState<PaletteName>('emerald');
  // Colors picked by hand, kept apart for light and dark.
  const [custom, setCustom] = useState<{ light: GridColors; dark: GridColors }>({ light: {}, dark: {} });
  const [expanded, setExpanded] = useState<ReadonlySet<string | number> | 'all'>('all');
  const [systemDark] = useState(() => globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  const edited = mode === 'dark' || (mode === 'auto' && systemDark) ? 'dark' : 'light';
  const colors = {
    light: { ...palettes[palette].light, ...custom.light },
    dark: { ...palettes[palette].dark, ...custom.dark },
  };
  const pick = (field: keyof GridColors, value: string) => setCustom(current => ({ ...current, [edited]: {
    ...current[edited], [field]: value,
    // Leave these out for a new background, so the grid derives a header and borders that match it.
    ...(field === 'background' && { surface: undefined, border: undefined }),
  } }));

  return <>
    <div className="demo-controls color-controls">
      <div className="palette-buttons" role="group" aria-label="Color set">{names.map(name => (
        <button key={name} type="button" aria-pressed={palette === name}
          onClick={() => { setPalette(name); setCustom({ light: {}, dark: {} }); }}>
          <span className="swatches" aria-hidden="true">
            <i style={{ background: palettes[name][edited].primary }} /><i style={{ background: palettes[name][edited].secondary }} />
          </span>{name}
        </button>
      ))}</div>
      <label>Mode<select value={mode} onChange={event => setMode(event.target.value as Mode)}>
        <option value="light">Light</option><option value="dark">Dark</option><option value="auto">Follow system</option>
      </select></label>
      {fields.map(([field, label]) => <label key={field}>{label}
        <input type="color" value={colors[edited][field]}
          onChange={event => pick(field, event.target.value)} />
      </label>)}
    </div>
    <DataGrid rows={employees} columns={columns} getRowId={getRowId} theme={mode} colors={colors}
      enableGrouping initialState={initialState} expandedGroupIds={expanded} onExpandedGroupIdsChange={setExpanded}
      enableRowSelection showToolbar showQuickFilter height={520} rowHeight={56} ariaLabel="Employees in your colors" />
  </>;
}
