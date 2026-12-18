# Find saved Media links by name or URL

Before: the independent Media links list dropped its 201st saved URL before search; confirmed at 320 and 1440 px. On a narrow mobile viewport, a long URL also pushed row actions outside the usable width.

After: search filters all saved links and URLs already used in posts, takes exact matches first, and caps rendering at 200. It shows a count when more matches exist. Media link rows keep URL text and actions inside the phone width.

Regression uses the actual Save media link action, reload, search by title and URL, click Use in Composer, and exact Delete/Undo at 320, 390 and 1440 px. No credentials, external network requests or hosted claims.
