# Design

The SQLite connection must install `busy_timeout=5000` before any lock-taking startup pragma or migration. On failure, close that connection and propagate the original error. A worker-backed regression holds a disposable DELETE-journal database exclusively, releases the lock, and checks that normal WAL startup completes. This exercises actual contention rather than merely inspecting SQL source order.

The restart journal fixture owns both its initial and reopened handles. One cleanup hook closes whichever remains open before deleting the fixture directory. Keep the two-worker claim race intact. No delivery retry, idempotency or permission behavior changes; no schema migration or diagram update is required.
