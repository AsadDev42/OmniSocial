## Decisions
- **The question mark splits the text.** `askDialog` puts what follows the first question mark on a line of its own, so the callers did not need a new format. The whole text still names the window for screen readers, and it is set as plain text.
- **What matters stays.** Data that is lost, steps that cannot be undone and who sees something are still named. Explanations of how it works inside are gone.
- **One exception.** "Get your data from the server?" names what stays and what is removed, because guessing there costs data. Each line shows only when it applies.
- **The checker uses the JavaScript parser of Node.** No new package. It joins texts that are built from parts and counts a value as one word.
## Not included
- Messages to clients, instructions for AI models, word lists, exported files, the LinkedIn consent text and published pages. They are read somewhere else or their wording is fixed.
- The public website and the help pages.
