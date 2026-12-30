import type { PreviewKind } from '../navigation';

/** A tiny table that acts out a feature. The movement is CSS and starts when its tile is hovered or focused. */
export default function MiniPreview({ kind }: { kind: PreviewKind }) {
  return <span className={`mini mini-${kind}`} aria-hidden="true">{[0, 1, 2, 3, 4].map(row => (
    <span className="mini-row" key={row}><i /><i /><i /></span>
  ))}</span>;
}
