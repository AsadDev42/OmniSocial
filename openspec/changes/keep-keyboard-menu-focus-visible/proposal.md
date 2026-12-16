# Visible focus in the workspace header

## Why
On short screens a keyboard user could focus an offscreen profile link. Search could also indicate Overview as selected on reopening while still displaying later results. Pressing Enter would run an unseen command.

## What Changes
Keep the popovers in bounds, return each new search or opened menu to its start, and restore the existing visible search focus style.
