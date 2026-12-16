# Analytics: exact report dates and an independent comparison

- The screenshots ask for arbitrary report and comparison dates. The app only has 7 days, 30 days and all time; its fixed preset comparison is the preceding equal-size window. Server exports already accept exact `from` and `to`.
- Flow: Analytics → Custom dates → enter inclusive report dates → optionally enter two earlier comparison dates → Apply → review the exact account's trend and same-source comparison → CSV or report preview. Cancel, Escape, partial pairs, inverted dates, future dates, overlap and empty evidence must leave the previous report intact or explain that there are no matching observations.
- No redesign of the rest of Analytics. Use the existing date chips, dialog, buttons and theme. Keep the same account, source, filter scope, snapshot figures and authenticated download contract.
- Guard historical reports against showing a newer observation as their latest. The normal account series and history drive all formats. Comparison is on-screen; downloadable files retain current-only rows.
- Verify at 320/390/1440px with disposable loopback authentication/backing data; compare real CSV and server reports, verify date and scope refusals, and exercise the preset regressions.
