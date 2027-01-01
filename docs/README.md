# React Tablio documentation

This React, TypeScript, and Vite site runs the package in the parent directory. It has a landing page, a topic menu at `/docs`, themed tables at `/showcase`, live examples, source tabs, a practical API reference, and a feature inventory generated from `../feature-coverage.json`. The inventory distinguishes implemented, partial, and planned work; it is not an AG Grid parity claim.

## Run locally

From this directory, run:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, normally `http://127.0.0.1:5173`. The local package is declared as `"@tablio/react": "file:.."`. Vite deduplicates React so the site and package share one runtime.

```sh
npm test
npm run build
npm run test:e2e
```

The browser suite can use Playwright Chromium by setting `PLAYWRIGHT_BROWSER=chromium` after installing it with `npx playwright install chromium`. `npm run build` also writes HTML for every page, the sitemap and `404.html` (`scripts/prerender.mjs`), so search engines can read the site and static hosts need no rewrite rules. Titles and descriptions come from `src/seo.ts`. Archived versions keep hash addresses.

## Deploy to Vercel

Import the GitHub repository in Vercel and set **Root Directory** to `docs`. `vercel.json` supplies the other settings. Keep "Include files outside the root directory in the Build Step" on, because the site builds against the package in the parent directory. Publish the package first, so the install command on the site works.

The examples currently cover the core grid, filtering, selection, editing, grouping, columns, remote loading, tree and pivot models, formulas, history, charts, and worker processing. The feature coverage page identifies implemented features that still have only API documentation, and features that remain partial or planned. Every live source tab imports the actual example file.

## Add a page

- **Topic or example:** add it to a category in `src/navigation.ts`. That one list feeds the topic menu, the side menu and the search. A test fails when an example has no category.
- **Themed table:** add a self-contained file to `src/showcase/` and an entry to `src/showcase/tables.ts`.
- **Colors:** use the variables at the top of `src/site.css`, which have a light and a dark value. `src/glass.css` changes some of them for the glass effect.
- **Pane:** wrap it in `Glass` from `src/glass/Glass.tsx`. `src/glass.css` holds the material. Do not animate the opacity of a pane or of anything around it, because glass in a faded group cannot see the page behind it.

## How the glass works

The reader sets the strength with the slider behind the drop in the header, from 1 to 100 (`src/appearance.ts`, `src/components/AppearanceMenu.tsx`). At 1, the default, the page has the classic look of `src/site.css` and runs no WebGL. Above 1, `<html>` has `data-look="glass"`, the rules in `src/glass.css` apply, and the shader gets the strength: up to about 50 the glass bends only at its edge and is frosted, and from there the curve grows over the whole pane and the frost goes away.

`src/glass/backgrounds/` has the pictures behind the page. To add one, write a file with a `scene` function (see `shared.glsl`), add its name to `src/appearance.ts` and a light and a dark 240 × 150 picture to `public/backgrounds/`. Check that text on it stays readable in both themes. `src/glass/scene.ts` draws the chosen one into a texture with WebGL, and then draws every pane, tile and button as a lens that reads the texture: bent and mirrored along the edge, enlarged and slightly blurred in the middle. So a pane has no color, border or blur in CSS, except for a little color below 11. `readable()` in the same file limits how bright or dark the glass gets, which keeps text readable without a white or black veil. It draws only while something moves. Without a graphics card, soft CSS folds take its place. `src/glass/lens.ts` bends the page itself with an SVG filter, for the headline handle and the theme toggle, in Chromium only. Its cost grows with the area, so keep it off large elements.
