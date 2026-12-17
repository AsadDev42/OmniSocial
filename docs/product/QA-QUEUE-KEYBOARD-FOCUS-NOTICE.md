# Keep the saved-draft path visible for keyboard users

At 320×750, the active Queue Edit control was in the accessibility tree and Enter opened the right draft, but the still-present Open in Queue receipt covered its focus indicator. The same receipt covered the newly focused Caption at a 720×460 short desktop viewport.

The keyboard handoff now scrolls only on overlap, without closing or changing the actionable receipt. A pointer-focused control, or a keyboard control that is already unobscured, does not invoke this scroll.

Four Chromium keyboard journeys verified fresh Account setup, saving and reopening the exact Personal Draft, and 48 actual accessibility-tree checkpoints. Tested 320×750, 320×960, 1440×920, and 720×460 CSS pixels at DPR 2 as a constrained-desktop reflow proxy. The pointer case separately focused a covered Queue Edit control without invoking the keyboard reveal. No network writes, providers, or publishing. This is not browser-native 200% zoom or a screen reader session. Run with `CHROMIUM_PATH=/path/to/chromium python scripts/qa_queue_keyboard_focus_notice.py`.
