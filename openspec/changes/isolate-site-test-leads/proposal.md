## Why

The test lead panel writes to real Contacts and counts a success even if browser storage refuses the write. The exported form without a destination submits to the page itself.

## What changes

Test inputs stay separate from Contacts and are never sent. Record only a local test count on the page and active funnel variant; show source/campaign in the on-screen result. Preserve the form when a save fails or another tab changes the project. Visual exports without a configured destination are disabled; configured exports continue to send directly to the user's chosen endpoint.
