'use client';
import React, {useCallback, useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {DataGrid} from './DataGrid.js';
const h = React.createElement;

/** Bounded remote row loading; datasource owns caching and request cancellation. */
export function RemoteDataGrid({datasource, totalRowCount, ...props}) {
  const snapshot = useSyncExternalStore(datasource.subscribe, datasource.getSnapshot, datasource.getSnapshot);
  const [loadError, setLoadError] = useState(null);
  const [windowRows, setWindowRows] = useState(null);
  const [estimate, setEstimate] = useState(null);
  const rangeRef = useRef(null), requestRef = useRef(null), sourceRef = useRef(datasource);
  sourceRef.current = datasource;
  const generation = snapshot.generation;
  const loadRange = useCallback(range => {
    if (datasource.getSnapshot().disposed) {setLoadError(new Error('Datasource is disposed')); return;}
    rangeRef.current = range;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoadError(null);
    const current = () => !controller.signal.aborted && sourceRef.current === datasource
      && datasource.getSnapshot().generation === generation;
    datasource.getRows(range.start, range.end, {signal: controller.signal})
      .then(rows => {
        if (!current()) return;
        // Keep the visible result even if a deliberately tiny LRU evicts its blocks.
        setWindowRows({source: datasource, generation, start: range.start, rows});
        if (datasource.getSnapshot().rowCount === undefined && totalRowCount === undefined) {
          setEstimate(previous => ({source: datasource, generation,
            count: Math.max(previous?.source === datasource && previous.generation === generation
              ? previous.count : datasource.blockSize, range.end + datasource.blockSize)}));
        }
      })
      .catch(error => {if (current() && error?.name !== 'AbortError') setLoadError(error);});
  }, [datasource, generation, totalRowCount]);
  useEffect(() => () => requestRef.current?.abort(), [datasource]);
  const rowCount = snapshot.rowCount ?? totalRowCount ??
    (estimate?.source === datasource && estimate.generation === generation ? estimate.count : datasource.blockSize);
  const rowAt = index => {
    if (windowRows?.source === datasource && windowRows.generation === generation
      && index >= windowRows.start && index < windowRows.start + windowRows.rows.length) {
      return windowRows.rows[index - windowRows.start];
    }
    return datasource.peekRow(index);
  };
  return h(DataGrid, {...props, manual: true,
    totalRowCount: snapshot.rowCount ?? totalRowCount,
    virtualRowCount: rowCount, getRowAt: rowAt, onViewportChange: loadRange,
    loading: snapshot.loading > 0, error: snapshot.disposed ? new Error('Datasource is disposed') : loadError ?? snapshot.error,
    onRetry: () => {if (rangeRef.current) loadRange(rangeRef.current);},
  });
}
