# Docker hosted package: chunk 12

Previously the image copied the planner JavaScript and CSS but omitted `website/pricing.html`, an eager startup dependency when hosted UI is enabled. Required offline pages, manifests and raster icons were missing too. Compose sent `REGISTRATION_OPEN` even though the server reads `ALLOW_REGISTRATION`.

The runtime Docker stage now packages the hosted planner, website and required precache assets and copies backend runtime code explicitly rather than local dependencies or data. The build context excludes common secret environment and database files. The scheduler default is unchanged; the documented rehearsal explicitly keeps it off.

`node scripts/qa_docker_hosted_release.cjs` passed against the production server entry in a disposable directory using the Dockerfile's runtime COPY inputs: planner and website returned 200, every service-worker asset returned 200 with a body, scheduler was off, and registration returned the exact closed state. No real provider or recording was accessed. Docker is not installed in this test environment; a real image build, container volume durability, HTTPS staging and hosted provider receipts are not verified.
