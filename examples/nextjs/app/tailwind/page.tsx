import {TailwindTable} from '@/components/tailwind-table';
import {getEmployees} from '@/lib/employees';

export default async function Page() {
  return <main><h1 className="mb-4 text-2xl font-semibold">Tailwind CSS</h1><TailwindTable rows={await getEmployees()} /></main>;
}
