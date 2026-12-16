## Why
A denied browser storage write could clear a composed reply, update the timeline and claim a preview was saved when it would disappear on reload.

## What Changes
- Commit local plain-text and template previews before disposing of the draft or updating the thread.
- On denial, keep the editor and saved conversation intact and explain how to retry or copy the message.

## Impact
WhatsApp local sandbox only. No provider send, server API change, change to hosted delivery, or storage migration.
