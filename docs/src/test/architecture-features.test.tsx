import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import CustomRenderingExample from '../examples/CustomRenderingExample';
import HeadlessExample from '../examples/HeadlessExample';
import PluginsExample from '../examples/PluginsExample';
import Integrations from '../pages/Integrations';

describe('0.6.0 examples', () => {
  beforeEach(() => localStorage.clear());

  it('builds a complete table from hooks', async () => {
    const user = userEvent.setup();
    render(<HeadlessExample />);
    const table = screen.getByRole('table', { name: 'Employees' });
    await user.click(within(table).getByRole('button', { name: 'Employee' }));
    expect(within(table).getByRole('columnheader', { name: 'Employee' })).toHaveAttribute('aria-sort', 'ascending');
    expect(within(table).getAllByRole('row')[1]).toHaveTextContent('Amara Okafor');
    await user.click(within(table).getByRole('button', { name: 'Amara Okafor' }));
    await user.clear(screen.getByRole('textbox', { name: 'Employee' }));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name');
    await user.type(screen.getByRole('textbox', { name: 'Employee' }), 'Aaron{Enter}');
    expect(within(table).getByRole('button', { name: 'Aaron' })).toBeVisible();
    await user.type(screen.getByRole('searchbox', { name: 'Search employees' }), 'design');
    await user.click(screen.getByRole('checkbox', { name: 'Select all employees' }));
    expect(screen.getByText(/employees, \d+ selected/).textContent).toMatch(/^(\d+) employees, \1 selected$/);
  });

  it('remembers sorting and deletes rows from the keyboard', async () => {
    const user = userEvent.setup();
    const view = render(<PluginsExample />);
    await user.click(screen.getByRole('button', { name: 'Employee' }));
    await user.click(screen.getAllByRole('gridcell')[1]);
    await user.keyboard('{Delete}');
    expect(screen.queryByText('Amara Okafor')).not.toBeInTheDocument();
    view.unmount();
    render(<PluginsExample />);
    expect(screen.getByRole('columnheader', { name: 'Employee' })).toHaveAttribute('aria-sort', 'ascending');
  });

  it('uses a registered editor and custom paging and empty content', async () => {
    const user = userEvent.setup();
    render(<CustomRenderingExample />);
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    await user.dblClick(screen.getAllByRole('gridcell')[2]);
    expect(screen.getByRole('slider', { name: 'Edit Target' })).toBeVisible();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    await user.type(screen.getByRole('searchbox'), 'zzzz');
    expect(screen.getByText('No one matches. Try another name.')).toBeVisible();
  });

  it('shows the code of the integration app', () => {
    render(<MemoryRouter><Integrations /></MemoryRouter>);
    expect(screen.getByLabelText('components/shadcn-table.tsx source code')).toHaveTextContent('useTablio');
  });
});
