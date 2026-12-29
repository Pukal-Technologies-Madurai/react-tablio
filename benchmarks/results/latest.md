## Environment

- **package**: @tablio/react@0.6.0
- **date**: 2026-12-29T17:19:56.786Z
- **mode**: full
- **runsPerScenario**: 5
- **browser**: Chromium 160.0.8195.19 (headless, Playwright)
- **node**: v24.24.0
- **os**: Windows_NT 10.0.26300 x64
- **cpu**: AMD Ryzen 7 7435HS × 16
- **memoryGB**: 15.8
- **viewport**: 1280×800, grid 1200×600
- **build**: esbuild, minified, React production

## Results

| Benchmark | Dataset | Result (median) |
|---|---|---|
| Initial render | 1,000 rows | 79.9 ms |
| Initial render | 10,000 rows | 85.4 ms |
| Initial render | 100,000 rows | 98.1 ms |
| Sort | 10,000 rows | 41.5 ms |
| Sort | 100,000 rows | 98.7 ms |
| Sort | 1,000,000 rows | 871.15 ms |
| Filter (quick search) | 10,000 rows | 31.6 ms |
| Filter (quick search) | 100,000 rows | 123.15 ms |
| Filter (quick search) | 1,000,000 rows | 957.3 ms |
| Vertical scroll | 100,000 rows | 60 FPS (p95 frame 16.7 ms) |
| Vertical scroll | 1,000,000 rows | 60 FPS (p95 frame 16.7 ms) |
| Cell edit commit | 100,000 rows | 32.6 ms (open 17.2 ms) |
| Live updates | 100 updates/s | 60 FPS (p95 commit 5.1 ms) |
| Live updates | 1,000 updates/s | 60 FPS (p95 commit 5 ms) |
| Live updates | 10,000 updates/s | 60 FPS (p95 commit 5 ms) |
| Columns: mount + horizontal scroll | 100 columns | 86.1 ms, 60 FPS |
| Columns: mount + horizontal scroll | 500 columns | 93.2 ms, 60 FPS |
| Columns: mount + horizontal scroll | 1000 columns | 89.7 ms, 60 FPS |
| Heap after mount | 100,000 rows | +11.1 MB (total 12.6 MB) |
| Sort: main thread vs worker | 100,000 rows | main 53.9 ms blocks 50 ms · worker 260 ms, longest frame 33.4 ms |
| Sort: main thread vs worker | 1,000,000 rows | main 848.2 ms blocks 850 ms · worker 2991.9 ms, longest frame 550 ms |

| Target | Measured | Status |
|---|---|---|
| Initial 10K-row render < 200 ms | 85.4 | Pass |
| Scrolling 100K rows near 60 FPS (>= 55) | 60 | Pass |
| Cell edit commit < 50 ms | 32.6 | Pass |
