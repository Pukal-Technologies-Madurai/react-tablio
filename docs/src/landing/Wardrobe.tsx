import { Suspense, useState } from 'react';
import Choices from '../components/Choices';
import GridSkeleton from '../components/GridSkeleton';
import { useInView } from '../hooks';
import { tableComponents, themedTables } from '../showcase/tables';

const picks = ['LeagueTable', 'MusicChart', 'IncomeStatement', 'DepartureBoard', 'LootInventory', 'GlassPipeline'].map(id => themedTables.find(table => table.id === id)!);

export default function Wardrobe() {
  const [ref, near] = useInView<HTMLDivElement>({ once: true, margin: '400px' });
  const [picked, setPicked] = useState(picks[0].id);
  const Table = tableComponents[picked];
  return <div ref={ref} className="live">
    <Choices label="Choose a look" value={picked} onChange={setPicked} options={picks.map(table => [table.id, table.title] as const)} />
    <div className="wardrobe" key={picked}>{near && <Suspense fallback={<GridSkeleton label="Loading table…" />}><Table /></Suspense>}</div>
  </div>;
}
