import {DataGrid, type GridColumn, type GridLocale} from '@tablio/react';
import {FilterBuilder} from '@tablio/react/filters';
import {ar} from '@tablio/react/locales';
import {statusBar} from '@tablio/react/plugins';
import '@tablio/react/style.css';

type City = {id: number; name: string; people: number};
const rows: City[] = [{id: 1, name: 'القاهرة', people: 10_200_000}, {id: 2, name: 'عمّان', people: 4_600_000}];
const columns: GridColumn<City>[] = [
  {id: 'name', header: 'المدينة', pinned: 'left'}, // The start edge: on the right in Arabic.
  {id: 'people', header: 'السكان', format: value => Number(value).toLocaleString(ar.code)},
];
const plugins = [statusBar({labels: ar.statusBar, format: value => value.toLocaleString(ar.code)})];

export function Cities() {
  return <>
    <FilterBuilder columns={columns} locale={ar} />
    <DataGrid rows={rows} columns={columns} getRowId={row => row.id} locale={ar} plugins={plugins} ariaLabel="المدن" showToolbar pagination />
  </>;
}

/** A language of your own. Anything left out stays English. */
export const dutch: GridLocale = {
  code: 'nl',
  grid: {columns: 'Kolommen', noRows: 'Geen rijen', rowCount: {one: '{count} rij', other: '{count} rijen'}, pageStatus: 'Pagina {page} van {pages}'},
};
export const Dutch = () => <DataGrid rows={rows} columns={columns} getRowId={row => row.id} locale={dutch} tabNavigation="exit" direction="ltr" />;
