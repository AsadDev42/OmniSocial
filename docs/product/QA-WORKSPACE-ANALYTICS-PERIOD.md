# Accounts → Analytics: ranges and evidence

**Baseline:** r273 candidate `5743a38`, real Chromium with disposable local OmniSocial Express/SQLite and a fictional analytics adapter. No real account or externally delivered provider data was used.

## Product results

| Journey | Before | After |
| --- | --- | --- |
| Fresh browser → Accounts → add a local Instagram account → Analytics → record metrics | Correct: account is not connected, the first observation can be recorded manually, and Personal metrics survive reload. | Retested unchanged at 320, 390 and 1440px. 23 followers, manually entered 0 reach and unknown engagement stay distinct; the record reads “Manual record.” No API request. |
| Exact workspace account → Connection details → Analytics → sync its measurements | The selected fictional Facebook Page yielded the authorized 30-day observations. Selecting 7 days left the 30-day 777 followers / 0 reach on screen until the server responded. Reproduced at all three widths. | The selected period shows an explicit loading status and no earlier period's values or deltas. When the exact report returns, the 90-day view may show 777 followers and measured zero; the equivalent 7-day view remains empty. Existing workspace download follows the same range. |
| Rapid 30→7→90, delayed 7-day response, failed 7-day request, reload | Previous-range display was not tied to the chip. | A later return from the first 7-day request does not repaint 90 days. A failed 7-day request shows how to reload, with unavailable rather than carried-over metrics and no downloadable report. Reload recovers the current 7-day report without restoring 90-day totals. |

The work does not alter connection gating, roles, Personal records, source data, calculations, GitHub tracker behavior or any external integration.

```sh
CHROMIUM_PATH=/path/to/chromium python scripts/qa_analytics_exact_period.py
```
