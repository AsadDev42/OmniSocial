## Design

Use the existing entry gate's primary control. Before the server responds, it is inactive and reads “Checking connections…”. A transient failure keeps the same route and offers one read-only retry. A fresh check is bound to the sign-in and selected workspace; it cannot unblock a changed workspace. A successful empty response still directs the operator to normal connection setup. The manual Inbox, WhatsApp access, Personal draft recovery, provider permissions, and rate limits are unchanged.

The loopback browser test uses a real synthetic login and fixture-only connection responses (429, 503, and success). It verifies no network provider access, writes, or navigation history changes. It does not imply a hosted backend or real OAuth connection works.
