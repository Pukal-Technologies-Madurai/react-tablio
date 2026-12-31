import {
  Accessibility, BarChart3, Blocks, BookOpen, Bookmark, Boxes, CalendarClock, CheckCheck, CloudDownload, Code2, Columns3, Cpu, FileSpreadsheet, Filter, FolderTree, Gauge, Grid3x3, GripVertical, Group,
  History, Infinity as InfinityIcon, Keyboard, Languages, LayoutPanelTop, Layers3, ListChecks, ListFilter, ListTree, type LucideIcon, Moon, Network, Paintbrush, Palette, PanelBottomOpen, PencilLine, Plug, Puzzle, Radio, ReceiptText, Rows3,
  Save, SlidersHorizontal, SquareMousePointer, Table2, Terminal, Undo2, Wand2, Zap,
} from 'lucide-react';
import { examples } from './examples/registry';
import { packageVersion } from './version';
import { exampleRelease } from './versions';

/** Which small animation a page's tile plays. */
export type PreviewKind = 'sort' | 'filter' | 'edit' | 'check' | 'group' | 'scroll' | 'columns' | 'pin' | 'heat' | 'bars' | 'code' | 'load' | 'theme' | 'undo' | 'export' | 'drag' | 'open' | 'blocks';
export type Page = { to: string; title: string; text: string; icon: LucideIcon; preview: PreviewKind; isNew?: boolean };
export type Category = { id: string; title: string; text: string; pages: Page[] };

// Archiving a version reads the page addresses from this file (scripts/archive-version.mjs), so keep `{ to: '/…'` in one piece.
const example = (id: string, icon: LucideIcon, preview: PreviewKind, text: string): Page => ({
  to: `/examples/${id}`, title: examples.find(item => item.id === id)!.shortTitle, text, icon, preview, isNew: exampleRelease(id)?.version === packageVersion,
});

