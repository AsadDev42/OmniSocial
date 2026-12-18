# Windows backend verification

**Original failure:** [Windows Node 24 job](https://github.com/AsadDev42/OmniSocial/actions/runs/50338034570/job/155282888358) timed out waiting for the first MCP reply and during the combined legacy SQLite, WhatsApp bridge and GDPR export check. Windows Carousel restart/restore was skipped because the test step failed.

**Repair:** the Windows runner now serializes the same functional test files. MCP uses the existing bounded process fixture and checks all 16 replies in order, including valid draft/outreach and rejection cases. SQLite migration, WhatsApp conversation/export checks, and invalid-key checks run as separate tests with independent time budgets. Legacy row retention is explicitly checked. Linux and the isolated latency budget are unchanged. No test assertion is removed and no API, worker or provider behavior is changed.

**Local evidence at [6172549](https://github.com/AsadDev42/OmniSocial/commit/6172549872e3d3fb8735fba322e88af4f3904279):** 826 functional + 8 trust checks passed, along with loopback package, restart and database restore. Five neighboring browser suites produced 22 passing cases across Comments sign-in, WhatsApp reply draft recovery and simulated takeover, exact Analytics periods, and publishing-record recovery. These did not exercise real provider sends or reads.

**CI:** [Backend checks](https://github.com/AsadDev42/OmniSocial/actions/runs/50341303175). Linux Node 22.13 and Node 24, the Docker volume rehearsal, and Companion passed. The [Windows job](https://github.com/AsadDev42/OmniSocial/actions/runs/50341303175/job/155294296759) passed all 826 functional and 8 trust checks, including all formerly timed-out cases, the workflow gate, and the Carousel restart/restore smoke. This closes the Windows parity item for the tested commit. It does not establish hosted acceptance.

**Still deferred:** live HTTPS rollout, provider deliveries (WhatsApp and social publishing), live analytics, hosted approvals and independent final QA. Keep using the [backend handoff](HOSTED-BACKEND-HANDOFF.md) and [full acceptance matrix](CHUNK-ACCEPTANCE-2026-12-18.md).
