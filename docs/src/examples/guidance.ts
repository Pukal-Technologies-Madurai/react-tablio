/** What people get wrong with each example, and where to read on. A test checks that every example has both and that the addresses exist. */
export type Mistake = { problem: string; fix: string };
export type Guidance = { mistakes: Mistake[]; related: string[] };

const stable: Mistake = { problem: 'Creating columns, plugins or callbacks while rendering', fix: 'Define them outside the component or memoize them. New ones on every render make the grid do its work again.' };
const commit: Mistake = { problem: 'An edit disappears after Enter', fix: 'onCellEdit only proposes the change. Your code has to put it into rows, with a new row object.' };
const keepSource: Mistake = { problem: 'Creating the datasource while rendering', fix: 'Create it once, for example in an effect, and call dispose() on cleanup. A new datasource starts with an empty cache.' };

export const guidance: Record<string, Guidance> = {
  inventory: { mistakes: [
    { problem: 'Storing the calculated value', fix: 'Calculate it with valueGetter. Then it is right after every edit, and the totals are too.' },
    { problem: 'when: ({ row }) => … in a format rule', fix: 'The function gets the value first and the row second: when: (value, row) => …' },
    { problem: 'Warnings that depend on color alone', fix: 'Add a title to the rule, and say how many there are in words.' },
  ], related: ['/examples/editing', '/examples/conditional-formatting', '/examples/grouping', '/examples/excel-print'] },
  basic: { mistakes: [
    { problem: 'Using the row index as its ID', fix: 'Return something that belongs to the record, such as its database ID. Selection and open rows are remembered by ID.' },
    { problem: 'The grid has no styles', fix: 'Import @tablio/react/style.css once in your app.' }, stable,
  ], related: ['/examples/controls', '/examples/columns', '/getting-started'] },
  controls: { mistakes: [
    { problem: 'Selecting all selects more than people see', fix: 'Set selectAllMode to "filtered" or "page".' },
    { problem: 'The grid is taller than expected, or shows few rows', fix: 'height includes the toolbar, header and paging bar. Leave room for them.' },
  ], related: ['/examples/filtering', '/examples/selection', '/theming'] },
  colors: { mistakes: [
    { problem: 'Dark colors, but light inputs and scrollbars', fix: 'Set theme="dark" or theme="auto" together with your dark colors.' },
    { problem: 'Filling in every color', fix: 'Start with primary. The shades you leave out are derived from it.' },
  ], related: ['/theming', '/themes', '/examples/conditional-formatting'] },
  'custom-cells': { mistakes: [
    { problem: 'Sorting follows the wrong text', fix: 'Sorting uses the value of the column, not what render shows. Point field or valueGetter at the value to sort by.' },
    { problem: 'Tall content is cut off', fix: 'Rows have a fixed height. Raise rowHeight, or use getRowHeight for single rows.' }, stable,
  ], related: ['/examples/custom-rendering', '/examples/conditional-formatting', '/examples/million-rows'] },
  'conditional-formatting': { mistakes: [
    { problem: 'Meaning that is only in the color', fix: 'Add a title or an icon, so people who cannot tell the colors apart understand it too.' },
    { problem: 'Slow scrolling', fix: 'getCellFormat runs for every cell on the screen. Calculate totals and limits once, outside it.' },
    { problem: 'Setting background instead of backgroundColor', fix: 'Use backgroundColor. The shorthand is not supported.' },
  ], related: ['/examples/custom-cells', '/examples/colors', '/examples/excel-print'] },
  filtering: { mistakes: [
    { problem: 'An empty page after filtering', fix: 'When you control page yourself, set it to 0 whenever a filter changes.' },
    { problem: 'A number filter that finds nothing', fix: 'Number filters need numbers. Text such as "42" is not converted; convert the data first.' },
  ], related: ['/examples/filter-builder', '/examples/controls', '/examples/state'] },
  'filter-builder': { mistakes: [
    { problem: 'A condition seems to have no effect', fix: 'Conditions without a value are not applied until they are complete.' },
    { problem: 'Filtering remote rows in the browser', fix: 'Send the filter expression to your server and reset the datasource. Only loaded rows are in the browser.' },
  ], related: ['/examples/filtering', '/examples/state', '/examples/remote'] },
  selection: { mistakes: [
    { problem: 'Checkboxes that do not change', fix: 'With selectedIds you own the selection. Store what onSelectionChange gives you.' },
    { problem: 'Adding to the same Set', fix: 'Pass a new Set. React does not notice a change inside the old one.' },
  ], related: ['/examples/excel-print', '/examples/controls', '/examples/keyboard'] },
  columns: { mistakes: [
    { problem: 'Columns are wider than the width you set', fix: 'Columns stretch to fill the grid. Use fillWidth={false} for exact widths.' },
    { problem: 'Resizing or hiding does nothing', fix: 'With columnState you own the layout. Store what onColumnStateChange gives you.' },
    { problem: 'Pinning more columns than fit', fix: 'Pinned columns cover the others on small screens. Pin one or two.' },
  ], related: ['/examples/layout', '/examples/state', '/examples/plugins'] },
  layout: { mistakes: [
    { problem: 'Expecting the grid to calculate the total row', fix: 'Pinned rows show the values you give them. Calculate totals with aggregate, or use grouping.' },
    { problem: 'A group header appears twice', fix: 'Pinning or moving one of its columns splits a group. Keep its columns together.' },
  ], related: ['/examples/columns', '/examples/grouping'] },
  grouping: { mistakes: [
    { problem: 'Grouping that changes back at once', fix: 'With groupBy you own the grouping. Store what onGroupByChange gives you, or set only the start with initialState.' },
    { problem: 'Grouping rows that are not loaded', fix: 'This works on rows in the browser. For data on a server, use groups made by the server.' },
  ], related: ['/examples/remote-groups', '/examples/models', '/examples/charts'] },
  details: { mistakes: [
    { problem: 'The panel is cut off', fix: 'All panels have the height detailRowHeight. Make room for the largest, or let the content scroll.' },
    { problem: 'Loading all details in advance', fix: 'Load them when a row opens; see details from the server.' },
  ], related: ['/examples/remote-details', '/examples/custom-cells', '/examples/keyboard'] },
  editing: { mistakes: [commit,
    { problem: 'Text where a number should be', fix: 'Convert it in parse. An error thrown there is shown beside the editor.' },
    { problem: 'Pasting changes only one cell', fix: 'Add onPasteCells and apply all its changes in one update.' },
  ], related: ['/examples/history', '/examples/async-validation', '/examples/batch-editing'] },
  history: { mistakes: [
    { problem: 'Undo skips a change', fix: 'Changes you make outside the hook are not in its history. Use its transaction function for them.' },
    { problem: 'New rows from the server do not show', fix: 'The hook owns the rows after the first render. Call reset with the new ones.' },
  ], related: ['/examples/editing', '/examples/fill-reorder', '/examples/batch-editing'] },
  'batch-editing': { mistakes: [
    { problem: 'Saved cells return to their old value', fix: 'onSave has to update rows too, not only send the changes.' },
    { problem: 'Swallowing an error in onSave', fix: 'Let the promise reject. Only then are the drafts kept.' },
  ], related: ['/examples/optimistic-editing', '/examples/history', '/examples/editing'] },
  'optimistic-editing': { mistakes: [
    { problem: 'A failed save is not taken back', fix: 'save must reject. fetch does not reject for status 400 or 500, so check response.ok and throw.' },
    { problem: 'The old value flashes after saving', fix: 'With useOptimisticEditing, update your rows before save resolves.' },
  ], related: ['/examples/batch-editing', '/examples/live-updates', '/examples/remote'] },
  'async-validation': { mistakes: [
    { problem: 'Ignoring the signal', fix: 'Pass it to fetch, so a check stops when the value changes again.' },
    { problem: 'Checking only in the browser', fix: 'The server has to check again when it saves. Somebody else may have taken the value.' },
  ], related: ['/examples/editing', '/examples/custom-editors', '/examples/optimistic-editing'] },
  'custom-editors': { mistakes: [
    { problem: 'Enter does not save', fix: 'Your editor decides what Enter does. Call onCommit when it should save.' },
    { problem: 'Saving the label instead of the value', fix: 'Use { value, label } options. The value keeps its type, and search still finds the label.' },
  ], related: ['/examples/custom-rendering', '/examples/editing', '/examples/async-validation'] },
  'fill-reorder': { mistakes: [
    { problem: 'No fill handle', fix: 'It needs cellSelection and onPasteCells as well.' },
    { problem: 'Rows cannot be dragged', fix: 'Row dragging is off while the grid is sorted, grouped or a tree, because the order is not yours then.' },
  ], related: ['/examples/history', '/examples/editing', '/examples/keyboard'] },
  virtualization: { mistakes: [
    { problem: 'Searching the page finds only some rows', fix: 'Only the rows on the screen are in the page. Offer the quick search of the grid.' },
    { problem: 'A very large overscan', fix: 'It makes every scroll step draw more rows. The default suits most tables.' },
  ], related: ['/examples/million-rows', '/examples/worker', '/performance'] },
  'million-rows': { mistakes: [
    { problem: 'Measuring text inside getRowHeight', fix: 'It runs once for every row. Decide from the data, for example by the length of a note.' },
    { problem: 'Sending a million rows to the browser', fix: 'That is a large download. Load blocks from the server when people look at only a few.' },
  ], related: ['/examples/virtualization', '/examples/remote', '/performance'] },
  worker: { mistakes: [
    { problem: 'Columns with functions', fix: 'Functions cannot be sent to a worker. Use columns that read a field.' },
    { problem: 'A worker for small tables', fix: 'Copying the rows takes time too. Measure first; a few thousand rows sort faster without one.' },
    { problem: 'Workers that stay after leaving the page', fix: 'Call dispose() when the component goes away.' },
  ], related: ['/examples/virtualization', '/performance', '/examples/remote'] },
  remote: { mistakes: [keepSource,
    { problem: 'Sorting changes the arrow but not the rows', fix: 'The server has to sort. Call datasource.reset with the new query in onSortChange.' },
    { problem: 'A block with fewer rows than asked for', fix: 'Return every row inside rowCount. A short block is an error, so that rows never change places.' },
  ], related: ['/examples/remote-tree', '/examples/optimistic-editing', '/examples/live-updates'] },
  'remote-tree': { mistakes: [keepSource,
    { problem: 'The same ID on two levels', fix: 'IDs must be unique in the whole tree. Combine the level and the ID if needed.' },
    { problem: 'No rowCount', fix: 'Every level has to say how many rows it has.' },
  ], related: ['/examples/models', '/examples/remote-groups', '/examples/remote'] },
  'remote-groups': { mistakes: [keepSource,
    { problem: 'Returning rows too early', fix: 'Return groups while groupKeys is shorter than groupBy, and rows only inside the last group.' },
  ], related: ['/examples/grouping', '/examples/remote-pivot', '/examples/remote-tree'] },
  'remote-pivot': { mistakes: [keepSource,
    { problem: 'A getColumn function made while rendering', fix: 'Keep it stable, or the columns are built again each time.' },
  ], related: ['/examples/models', '/examples/remote-groups', '/examples/charts'] },
  'remote-details': { mistakes: [
    { problem: 'Old details after an edit', fix: 'Opened details are cached. Call invalidate(id) on the loader after you change a record.' },
    { problem: 'Detail panels in a remote tree or groups', fix: 'They are not available there. Use them in a flat remote grid.' },
  ], related: ['/examples/details', '/examples/remote'] },
  'live-updates': { mistakes: [
    { problem: 'An older message replaces a newer row', fix: 'Give rows a version and pass getRowVersion.' },
    { problem: 'Setting state for every message', fix: 'Connect the socket with connectLiveUpdates. It applies messages in batches.' },
    { problem: 'The connection stays open', fix: 'Call close() when the component goes away.' },
  ], related: ['/examples/remote', '/examples/optimistic-editing', '/performance'] },
  models: { mistakes: [
    { problem: 'A tree fails because a parent is missing', fix: 'Every parent ID has to exist. Show rows without a parent in a list of their own.' },
    { problem: 'Expecting Excel formulas', fix: 'Formulas are experimental. They calculate numbers with a few functions, one row at a time.' },
  ], related: ['/examples/remote-tree', '/examples/remote-pivot', '/examples/grouping'] },
  charts: { mistakes: [
    { problem: 'Hundreds of categories in one chart', fix: 'Group small ones together with aggregateChartData, or show the top ten.' },
    { problem: 'A chart without words', fix: 'Give it a label, and keep the numbers in the grid beside it.' },
  ], related: ['/examples/custom-cells', '/examples/grouping', '/examples/filtering'] },
  'excel-print': { mistakes: [
    { problem: 'Exporting the source rows', fix: 'Use getExportData. It has the filtered, sorted rows and the visible columns.' },
    { problem: 'Looking for a PDF download', fix: 'Printing opens the dialog of the browser. Choose Save as PDF there.' },
    { problem: 'Importing without checking errors', fix: 'rowsFromSheet lists rows with problems in errors. Show them before you add the rest.' },
  ], related: ['/examples/selection', '/examples/conditional-formatting', '/examples/editing'] },
  keyboard: { mistakes: [
    { problem: 'People get stuck in a large grid with Tab', fix: 'Set tabNavigation="exit". Arrow keys still reach every cell.' },
    { problem: 'Two grids with the same name', fix: 'Give each one its own ariaLabel, so screen readers can tell them apart.' },
  ], related: ['/accessibility', '/examples/editing', '/examples/localization'] },
  localization: { mistakes: [
    { problem: 'Translated buttons, but your own headers in English', fix: 'locale covers the texts of the grid. Translate header and your data yourself.' },
    { problem: 'Pinning to the right for right-to-left pages', fix: 'pinned: "left" means the start edge. It is on the right there by itself.' },
  ], related: ['/accessibility', '/examples/extension', '/examples/keyboard'] },
  headless: { mistakes: [
    { problem: 'Nothing sorts or searches', fix: 'Every feature is off until you pass true or options.' },
    { problem: 'Passing the whole table to child components', fix: 'Pass the row or cell they show. React compares every prop in development, which is slow for all rows.' },
    { problem: 'No keyboard support', fix: 'The markup is yours, and so are its keyboard behavior and names. Use DataGrid if you want them ready.' },
  ], related: ['/integrations', '/examples/custom-rendering', '/examples/plugins'] },
  plugins: { mistakes: [stable,
    { problem: 'Two plugins with the same name', fix: 'Names must be unique in a grid. setup runs once for each name.' },
    { problem: 'Expecting a saved selection', fix: 'persistState keeps the layout, sorting and filters. It does not store the selection, the page or open rows.' },
  ], related: ['/examples/state', '/examples/custom-rendering', '/examples/headless'] },
  'custom-rendering': { mistakes: [
    { problem: 'Creating editors while rendering', fix: 'Keep the editors object and its components outside your component. Otherwise an open editor starts again.' },
    { problem: 'The editor value is text', fix: 'What you pass to onChange is saved as it is, without parse. Pass the right type.' },
  ], related: ['/examples/custom-editors', '/examples/custom-cells', '/examples/plugins'] },
  extension: { mistakes: [
    { problem: 'Changing rows in valueGetter', fix: 'Only read there. It runs often and must not change your data.' },
    { problem: 'An error without a way out', fix: 'Pass onRetry together with error, so people get a button to try again.' },
  ], related: ['/examples/localization', '/examples/plugins', '/examples/remote'] },
  state: { mistakes: [
    { problem: 'Restoring has no effect on a controlled prop', fix: 'The grid then calls your callback. Store the value it gives you.' },
    { problem: 'Building a saved state by hand', fix: 'Save what getState returns. It has a version, and older versions are upgraded when you restore them.' },
  ], related: ['/examples/plugins', '/examples/columns', '/examples/filtering'] },
};
