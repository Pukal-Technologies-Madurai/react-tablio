import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import { toXlsx } from '@tablio/react/excel';
import ExcelPrintExample from '../examples/ExcelPrintExample';
import FilterBuilderExample from '../examples/FilterBuilderExample';
import BatchEditingExample from '../examples/BatchEditingExample';
import FormattingExample from '../examples/FormattingExample';
import FillReorderExample from '../examples/FillReorderExample';
import ThemeBuilder from '../pages/ThemeBuilder';

it('imports a workbook, or nothing when a row is invalid', async () => {
  const user = userEvent.setup(); render(<ExcelPrintExample />);
  const columns = [{ id: 'Invoice' }, { id: 'Customer' }, { id: 'Amount' }, { id: 'Due' }];
  const upload = async (Amount: unknown) => {
    const bytes = await toXlsx([{ Invoice: 'INV-9', Customer: 'New', Amount, Due: '2027-02-01' }], columns);
    const file = new File([bytes], 'a.xlsx');
    Object.defineProperty(file, 'arrayBuffer', { value: async () => bytes.buffer }); // jsdom has no File.arrayBuffer.
    await user.upload(screen.getByLabelText('Import .xlsx'), file);
  };
  await upload(-1);
  expect(await screen.findByText(/Row 2: Amount must be zero or more/)).toBeVisible();
  expect(screen.getByText('30 rows')).toBeVisible();
  await upload(5);
  expect(await screen.findByText('Imported 1 rows.')).toBeVisible();
  expect(screen.getByText('31 rows')).toBeVisible();
});

it('filters with the builder and shows every row once cleared', async () => {
  const user = userEvent.setup(); render(<FilterBuilderExample />);
  expect(screen.queryByText('24 rows')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Clear all' }));
  expect(screen.getByText('24 rows')).toBeVisible();
});

it('keeps drafts after a failed save and commits them on retry', async () => {
  const user = userEvent.setup(); render(<BatchEditingExample />);
  await user.dblClick(screen.getByRole('gridcell', { name: 'Olivia Rhye' }));
  const editor = screen.getByRole('textbox', { name: 'Edit Employee' });
  await user.clear(editor); await user.type(editor, 'Olivia R{Enter}');
  expect(screen.getByText('1 unsaved change')).toBeVisible();
  await user.click(screen.getByLabelText('Make saving fail'));
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(await screen.findByText(/could not be reached/)).toBeVisible();
  expect(document.querySelectorAll('.pg-cell-changed')).toHaveLength(1);
  await user.click(screen.getByLabelText('Make saving fail'));
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() => expect(screen.getByText('Everything is saved.')).toBeVisible());
  expect(screen.getByRole('gridcell', { name: 'Olivia R' })).toBeVisible();
});

it('formats cells from rules', () => {
  render(<FormattingExample />);
  expect(document.querySelectorAll('.sg-cell[style*="background-color"]').length).toBeGreaterThan(3);
});

it('moves and fills tasks from the keyboard', async () => {
  const user = userEvent.setup(); render(<FillReorderExample />);
  await user.click(screen.getByRole('gridcell', { name: 'Plan' }));
  await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
  const first = () => within(document.querySelector('[data-pg-row="0"]') as HTMLElement).getAllByRole('gridcell')[1].textContent;
  expect(first()).toBe('Design');
  await user.click(screen.getByRole('button', { name: 'Undo' }));
  expect(first()).toBe('Plan');
});

it('writes the chosen theme into the preview and the CSS', async () => {
  const user = userEvent.setup(); render(<MemoryRouter><ThemeBuilder /></MemoryRouter>);
  await user.selectOptions(screen.getByLabelText('Start from'), 'Enterprise');
  expect((document.querySelector('.sg-grid') as HTMLElement).style.getPropertyValue('--pg-header')).toBe('#1f3a5f');
  expect(screen.getByLabelText('tablio-theme.css source code')).toHaveTextContent('--pg-header: #1f3a5f');
});
