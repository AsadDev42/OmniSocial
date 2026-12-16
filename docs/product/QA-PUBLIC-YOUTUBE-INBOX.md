# Public YouTube comments in Inbox

**Flow:** Inbox → Public YouTube video comments → enter a video link or ID → Load YouTube comments. The signed-in Personal session must own its local browser scope. The server decides whether the read connector, user and public video are allowed. This does not import messages into the Manual inbox, send replies, read reply bodies, paginate, or connect the user to YouTube.

The browser sends a Bearer-authenticated GET to its confirmed OmniSocial server, with only the 11-character video ID as the query parameter. It never receives a YouTube API key, calls YouTube during the lookup, or stores the returned comments. The read-only panel checks exact response source, video ID, scope and canonical link. Comment and author content is rendered as plain text. Changing the input, route, account or workspace clears the previous result and rejects a late response.

Browser QA uses a synthetic server-side contract, not live YouTube traffic. It verifies successful comments and empty/error responses, exact dates, source, setup without a server, no automatic load, unchanged Manual inbox records, and navigation/session races.

Combined check: the 390px and 1440px production UI called a signed-in disposable Express/SQLite server and rendered the normalized result after both upstream steps. Google replies were injected fixtures; no network request was sent to YouTube. Re-run with `scripts/qa_public_youtube_comments_loopback.py`. This does not certify the hosted backend or provider.
