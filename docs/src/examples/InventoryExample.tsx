import { useMemo, useRef, useState } from 'react';
import { DataGrid, useGridHistory, type GridApi, type GridColumn } from '@tablio/react';
import { downloadXlsx } from '@tablio/react/excel';
import { createConditionalFormat } from '@tablio/react/formatting';
import '@tablio/react/style.css';

type Item = { id: number; sku: string; name: string; warehouse: string; stock: number; reorderAt: number; cost: number };
const products = ['Desk lamp', 'Office chair', 'Notebook', 'Monitor arm', 'Water bottle', 'Backpack', 'Keyboard', 'Cable set'];
const warehouses = ['Chennai', 'Madurai', 'Salem'];
const initialItems: Item[] = Array.from({ length: 24 }, (_, index) => ({
  id: index + 1, sku: `SKU-${1001 + index}`, name: products[index % products.length], warehouse: warehouses[index % 3],
  stock: (index * 37) % 90, reorderAt: 20 + (index % 4) * 5, cost: 4 + (index * 13) % 60,
}));

const wholeNumber = (text: string) => {
  const value = Number(text);
  if (!text.trim() || !Number.isInteger(value)) throw new Error('Enter a whole number');
  return value;
};
const notNegative = (value: unknown) => Number(value) < 0 ? 'Use 0 or more' : null;
const getRowId = (item: Item) => item.id;
const value = (item: Item) => item.stock * item.cost;
const isLow = (item: Item) => item.stock <= item.reorderAt;

const columns: GridColumn<Item>[] = [
  { id: 'sku', header: 'SKU', width: 120, pinned: 'left' },
  { id: 'name', header: 'Product', width: 170 },
  { id: 'warehouse', header: 'Warehouse', width: 140, editable: true, editor: 'select', editorOptions: warehouses },
  { id: 'stock', header: 'In stock', width: 120, editable: true, parse: wholeNumber, validate: notNegative },
  { id: 'reorderAt', header: 'Reorder at', width: 130, editable: true, parse: wholeNumber, validate: notNegative },
  { id: 'value', header: 'Value', width: 130, valueGetter: value, format: amount => `$${Number(amount).toLocaleString('en-US')}`, excelFormat: '#,##0' },
];
const getCellFormat = createConditionalFormat<Item>([
  { columnId: 'stock', when: (_stock, row) => isLow(row), style: { backgroundColor: '#fde3df', color: '#8a1c10', fontWeight: 600 }, title: 'Time to reorder' },
], columns);
const initialState = { groupBy: ['warehouse'], aggregations: { stock: 'sum', value: 'sum' } } as const;

export default function InventoryExample() {
  const api = useRef<GridApi | null>(null);
  const history = useGridHistory(initialItems, { getRowId, columns });
  const [onlyLow, setOnlyLow] = useState(false);
  const low = useMemo(() => history.rows.filter(isLow), [history.rows]);

  async function exportExcel() {
    const data = api.current!.getExportData<Item>();
    await downloadXlsx('inventory', data.rows, data.columns, { sheetName: 'Inventory' });
  }

  return <>
    <div className="demo-controls">
      <span role="status">{low.length} products to reorder</span>
      <label><input type="checkbox" checked={onlyLow} onChange={event => setOnlyLow(event.target.checked)} /> Show only these</label>
      <button className="button subtle push-right" disabled={!history.canUndo} onClick={history.undo}>Undo</button>
      <button className="button subtle" disabled={!history.canRedo} onClick={history.redo}>Redo</button>
      <button className="button subtle" onClick={exportExcel}>Export to Excel</button>
    </div>
    <DataGrid rows={onlyLow ? low : history.rows} columns={columns} getRowId={getRowId} apiRef={api}
      ariaLabel="Inventory" height={520} showToolbar showQuickFilter enableGrouping cellSelection expandedGroupIds="all"
      initialState={{ ...initialState, groupBy: [...initialState.groupBy] }} getCellFormat={getCellFormat}
      onCellEdit={history.onCellEdit} onPasteCells={history.onPasteCells} />
  </>;
}
