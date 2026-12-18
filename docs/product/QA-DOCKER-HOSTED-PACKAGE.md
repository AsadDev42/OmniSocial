# Docker hosted package: chunk 12

Previously the image copied the planner JavaScript and CSS but omitted `website/pricing.html`, an eager startup dependency when hosted UI is enabled. Required offline pages, manifests and raster icons were missing too. Compose sent `REGISTRATION_OPEN` even though the server reads `ALLOW_REGISTRATION`.

The runtime Docker stage now packages the hosted planner, website and required precache assets and copies backend runtime code explicitly rather than local dependencies or data. The build context excludes common secret environment and database files. The scheduler default is unchanged; the documented rehearsal explicitly keeps it off.

`node scripts/qa_docker_hosted_release.cjs` passed against the production server entry in a disposable directory using the Dockerfile's runtime COPY inputs: planner and website returned 200, every service-worker asset returned 200 with a body, scheduler was off, and registration returned the exact closed state. No real provider or recording was accessed. Docker is not installed in this test environment; a real image build, container volume durability, HTTPS staging and hosted provider receipts are not verified.

## Actual image check

Run `bash scripts/qa_docker_volume_release.sh` on a Docker-capable machine. The check builds the runtime image, uses a uniquely named scratch volume, starts a network-isolated container with the scheduler off, creates a synthetic owner and draft, then replaces the container with signup closed. It signs in again and checks the exact draft and workspace in the same volume. All HTTP stays inside the container; no provider or mail credentials are injected. The Linux Node 24 release job runs this check. A passing container rehearsal does not certify a public HTTPS deployment, live providers, or a restore/rollback on production infrastructure.
