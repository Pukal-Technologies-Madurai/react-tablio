import ts from 'typescript';
import {blankSourceFile} from 'ts-blank-space';

/** Removes the types of a TypeScript file and keeps the rest as it was written, so the JavaScript version of an example has the same lines. */
export function toJavaScript(source) {
  source = source.replaceAll('\r\n', '\n');
  // Types become spaces of the same length, so both texts can be compared place by place.
  const blank = blankSourceFile(ts.createSourceFile('example.tsx', source, ts.ScriptTarget.ESNext, false, ts.ScriptKind.TSX));
  const lines = [];
  let start = 0;
  for (const line of source.split('\n')) {
    const now = blank.slice(start, start + line.length);
    start += line.length + 1;
    let kept = now.replace(/ +/g, (spaces, at) => {
      const before = line.slice(at, at + spaces.length);
      // These were spaces before. Otherwise a type stood here: keep one space if one followed it.
      if (!before.trim()) return spaces;
      return at ? before.endsWith(' ') ? ' ' : '' : before.slice(0, before.search(/\S/));
    }).trimEnd();
    if (!kept.replace(/;/g, '').trim() && line.trim()) continue;
    if (kept.startsWith('import')) kept = kept.replace(/,(\s*,)+/g, ',').replace(/\{\s*,\s*/, '{ ').replace(/\s*,\s*\}/, ' }');
    lines.push(kept);
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
