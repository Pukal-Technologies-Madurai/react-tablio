/** Builds columns whose callbacks know the type of their value. At run time it returns ordinary column objects. */
export function columnHelper() {
  return {
    field: (field, options) => ({id: field, field, ...options}),
    computed: (id, valueGetter, options) => ({id, valueGetter, ...options}),
  };
}
