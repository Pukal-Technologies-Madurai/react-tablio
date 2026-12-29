'use client';
import {useCallback, useRef, useState} from 'react';

/** State owned by the application when `controlled` is given, and by the hook otherwise. The setter keeps its identity. */
export function useControlled(controlled, initial, onChange) {
  const [internal, setInternal] = useState(initial), latest = useRef(null);
  latest.current = {controlled, onChange};
  const set = useCallback(next => {
    if (latest.current.controlled === undefined) setInternal(next);
    latest.current.onChange?.(next);
  }, []);
  return [controlled ?? internal, set];
}
