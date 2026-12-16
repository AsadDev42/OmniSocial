## 1. Verify and implement
- [x] Reproduced duplicate Compose history and contradictory local copy on pristine main at 320, 390 and 1440.
- [x] Preserved the original history on cancel, cleared password and restored focus, and made signed-out local setup and Inbox copy match what happens.
- [x] Chromium at 320/390/1440: actual Back/Forward, setup reload and old-history fallback, rapid repeated return, local Inbox, no requests, no horizontal overflow.
- [x] Ran mobile navigation (four widths), Inbox navigation (ten width/theme combinations), and the current sign-in/connection recovery harness (three widths, actual disposable Express/SQLite with synthetic connections). Hosting and providers were not tested.
