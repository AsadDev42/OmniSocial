## 1. Implementation plan

- [x] 1.1 Trace latest main #71: Library Add/Move/Delete and handoff exist; no action edits a saved title, tag, or notes. Read the Superpowers writing plan and apply UI/UX Pro Max's modal focus and field-error patterns.
- [x] 1.2 Add an isolated browser fixture at scripts/qa_personal_idea_edit.py: new idea, edit, invalid/duplicate, Esc, other tab, storage refusal, search, reload and Personal backup round-trip. Confirm the missing UI on the prior version.
- [x] 1.3 In composer-media.js wire an accessible single editor to the existing cards and storage schema. Preserve unsubmitted Add fields and the other rows.
- [ ] 1.4 Run the fixture, syntax, strict OpenSpec, existing Ideas backup and handoff. Report the verified local paths separately from hosted/provider limits.

## Evidence

- Before: the 320px Chromium fixture captured two cards from main #71, then failed exactly at the missing Edit action.
- After: the dedicated Chromium flow passed at 320px, including keyboard open and close, validation, duplicate refusal, real other-tab edit conflict and preservation of an unrelated update, quota refusal and retry, rename under active search, reload, and actual Settings JSON export and restore. The test blocks outbound traffic; additional widths were not counted at this point.
- Syntax and strict OpenSpec passed. A separate synthetic Node fixture using the actual editor handlers and a stand-in DOM/storage also passed, including legacy tags, invalid saved data, and the backup shape.
- Existing Ideas backup passed at 320 and 390px. Its 1440px run hit the execution limit. Existing Ideas-to-Compose passed at 320px; at 390px the first image did not attach within the assertion timeout before reaching Library. The same 390px assertion failure was reproduced on unchanged #71.
- No hosted, Team, provider or publishing verification. MEDIA-01 overall is still partial.
