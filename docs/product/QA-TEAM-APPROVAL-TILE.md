# Two-person approval tile

**Before:** the owner action sat among workspace rename, leave and delete controls. Teammates could not see the selected workspace’s rule in Team. An old backend had no explanatory state.

**Now:** Team shows one **Two-person approval** tile. On compatible servers it says Off or Required based on the exact confirmed workspace. Only its confirmed owner can change the rule. Signed-out, loading, unavailable, and older-backend states do not display a fabricated setting. Queue remains the place to review or release individual posts.

**Local checks:** fresh Owner, Editor and Admin with a disposable SQLite backend. Check Off, cancel without writing, enable, visible read-only state, actual required approvals, Ready release, return to Review and that an older response hides the action. Repeat with 320 and 390 px touch and 1440 px keyboard. The standard (non-opt-in) review journey is a neighboring regression check.

**Boundary:** Pages only serves the frontend. The hosted approval rollout and provider acceptance were not performed. See the [chunk disposition](CHUNK-ACCEPTANCE-2026-12-18.md#current-disposition) and [backend handoff](HOSTED-BACKEND-HANDOFF.md).
