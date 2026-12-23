## Why
The question about the main owner of a team was five sentences long. The owner does not want such texts in any window or on any page.
## What Changes
- A question window shows one short question in bold and at most one short line below it.
- Hints, empty pages, notes, errors and the answers of the AI assistant have at most 24 words.
- A question that costs work when answered by mistake starts on Cancel again.
- A checker lists long texts, and a test fails when a new one is added.
## Impact
Wording in the scripts of the browser app, `index.html`, two texts of the server and the notes in `version.json`. `askDialog` in `app.js` and one style in `app.css`. No API, database or stored data changes. Today and Analytics keep their design.
