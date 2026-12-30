import { Suspense, useState } from 'react';
import { useInView } from '../hooks';
import { tableComponents, themedTables } from '../showcase/tables';

const picks = ['LeagueTable', 'MusicChart', 'IncomeStatement', 'DepartureBoard', 'LootInventory', 'GlassPipeline'].map(id => themedTables.find(table => table.id === id)!);

export default function Wardrobe() {
  const [ref, near] = useInView<HTMLDivElement>({ once: true, margin: '400px' });
  const [picked, setPicked] = useState(picks[0].id);
  const Table = tableComponents[picked];
  return <div ref={ref} className="live">
    <div className="chips" role="group" aria-label="Choose a look">{picks.map(table => <button key={table.id} aria-pressed={table.id === picked} onClick={() => setPicked(table.id)}>{table.title}</button>)}</div>
    <div className="wardrobe" key={picked}>{near && <Suspense fallback={null}><Table /></Suspense>}</div>
  </div>;
}
