# ocean-graft Benchmarks and Methodology

Version: 0.2.1 | Updated: 2026-11-23

All ocean-graft performance figures below were recorded on real applications rather than empty repositories.

## Test environments

- **macOS APFS host:** Apple Silicon (M5 Max, 18 cores), macOS 27.0.1, Git 2.54.0, `demo/notes-app` (Hono + Vitest, 1,506 files in `node_modules`, 89 MB logical checkout).
- **Linux OverlayFS host:** Linux 6.18, 4 vCPUs, kernel OverlayFS backend.
- **Test suite:** 395 of 395 automated unit and integration tests passing on both macOS and Linux CI.

## Measured results

| Workload | Baseline | ocean-graft | Measured delta |
| --- | --- | --- | --- |
| Create 6 warm sessions on macOS (notes-app, 1,506 node_modules files) | 3,954 ms warm npm ci (16,042 ms cold) | 260 ms total, 43.3 ms each | 15.2x faster warm, 61.7x faster cold |
| Incremental physical APFS disk for 6 sessions | 632.0 MiB | 3.94 MiB incremental | 160.5x less physical disk |
| 100 parallel sessions on Linux 6.18 OverlayFS (4 vCPU) | ~12.8 GB logical | 167 MB total on disk | 0.2 to 0.5 ms mount per session |
| Pre-commit conflict radar across 20 sessions (190 pairs) | Manual rebase at pull request time | 440 ms cold, 42 ms cached | 95 to 119 ms after 1 session edit |
| Restore rm -rf src node_modules (1,506 deleted files) | Re-clone plus npm ci | 226 ms wall, 27 ms restore | In-place safe, 5 checkpoints = 3.4 MiB |
| 3 idle dev servers with active localhost preview URLs | 630 MiB RSS | 10.0 MiB across 3 TCP gateways | 98.4% less RAM, wakes in 339 to 430 ms |
| 8 parallel Vitest suites (queue --slots 2) | 2,102 MB peak RSS unthrottled | 556 MB peak RSS | 73.6% lower peak memory |

## Reproduce locally

```sh
cd demo/notes-app
ocean-graft init --setup "npm ci" --port-base 54000
time for s in s1 s2 s3 s4 s5 s6; do ocean-graft new "$s"; done
ocean-graft info
ocean-graft conflicts
```
