## Context
The app is plain HTML, CSS and JavaScript with a strict content policy. Menus were built in two ways: `.more-menu` and `<details>`.
## Decisions
- One helper, `menuOnTop()`, puts both kinds in the top layer of the browser with `popover="manual"`. No library is needed and nothing can cover them.
- One style, `.phone-sheet`, gives place, width and touch height up to 760 px. Desktop menus stay beside their button.
- A tap outside an open sheet is used up by closing it.
## Risks
A browser without the popover feature keeps the earlier menu.
