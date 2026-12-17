## Why

The live channel report reads the active workspace, but the sync button omitted the workspace ID and the browser's hosted-origin preflight rejected both routes. The separate verified-owner analytics input is Personal and must stay Personal.

## What Changes

- Pin each load and sync to the selected workspace, session, reporting period and channel. Browser results from a prior scope must not repaint a new workspace.
- Allow preflight only for the workspace GETs in the panel and its exact channel POST. Keep older direct API calls compatible and server role checks intact.
- Rename Personal and workspace actions without changing the approved design, GitHub mutation access or analytics provider implementation.
