import { useEffect, useRef, useState } from 'react';
import { DataGrid, type GridApi, type GridColumn } from '@tablio/react';
import { useInView } from '../hooks';
import Choices from '../components/Choices';
import { useGridLook } from './look';

type Team = { team: string; points: number; goals: number; conceded: number };
const rows: Team[] = [
  { team: 'Harbour City', points: 43, goals: 38, conceded: 14 }, { team: 'Northgate Rovers', points: 41, goals: 45, conceded: 26 }, { team: 'Vale United', points: 36, goals: 29, conceded: 18 },
  { team: 'Ironbridge', points: 33, goals: 40, conceded: 33 }, { team: 'Kestrel Athletic', points: 27, goals: 22, conceded: 24 }, { team: 'Marsh Town', points: 16, goals: 17, conceded: 31 },
];
const columns: GridColumn<Team>[] = [
  { id: 'team', header: 'Club', width: 160, render: ({ value }) => <strong>{value}</strong> },
  { id: 'points', header: 'Pts', width: 76 }, { id: 'goals', header: 'For', width: 76 }, { id: 'conceded', header: 'Against', width: 96 },
];
const orders = [['points', 'Most points', 'desc'], ['goals', 'Most goals', 'desc'], ['conceded', 'Best defence', 'asc']] as const;

export default function Sports() {
  const [ref, seen] = useInView<HTMLDivElement>({ once: true, margin: '-25% 0px' });
  const api = useRef<GridApi | null>(null);
  const [order, setOrder] = useState<string>('conceded');
  // Not state: a click in the same moment as the arrival has to count at once.
  const byHand = useRef(false);
  function sortBy(id: string) {
    const [, , direction] = orders.find(item => item[0] === id)!;
    if (api.current) api.current.restoreState({ ...api.current.getState(), sort: [{ id, direction }] });
    setOrder(id);
  }
  // The league puts itself in order when it comes into view.
  useEffect(() => { if (seen && !byHand.current) sortBy('points'); }, [seen]);
  return <div ref={ref} className="live rows-glide">
    <Choices label="Order the league" value={order as typeof orders[number][0]} options={orders.map(([id, label]) => [id, label] as const)} onChange={id => { byHand.current = true; sortBy(id); }} />
    <DataGrid rows={rows} columns={columns} getRowId={row => row.team} height={310} rowHeight={44} apiRef={api} initialState={{ sort: [{ id: 'conceded', direction: 'asc' }] }}
      onSortChange={sort => setOrder(sort.length === 1 ? sort[0].id : '')} ariaLabel="League" {...useGridLook()} />
  </div>;
}
