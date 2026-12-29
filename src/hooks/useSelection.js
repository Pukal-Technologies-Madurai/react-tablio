'use client';
import {useMemo} from 'react';
import {useControlled} from './useControlled.js';
const NONE = Object.freeze([]);

/** Selected row IDs. `candidateIds` are the rows that "select all" applies to. */
export function useSelection({selectedIds: controlled, onSelectionChange, initialSelectedIds, selectionMode = 'multiple', candidateIds = NONE} = {}) {
  const [selectedIds, setSelectedIds] = useControlled(controlled, () => new Set(initialSelectedIds ?? NONE), onSelectionChange);
  const selectedCandidates = useMemo(() => candidateIds.reduce((sum, id) => sum + Number(selectedIds.has(id)), 0), [candidateIds, selectedIds]);
  const allSelected = candidateIds.length > 0 && selectedCandidates === candidateIds.length;
  return {
    selectedIds, setSelectedIds, allSelected, someSelected: selectedCandidates > 0 && !allSelected, selectedCount: selectedIds.size,
    isSelected: id => selectedIds.has(id),
    toggleRow: id => {
      const next = selectionMode === 'single' ? new Set() : new Set(selectedIds);
      if (selectedIds.has(id)) next.delete(id); else next.add(id);
      setSelectedIds(next);
    },
    /** Selects every candidate, or clears them when all are selected already. Other rows keep their state. */
    toggleAll: () => {
      const next = new Set(selectedIds);
      for (const id of candidateIds) {if (allSelected) next.delete(id); else next.add(id);}
      setSelectedIds(next);
    },
    clearSelection: () => setSelectedIds(new Set()),
  };
}
