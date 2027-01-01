import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/** Buttons for one choice. The selection is a drop of glass that flows from the old button to the new one. */
export default function Choices<T extends string>({ label, options, value, onChange, className = 'chips' }: {
  label: string; options: readonly (readonly [value: T, content: ReactNode])[]; value: T | undefined; onChange: (value: T) => void; className?: string;
}) {
  const group = useRef<HTMLDivElement>(null);
  const [drop, setDrop] = useState<CSSProperties>();
  useLayoutEffect(() => {
    const place = () => {
      const button = group.current?.querySelector<HTMLElement>('[aria-pressed=true]');
      setDrop(button?.offsetWidth ? { left: button.offsetLeft, top: button.offsetTop, width: button.offsetWidth, height: button.offsetHeight } : undefined);
    };
    place();
    if (typeof ResizeObserver === 'undefined') return;
    // Also runs when the web font arrives and the buttons get their final width.
    const observer = new ResizeObserver(place);
    for (const element of [group.current!, ...group.current!.querySelectorAll('button')]) observer.observe(element);
    return () => observer.disconnect();
  }, [value]);
  return <div className={`choices ${className} ${drop ? 'has-drop' : ''}`} role="group" aria-label={label} ref={group}>
    {drop && <span className="drop" style={drop} aria-hidden="true" />}
    {options.map(([id, content]) => <button key={id} aria-pressed={id === value} onClick={() => onChange(id)}>{content}</button>)}
  </div>;
}
