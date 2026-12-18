# Windows backend verification

**Original failure:** [Windows Node 24 job](https://github.com/AsadDev42/OmniSocial/actions/runs/50338034570/job/155282888358) timed out waiting for the first MCP reply and during the combined legacy SQLite, WhatsApp bridge and GDPR export check. Windows Carousel restart/restore was skipped because the test step failed.

**Repair:** the Windows runner now serializes the same functional test files. MCP uses the existing bounded process fixture and checks all 16 replies in order, including valid draft/outreach and rejection cases. SQLite migration, WhatsApp conversation/export checks, and invalid-key checks run as separate tests with independent time budgets. Legacy row retention is explicitly checked. Linux and the isolated latency budget are unchanged. No test assertion is removed and no API, worker or provider behavior is changed.

**Evidence:** four focused cases pass on local Linux. The Windows suite and restore rehearsal must pass on this change in GitHub Actions before the Windows item is closed. Windows approval does not establish hosted acceptance.

**Still deferred:** live HTTPS rollout, provider deliveries (WhatsApp and social publishing), live analytics, hosted approvals and independent final QA. Keep using the [backend handoff](HOSTED-BACKEND-HANDOFF.md) and [full acceptance matrix](CHUNK-ACCEPTANCE-2026-12-18.md).
