# WhatsApp inbox inside the workspace

Start on the existing WhatsApp page, choose an authorized workspace, view its conversations, open an exact thread, and see the last reported status without leaving OmniSocial. The same screen keeps provider setup and the existing companion tools accessible. Begin with scoped reads so no interaction silently responds, changes bot state, or marks messages read.

Use a signed-in workspace session for the OmniSocial API, and a separate server-only key restricted to the exact companion inbox and bound workspace. On logout, workspace change or permission failure, clear previously displayed conversation data and discard late responses. Use plain text rendering, fixed request paths and no offline caching.

Before release, test a fresh sign-in, owner/admin/editor access, viewer/no membership denial, exact thread identity, no records, unavailable server, workspace switch while loading and narrow-screen navigation. Use a disposable service and synthetic messages; do not report provider delivery from this test. Assignment, explicit human takeover and team replies require a separate write contract with actor, audit, provider receipt and retry safety.
