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
- **Colors:** use the variables at the top of `src/site.css`, which have a light and a dark value.
