# Let the team read a guest’s inline notes

A guest can post an anchored note in a private feedback-only review but its owner sees no response in Queue. Make the already-authorized Review history show the stored note, optional quote, and date on that exact link, with the existing response count. Do not create any new sharing entry, reveal a link token, add a permission role, or change a post’s status.

1. Reproduce a signed-out guest note that never appears to the Team owner.
2. Add bounded inline metadata and details to the existing authorized routes only. Keep the standard comments response shape and never load detail until Review history opens.
3. Verify the real guest-to-owner flow, the other link for the same post, another account, read/unread count and standard feedback. No third-party transport or real client.
