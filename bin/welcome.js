#!/usr/bin/env node
// Shown by `npx @tablio/react`. There is no postinstall script on purpose: npm hides its output,
// and pnpm and Bun ask people to approve packages that have one.
import {readFileSync} from 'node:fs';

const {version, homepage, repository} = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, text) => color ? `\u001b[${code}m${text}\u001b[0m` : text;
const links = [
  ['Get started', `${homepage}#/getting-started`],
  ['Documentation', `${homepage}#/docs`],
  ['Themed tables', `${homepage}#/showcase`],
  ['Star or report', repository.url.replace(/^git\+|\.git$/g, '')],
];
console.log(`\n  ${paint('1;32', 'Thank you for choosing Tablio')} ${paint('2', `v${version}`)}\n`);
for (const [label, url] of links) console.log(`  ${label.padEnd(16)}${paint('36;4', url)}`);
console.log();
