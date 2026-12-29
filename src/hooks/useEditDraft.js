'use client';
import {useEffect, useReducer, useRef, useState} from 'react';
import {createEditSession} from '../core/edit-session.js';

/** An edit session for a component that is mounted once per edit, such as an inline editor. */
export function useEditDraft({value, raw, ...context}) {
  const [, render] = useReducer(count => count + 1, 0), latest = useRef(null);
  latest.current = context;
  const [session] = useState(() => createEditSession({value, raw, getContext: () => latest.current, onUpdate: render}));
  // The component is going away, so there is nothing left to render.
  useEffect(() => () => session.abort(true), [session]);
  return session;
}
