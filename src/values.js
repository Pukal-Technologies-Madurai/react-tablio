/** Options may be plain values or {value, label}; the key is what an HTML select stores. */
export function optionList(options = []) {
  return options.map(option => {
    const value = option !== null && typeof option === 'object' ? option.value : option;
    return {value, key: String(value), label: String(option?.label ?? value)};
  });
}

export function parseEditorValue(column, draft, row) {
  if (column.parse) return column.parse(String(draft), row);
  if (column.editor === 'number') {
    const value = String(draft).trim() ? Number(draft) : null;
    if (value !== null && !Number.isFinite(value)) throw new Error('Enter a finite number');
    return value;
  }
  if (column.editor === 'checkbox') {
    if (typeof draft === 'boolean') return draft;
    if (String(draft).toLowerCase() === 'true') return true;
    if (String(draft).toLowerCase() === 'false') return false;
    throw new Error('Enter true or false');
  }
  if (column.editor === 'select') {
    // Pasted text may hold either the stored value or the visible label.
    const options = optionList(column.editorOptions), text = String(draft);
    const match = options.find(option => option.key === text) ?? options.find(option => option.label === text);
    if (!match) throw new Error('Choose an allowed option');
    return match.value;
  }
  return draft;
}
