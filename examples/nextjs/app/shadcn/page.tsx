import {ShadcnTable} from '@/components/shadcn-table';
import {getEmployees} from '@/lib/employees';

export default async function Page() {
  return <main><h1 className="mb-4 text-2xl font-semibold">shadcn/ui</h1><ShadcnTable initialRows={await getEmployees()} /></main>;
}
