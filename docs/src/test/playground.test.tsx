import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Playground, { generateCode } from '../pages/Playground';

const base = {
  sorting: true, filtering: false, quickFilter: false, pagination: false, editing: false,
  selection: false, rowNumbers: false, grouping: false, theme: 'light' as const, palette: '' as const, density: 'comfortable' as const, rowCount: 100,
};

describe('playground', () => {
  it('generates only the props that differ from the defaults', () => {
    const code = generateCode(base);
    expect(code).not.toMatch(/theme=|density=|pagination|useGridHistory|sortable: false/);
    expect(code).toContain('rows={rows}');
  });

  it('reflects every toggle in the generated code', () => {
    const code = generateCode({ ...base, sorting: false, filtering: true, quickFilter: true, pagination: true, editing: true,
      selection: true, rowNumbers: true, grouping: true, theme: 'dark', palette: 'emerald', density: 'compact' });
    for (const text of ['sortable: false', 'showColumnFilters', 'showQuickFilter', 'pagination pageSize={25}', 'enableRowSelection',
      'showRowNumbers', 'enableGrouping', 'theme="dark"', 'colors={palettes.emerald}', "import { palettes }", 'density="compact"', 'useGridHistory', 'onCellEdit={history.onCellEdit}', 'rows={history.rows}'])
      expect(code).toContain(text);
  });

  it('updates the live grid and the code together', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><Playground /></MemoryRouter>);
    expect(screen.getByRole('grid', { name: 'Playground grid' })).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Theme' }), 'dark');
    expect(document.querySelector('.sg-grid')).toHaveClass('pg-theme-dark');
    expect(screen.getByLabelText('Employees.tsx source code')).toHaveTextContent('theme="dark"');
    await user.click(screen.getByRole('checkbox', { name: 'Pagination' }));
    expect(screen.getByRole('combobox', { name: 'Rows per page' })).toBeInTheDocument();
  });
});
