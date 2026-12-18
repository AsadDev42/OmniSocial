# Open a verified workspace account's native profile

Before this change, Accounts offered only Connection details for channels present on the workspace server but absent from the browser's account list. The owner had no direct path from that row to edit native bio or cover details.

Accounts now shows **Open profile** for an exact verified workspace-only Instagram, TikTok, X or Threads handle when a canonical URL can be built and checked. Bio and cover edits still happen on the social network. Existing local profile links and connection actions remain in place. Unsupported, ID-only, unverified and disabled rows keep their connection details without a guessed link.

## Verification and security

The Accounts browser regression checks same-handle Instagram/TikTok, exact href and new-tab isolation, owner/viewer visibility, and no guessed link for Facebook Page, numeric-only Instagram, pending Threads, disabled X or manual provider rows. Loading the directory causes no provider request or API write. The baseline failed on the missing Instagram link; the release runs the regression across 320, 390 and 1440px. No real profile was opened or changed.

The new action uses the existing exact current-workspace verification, fixed HTTPS hosts and existing handle validation. It accepts no external destination field. No role, stored credential, token, provider contract, dependency or design system changed. The existing shadcn/ui controls and Accounts filter behavior remain.