export const categories: Category[] = [
  { id: 'start', title: 'Start here', text: 'Install it, see it, try it.', pages: [
    { to: '/getting-started', title: 'Installation & usage', text: 'From npm install to a first grid.', icon: Terminal, preview: 'code' },
    { to: '/playground', title: 'Playground', text: 'Switch features on, copy the code.', icon: SlidersHorizontal, preview: 'blocks' },
    example('basic', Table2, 'sort', 'Rows, columns and sorting.'),
    example('controls', LayoutPanelTop, 'filter', 'Toolbar, search, paging, full screen.'),
    { to: '/integrations', title: 'Next.js, Tailwind & shadcn/ui', text: 'Use it in the stack you have.', icon: Blocks, preview: 'blocks' },
  ] },
  { id: 'look', title: 'Look & feel', text: 'Make it match your product.', pages: [
    { to: '/theming', title: 'Dark mode & colors guide', text: 'Every color, with ready-made sets.', icon: Moon, preview: 'theme' },
    example('colors', Palette, 'theme', 'Pick colors and watch the grid.'),
    { to: '/themes', title: 'Theme builder', text: 'Adjust it, then download the CSS.', icon: Wand2, preview: 'theme' },
    example('custom-cells', Paintbrush, 'bars', 'Badges, bars and sparklines.'),
    example('conditional-formatting', ListChecks, 'heat', 'Color cells by rule or by scale.'),
  ] },
  { id: 'organize', title: 'Find & organize', text: 'Help people reach the row they need.', pages: [
    example('filtering', Filter, 'filter', 'Quick search and typed filters.'),
    example('filter-builder', ListFilter, 'filter', 'Nested and/or rules, built visually.'),
    example('selection', SquareMousePointer, 'check', 'Tick rows, export only those.'),
    example('columns', Columns3, 'columns', 'Move, resize, pin and hide.'),
    example('layout', Rows3, 'pin', 'Header groups and fixed rows.'),
    example('grouping', Group, 'group', 'Group rows and total them.'),
    example('details', PanelBottomOpen, 'open', 'Open a row for more, or act on it.'),
  ] },
  { id: 'edit', title: 'Edit data', text: 'Change values safely, in place.', pages: [
    example('editing', PencilLine, 'edit', 'Double-click, type, validate.'),
    example('history', Undo2, 'undo', 'Take back any edit.'),
    example('batch-editing', Save, 'check', 'Collect drafts, save once.'),
    example('optimistic-editing', Zap, 'edit', 'Show it now, undo it if saving fails.'),
    example('async-validation', CheckCheck, 'load', 'Ask the server before saving.'),
    example('custom-editors', CalendarClock, 'edit', 'Date pickers and labelled lists.'),
    example('fill-reorder', GripVertical, 'drag', 'Drag to fill, drag to reorder.'),
  ] },
  { id: 'data', title: 'Large data', text: 'Stay quick when the data grows.', pages: [
    example('virtualization', Rows3, 'scroll', '100,000 rows, a few on screen.'),
    example('million-rows', InfinityIcon, 'scroll', 'Scroll and sort a million.'),
    example('worker', Cpu, 'sort', 'Sort without blocking the page.'),
    { to: '/performance', title: 'Performance', text: 'Benchmarks you can run yourself.', icon: Gauge, preview: 'bars' },
  ] },
  { id: 'remote', title: 'Data on a server', text: 'Load only what people look at.', pages: [
    example('remote', CloudDownload, 'load', 'Fetch blocks as people scroll.'),
    example('remote-tree', Network, 'open', 'Load a branch when it opens.'),
    example('remote-groups', Boxes, 'group', 'Groups and totals by the server.'),
    example('remote-pivot', Grid3x3, 'columns', 'Pivot in the database, show it here.'),
    example('remote-details', ReceiptText, 'open', 'Fetch the lines of one order.'),
    example('live-updates', Radio, 'bars', 'Rows that change by WebSocket.'),
  ] },
  { id: 'analyze', title: 'Analyze & share', text: 'Turn rows into answers.', pages: [
    example('models', FolderTree, 'group', 'Trees, pivots and calculated cells.'),
    example('charts', BarChart3, 'bars', 'Click a bar to filter the grid.'),
    example('excel-print', FileSpreadsheet, 'export', 'Excel files, print and PDF.'),
  ] },
  { id: 'everyone', title: 'For everyone', text: 'Keyboard, screen readers and languages.', pages: [
    { to: '/accessibility', title: 'Accessibility & languages', text: 'Keyboard, screen readers, translations and RTL.', icon: Accessibility, preview: 'check', isNew: true },
    example('keyboard', Keyboard, 'edit', 'Edit a whole table without a mouse.'),
    example('localization', Languages, 'columns', 'Eight languages, two right to left.'),
  ] },
  { id: 'extend', title: 'Extend', text: 'Build on the parts underneath.', pages: [
    example('headless', Code2, 'code', 'The engine, with your own markup.'),
    example('plugins', Plug, 'blocks', 'Package behavior, add it anywhere.'),
    example('custom-rendering', Puzzle, 'blocks', 'Headers, paging and editors of your own.'),
    example('extension', Layers3, 'open', 'Accessors, events and overlays.'),
    example('state', Bookmark, 'undo', 'Save a view and bring it back.'),
  ] },
  { id: 'reference', title: 'Reference', text: 'Look things up.', pages: [
    { to: '/api', title: 'API reference', text: 'Every prop, hook and helper.', icon: BookOpen, preview: 'code' },
    { to: '/features', title: 'Feature coverage', text: 'What works, and what does not yet.', icon: ListTree, preview: 'check' },
    { to: '/releases', title: 'Release notes', text: 'What changed in each version.', icon: History, preview: 'open' },
    { to: '/versions', title: 'All versions', text: 'Open the docs of another version.', icon: Layers3, preview: 'scroll' },
  ] },
];

export const sitePages = [
  { to: '/docs', title: 'Documentation' }, { to: '/showcase', title: 'Themed tables' },
];
export const categoryOf = (path: string) => categories.find(category => category.pages.some(page => path === page.to || (page.to === '/releases' && path.startsWith('/releases/'))));
