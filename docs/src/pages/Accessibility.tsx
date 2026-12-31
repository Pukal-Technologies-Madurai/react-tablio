import { Link } from 'react-router-dom';
import CodeBlock from '../components/CodeBlock';
import KeyboardTable from '../components/KeyboardTable';
import PropsTable from '../components/PropsTable';
import { packageName } from '../version';

const name = `<DataGrid ariaLabel="Invoices" {...props} />`;
const icon = `// A cell that shows only an icon or a color needs words too.
{ id: 'paid', header: 'Paid', render: ({ value }) => (
  <span role="img" aria-label={value ? 'Paid' : 'Not paid'}>{value ? '✓' : '✕'}</span>
) }`;
const tab = `<DataGrid tabNavigation="exit" {...props} />`;
const locale = `import { ar } from '${packageName}/locales';
import { statusBar } from '${packageName}/plugins';

const plugins = [statusBar({ labels: ar.statusBar })];

<FilterBuilder locale={ar} columns={columns} onChange={setFilter} />
<DataGrid locale={ar} plugins={plugins} {...props} />`;
const own = `import type { GridLocale } from '${packageName}';
import { es } from '${packageName}/locales';

// A language of your own. Anything you leave out stays English.
const dutch: GridLocale = {
  code: 'nl',
  grid: {
    noRows: 'Geen rijen',
    rowCount: { one: '{count} rij', other: '{count} rijen' }, // plural forms of Intl.PluralRules
    pageStatus: 'Pagina {page} van {pages}',
  },
};

// Or change single strings of a ready-made one.
<DataGrid locale={es} localeText={{ noRows: 'No hay facturas' }} {...props} />`;

export default function Accessibility() {
  return <article>
    <div className="breadcrumb"><Link to="/docs">Documentation</Link><span>/</span><strong>Accessibility & languages</strong></div>
    <header className="page-heading"><div className="eyebrow">For everyone</div><h1>Accessibility & languages</h1>
      <p>Use the whole grid from the keyboard, hear what it does, and show it in your language, from left to right or right to left.</p></header>
    <section className="doc-section" id="keyboard"><h2>Keyboard</h2>
      <p>The header is one Tab stop and the rows are another. Inside, use the arrow keys. In a right-to-left grid, Left and Right follow what you see.</p><KeyboardTable />
      <p><Link to="/examples/keyboard">Try these keys on a live grid</Link>.</p></section>
    <section className="doc-section" id="tab"><h2>What Tab does</h2>
      <p>By default Tab goes through every cell, like a spreadsheet. On a page with a form around the grid, let Tab leave the grid instead. Arrow keys then move between cells.</p><CodeBlock code={tab} /></section>
    <section className="doc-section" id="screen-readers"><h2>Screen readers</h2><ul className="prose-list">
      <li>The grid uses the ARIA grid pattern, or treegrid for trees and groups. Rows and columns have their full count and position, including the ones that are not drawn yet.</li>
      <li>Sorting, moved rows and columns, opened details, row counts, the page and validation messages are announced.</li>
      <li>Focus stays on the same cell when rows scroll, and returns to the cell after editing or closing a menu.</li>
    </ul>
      <aside className="info-callout"><div><strong>Not yet tested with a real screen reader.</strong><p>Roles, names, keys and focus are checked by automated tests in three browser engines. Nobody has yet used the grid with NVDA, VoiceOver or TalkBack, or on a physical phone. If you do, please tell us what you find.</p></div></aside></section>
    <section className="doc-section" id="your-part"><h2>Your part</h2>
      <p>Name every grid, so people can tell two apart:</p><CodeBlock code={name} />
      <p>Custom cells are read as you write them:</p><CodeBlock code={icon} />
      <ul className="prose-list">
        <li><strong>Do not rely on color alone.</strong> In conditional formatting, show the value or a word as well.</li>
        <li><strong>Check your own colors.</strong> The ready-made sets have a text contrast of at least 7:1. The grid does not adjust colors you pass.</li>
        <li><strong>Motion</strong> is switched off for people who ask their system for less of it.</li>
      </ul></section>
    <section className="doc-section" id="languages"><h2>Languages</h2>
      <p>Arabic, German, Spanish, French, Hebrew, Hindi and Tamil are ready to use. Only the ones you import are added to your app.</p><CodeBlock code={locale} />
      <p><code>locale</code> sets the grid's own text, its number format and its direction. Column headers and cell values are yours: translate <code>header</code>, and format numbers and dates in <code>format</code>.</p>
      <CodeBlock code={own} />
      <p>These translations were not yet reviewed by native speakers. Corrections are welcome.</p>
      <p><Link to="/examples/localization">Switch languages on a live grid</Link>.</p></section>
    <section className="doc-section" id="rtl"><h2>Right to left</h2>
      <p>Arabic and Hebrew locales turn the grid around. Without a locale, the grid follows the direction of your page (<code>dir="rtl"</code>), or the <code>direction</code> prop.</p><ul className="prose-list">
        <li><code>pinned: 'left'</code> means the start edge, so such a column is on the right. The menu says “Pin right” for it.</li>
        <li>If you render on a server, pass <code>direction</code>. Otherwise the grid only knows it once it is on the page.</li>
        <li>Charts keep running from left to right.</li>
      </ul></section>
    <section className="doc-section" id="reference"><h2>Props</h2><PropsTable rows={[
      { name: 'ariaLabel', type: 'string', description: 'The name of the grid. Defaults to “Data grid” in the chosen language.' },
      { name: 'locale', type: 'GridLocale', description: '{ code, direction, grid, filters }. Also a prop of FilterBuilder.' },
      { name: 'localeText', type: 'Partial<GridLocaleText>', description: 'Changes single strings. Wins over locale.' },
      { name: 'direction', type: "'ltr' | 'rtl'", description: 'Defaults to the direction of the locale, or else of the page.' },
      { name: 'tabNavigation', type: "'cells' | 'exit'", description: 'Whether Tab moves through the cells or leaves the grid.' },
    ]} /></section>
    <div className="next-page"><span>See it in Arabic.</span><Link to="/examples/localization">Open the live example</Link></div>
  </article>;
}
