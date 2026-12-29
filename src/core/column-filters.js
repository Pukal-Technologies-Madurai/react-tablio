/** Small inputs compile into the same typed filter engine as programmatic filters. */
export function columnFiltersToExpression(filters, columns) {
  const conditions = [];
  for (const column of columns) {
    if (!Object.prototype.hasOwnProperty.call(filters, column.id)) continue;
    const value = filters[column.id];
    if (value === undefined || value === '') continue;
    const type = column.filterType ?? 'text';
    if (type === 'number') {
      const number = Number(value);
      if (Number.isFinite(number)) conditions.push({type, columnId: column.id, operator: 'equals', value: number});
    } else if (type === 'date') conditions.push({type, columnId: column.id, operator: 'equals', value: String(value)});
    else conditions.push({type: 'text', columnId: column.id, operator: type === 'select' ? 'equals' : 'contains', value: String(value)});
  }
  return {type: 'and', conditions};
}
