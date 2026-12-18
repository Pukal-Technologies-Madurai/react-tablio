## Environment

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

## Results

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
