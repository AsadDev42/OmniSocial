# Features to client feedback
Before: “Share a draft for review” advertised client access without login, but the only relevant link opened an email-and-role guide for inviting a teammate instead.

After: “Read the client feedback guide” opens Help at the client review instructions and points to Queue. Team access and invitations remain separate. Share-link creation still needs a connected workspace server; existing role, expiry and revoke rules are unchanged.

Product and interaction QA: `CHROMIUM_PATH=/tmp/chromium python scripts/qa_feature_client_feedback.py` proved the baseline mismatch and covered 320px touch and 1440px keyboard through the exact client-review section, Queue entry, Back, and the separate Team guide. No new sign-in, invite, review link, email or provider request.
