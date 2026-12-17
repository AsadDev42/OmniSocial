# Measure backend latency without other tests sharing its runner

GitHub Actions intermittently timed out the p99 assertion while the Node runner shared CPU and disk between backend test files. For example, the Node 24 test at 0d62e05 recorded 1.64 ms p50, 7.08 ms p95 and a 163.98 ms p99. That run did not establish whether similar tails occur under application load.

Run the existing on-disk SQLite and Ed25519 trust suite in a separate sequential child process after the other backend tests. The runner still executes every test exactly once, propagates a nonzero status from either group, and retains the existing calls, integrity checks, timeouts and platform latency thresholds. This is an isolated test measurement, not a hosted throughput benchmark or a change to publishing.
