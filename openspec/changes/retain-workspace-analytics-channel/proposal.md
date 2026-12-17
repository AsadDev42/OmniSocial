## Why

Redrawing Workspace Analytics rebuilt the connected-channel picker and substituted the first account. A person who selected a different account could refresh the wrong network after changing the reporting period or reloading saved metrics.

## What changes

- Keep the chosen connection tied to the current workspace and server session across Analytics redraws.
- Ask for an explicit choice when several connections are available or the last selected connection is no longer eligible. Do not silently choose a different connection.
- Keep the existing exact channel API, permissions and workspace-wide CSV semantics. Do not change Personal reports, provider behavior, styling or persistence.
