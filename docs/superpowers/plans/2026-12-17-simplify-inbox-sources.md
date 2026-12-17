# Simplify Inbox source hierarchy

**User and journey:** a creator opens Manual inbox and searches/reads or logs a message without passing any server setup. They can reveal alternate sources explicitly and select one without losing a manual filter or changing existing accounts.

**Constraints:** Preserve approved brand, token system and Calendar. No provider sends or real customer data. Store, routes, credential handling and capability states unchanged.

**Test first:** add one browser journey for the source hierarchy using fictional manual messages; baseline should fail because the sources are not grouped. Verify both themes and 320/390/843/1440px, keyboard focus, source acquisition boundaries, no new traffic, and manual records after reload. Re-run representative provider fixture tests with the additional disclosure only.

**Review focus:** first visit without sign-in, 320px wrap, keyboard disclosure, return from manual capture, closing a source while its request is unresolved.
