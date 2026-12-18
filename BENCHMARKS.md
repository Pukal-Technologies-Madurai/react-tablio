# Tablio performance benchmarks

These results come from a real browser, with the hardware, browser version, datasets and source published, so anyone can reproduce them. They are medians of 5 runs on one machine. Numbers on your hardware will be different.

**No comparisons with other grids are published yet.** A fair comparison needs equivalent configurations (same features on, same data, same row height, production builds), and that work is not done. Until it is, Tablio makes no "fastest" claims.

## How to run

```bash
npm install
npx playwright install chromium
npm run benchmark:browser             # full suite, about 10 minutes
npm run benchmark:browser -- --quick  # the CI subset
npm run benchmark                     # data engine only, Node, 1M rows
npm run size                          # bundle size per entry point
```

Results are written to [benchmarks/results/](benchmarks/results/) as JSON and Markdown. The docs site's Performance page reads the same JSON.

## Method

- **Page**: [benchmarks/fixture.jsx](benchmarks/fixture.jsx), bundled by esbuild with minification and React in production mode. The grid is 1200×600 px in a 1280×800 viewport, with 36 px rows.
- **Data**: generated deterministically (`value = id × 7919 mod 100000`), so every run and every machine uses the same rows. The data is created before timing starts.
- **Timing**: each measurement starts before the React update and ends after two animation frames, so it covers the React commit, layout and the following paint. This means a result can never be under one frame (~16.7 ms at 60 Hz).
- **Scrolling**: the viewport scrolls 180 px per frame for 240 frames, then jumps in large steps. FPS is the mean frame rate; the p95 frame time is also recorded.
- **Live updates**: row updates are applied in 10 batches per second for 3 seconds while frame times are recorded.
- **Memory**: JS heap used after garbage collection, read through the Chrome DevTools Protocol, before and after mounting. It includes the dataset.
- **Worker**: the same 1M-row sort on the main thread and in `@tablio/react/worker`. The worker takes longer in total (rows are copied both ways) but keeps the page responsive; the longest frame during each run is recorded.

## Budgets

[benchmarks/budgets.json](benchmarks/budgets.json) holds the targets from the roadmap. The [Performance workflow](.github/workflows/benchmark.yml) runs the quick suite on every pull request and fails when a budget is missed. [Bundle size](.github/workflows/bundle-size.yml) fails when an entry point grows past [scripts/bundle-budgets.json](scripts/bundle-budgets.json).

## Latest results

### Environment

- **package**: @tablio/react@0.4.0
- **date**: 2026-12-18T11:54:33.446Z
- **mode**: full
- **runsPerScenario**: 5
- **browser**: Chromium 160.0.8195.19 (headless, Playwright)
- **node**: v24.24.0
- **os**: Windows_NT 10.0.26300 x64
- **cpu**: AMD Ryzen 7 7435HS × 16
- **memoryGB**: 15.8
- **viewport**: 1280×800, grid 1200×600
- **build**: esbuild, minified, React production

### Results

| Benchmark | Dataset | Result (median) |
|---|---|---|
| Initial render | 1,000 rows | 41.6 ms |
| Initial render | 10,000 rows | 35.3 ms |
| Initial render | 100,000 rows | 42.3 ms |
| Sort | 10,000 rows | 27.5 ms |
| Sort | 100,000 rows | 44.4 ms |
| Sort | 1,000,000 rows | 411.15 ms |
| Filter (quick search) | 10,000 rows | 27.2 ms |
| Filter (quick search) | 100,000 rows | 52.15 ms |
| Filter (quick search) | 1,000,000 rows | 554.45 ms |
| Vertical scroll | 100,000 rows | 60 FPS (p95 frame 16.7 ms) |
| Vertical scroll | 1,000,000 rows | 60 FPS (p95 frame 16.8 ms) |
| Cell edit commit | 100,000 rows | 32.9 ms (open 17 ms) |
| Live updates | 100 updates/s | 60 FPS (p95 commit 3.4 ms) |
| Live updates | 1,000 updates/s | 60 FPS (p95 commit 3.5 ms) |
| Live updates | 10,000 updates/s | 60 FPS (p95 commit 3.6 ms) |
| Columns: mount + horizontal scroll | 100 columns | 40.9 ms, 60 FPS |
| Columns: mount + horizontal scroll | 500 columns | 43.5 ms, 60 FPS |
| Columns: mount + horizontal scroll | 1000 columns | 44.4 ms, 60 FPS |
| Heap after mount | 100,000 rows | +10.7 MB (total 12.2 MB) |
| Sort: main thread vs worker | 100,000 rows | main 35.4 ms blocks 33.2 ms · worker 205.8 ms, longest frame 16.8 ms |
| Sort: main thread vs worker | 1,000,000 rows | main 587.6 ms blocks 583.4 ms · worker 2191.1 ms, longest frame 350.1 ms |

| Target | Measured | Status |
|---|---|---|
| Initial 10K-row render < 200 ms | 35.3 | Pass |
| Scrolling 100K rows near 60 FPS (>= 55) | 60 | Pass |
| Cell edit commit < 50 ms | 32.9 | Pass |

### Reading the results

- **Render, scroll and edit times barely change between 1K and 1M rows.** Only the visible rows are rendered, so these depend on the viewport, not the dataset.
- **Sort and search scale with the data.** They run on the main thread. 0.4.0 made sorting about 9× faster on 1M rows (3.7 s → 0.4 s in this browser) by reading each value once instead of in every comparison.
- **Worker trade-off.** The worker keeps the page responsive for 100K rows. At 1M rows, copying the rows to and from the worker still blocks the page for about 350 ms, against about 580 ms for sorting on the main thread. Use a worker for expensive filters on large data, not as a general speed-up.
- **Edit commit** (~33 ms) is two frames: the commit and the paint after it.

