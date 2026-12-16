# Workspace deletion preserves retained drafts on another device

Deleting a Team workspace intentionally moves its posts into the original authors' Personal queues. The retained posts are now treated as an update to those Personal queues. Another device with an older copy must review the newer server version before uploading.

## Local evidence

On main `c818ab2` (#82) the new ordinary workflow test returned HTTP 200 with just the previously Personal post when a stale device uploaded an edit after workspace deletion. It should have returned a conflict, keeping every retained post. The fix advances each affected user's revision once inside the same SQLite savepoint that moves the posts.

The regression uses real local Express routes and SQLite: register, sign in from a second client, create a workspace, accept an editor invitation, save Personal and Team drafts, cache both Personal queues, then delete the workspace. Both older uploads now return 409. A fresh download includes the retained IDs and authors, and an edit after the refresh saves without removing the retained posts. A third user's revision and an empty workspace remain unchanged.

In the isolated backend, **82/82** tests passed across the new workflow and existing assignment, Team, API, sync, workspace-deletion and queue/share regressions:

```sh
OMNI_QUIET_LOG=1 node --test backend/test/{workspace-delete-sync,assignment,cycle15,cycle18,cycle11,connect-team,api}.test.js
```

No UI, schema, hosting or provider changes. The new journey used synthetic users and no outbound requests. It does not certify a hosted multi-process deployment.
