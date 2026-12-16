# Scheduler rechecks the approved post before dispatch

Before handing a prepared post to the provider for publication, the worker checks the exact saved Ready post, its timing, and its still-eligible destination. Changing the caption, returning it to Draft or moving the time before handoff releases the unsubmitted claim. It does not count as a failed send and cannot publish the old version. An already handed-off request is different: it cannot be recalled, and its receipt cannot mark a newer edit Posted.

## Independent local evidence

- On the preceding scheduler code, three ordinary owner edits made during simulated provider draft preparation still reached the mock final publish method. All three now stop before final dispatch. The still-Ready edited caption can publish on a later tick; a rescheduled post waits until the new time; a Draft remains unsent.
- A synthetic pre-send service failure remained Ready and could be retried. A pending result after handoff instead retained the Ready post with an unconfirmed delivery hold. Manual retry and the next worker tick did not send again. Confirmed receipts marked only the current submitted version Posted.
- The older post-handoff fixture now edits only after observing the persisted handoff marker, so it checks the intended irreversible boundary rather than expecting a stale preparation to go out.

All **64/64** local tests passed:

```sh
OMNI_QUIET_LOG=1 node --test backend/test/{prepared-publish-version,scheduler-mode,repeat-expiry,channel-publishing,bulkpublish-contract,api,cycle10,carousel-delivery-gate}.test.js
```

The four independent cases used real local REST and SQLite with process-local mock provider replies. No real credentials, provider requests or publication. Hosted delivery, third-party receipt semantics and other providers were not verified.
