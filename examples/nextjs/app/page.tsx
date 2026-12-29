import {aggregate} from '@tablio/react';
import {EmployeeGrid} from '@/components/employee-grid';
import {getEmployees} from '@/lib/employees';

/** A server component: it loads the rows and can use the pure functions of the package. */
export default async function Page() {
  const rows = await getEmployees();
  const payroll = aggregate(rows.map(row => row.salary)).sum;
  return <main>
    <h1 className="mb-2 text-2xl font-semibold">Employees</h1>
    <p className="mb-4">Payroll: ${payroll.toLocaleString('en-US')}</p>
    <EmployeeGrid rows={rows} />
  </main>;
}
