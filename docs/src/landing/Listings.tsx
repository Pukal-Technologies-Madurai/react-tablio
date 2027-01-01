import { useState } from 'react';
import { DataGrid, type GridColumn } from '@tablio/react';
import Choices from '../components/Choices';
import { useGridLook } from './look';

type Show = { id: number; time: string; title: string; channel: string; kind: string; minutes: number };
const rows: Show[] = ([
  ['18:00', 'Evening Report', 'One', 'News', 30], ['18:30', 'Track Cycling', 'Arena', 'Live', 120], ['19:00', 'The Glass Orchard', 'One', 'Series', 50],
  ['19:15', 'Slow Trains', 'Meadow', 'Series', 45], ['20:00', 'Kitchen Physics', 'Meadow', 'Series', 40], ['20:30', 'Harbour City v Vale', 'Arena', 'Live', 105],
  ['21:00', 'Last Ferry Home', 'One', 'Film', 118], ['21:30', 'Orbit of Two', 'Meadow', 'Film', 132], ['22:30', 'Late Report', 'One', 'News', 20],
] as const).map(([time, title, channel, kind, minutes], id) => ({ id, time, title, channel, kind, minutes }));
const columns: GridColumn<Show>[] = [
  { id: 'title', header: 'Programme', width: 190 }, { id: 'time', header: 'Time', width: 84, render: ({ value }) => <strong className="figures">{value}</strong> },
  { id: 'channel', header: 'Channel', width: 110 }, { id: 'kind', header: 'Kind', width: 100 }, { id: 'minutes', header: 'Length', width: 130, format: value => `${value} min` },
];
const aggregations = { minutes: 'sum' } as const;
const choices: [string, string[]][] = [['By channel', ['channel']], ['By kind', ['kind']], ['Both', ['channel', 'kind']], ['By time', []]];

export default function Listings() {
  const [groupBy, setGroupBy] = useState<string[]>(['channel']);
  const [open, setOpen] = useState<ReadonlySet<string | number> | 'all'>('all');
  return <div className="live rows-glide">
    <Choices label="Group the listings" value={choices.find(([, value]) => value.join() === groupBy.join())?.[0]} options={choices.map(([label]) => [label, label] as const)}
      onChange={label => { setGroupBy(choices.find(choice => choice[0] === label)![1]); setOpen('all'); }} />
    <DataGrid rows={rows} columns={columns} getRowId={row => row.id} height={430} rowHeight={42} enableGrouping groupBy={groupBy} onGroupByChange={setGroupBy} aggregations={aggregations}
      expandedGroupIds={open} onExpandedGroupIdsChange={setOpen} ariaLabel="Tonight's listings" {...useGridLook()} />
  </div>;
}
