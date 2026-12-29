export type Employee = {id: number; name: string; department: string; status: 'Active' | 'On leave'; salary: number};

const names = ['Olivia Rhye', 'Phoenix Baker', 'Lana Steiner', 'Demi Wilkinson', 'Drew Cano', 'Natali Craig', 'Orlando Diggs', 'Andi Lane'];
const departments = ['Design', 'Engineering', 'People', 'Marketing'];

/** Stands in for a database query. */
export async function getEmployees(): Promise<Employee[]> {
  return Array.from({length: 40}, (_, index) => ({id: index + 1, name: `${names[index % names.length]} ${index + 1}`,
    department: departments[index % departments.length], status: index % 5 ? 'Active' : 'On leave', salary: 60000 + (index * 7300) % 50000}));
}
