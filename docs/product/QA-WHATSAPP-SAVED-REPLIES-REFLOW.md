# WhatsApp Saved Replies reflow

Baseline: main after #39 (`29c14bb`). On narrow screens, Saved Replies pushed the page past the viewport and moved the Delete actions partly off screen. A long, valid snippet template name could also stretch the desktop composer past its column. The saved reply and composer grids now constrain their columns, allow rows and long snippet labels to wrap, and keep Insert and Delete available.

Chromium passed at 320, 390, 768 and 1440 CSS px with a 72-character title, a 78-character template name and an unspaced reply segment. Verified no horizontal page overflow or clipped snippet text, visible Insert and Delete (44px minimum on coarse pointers), Insert focus in the editor, and Delete after reload. Adjacent local preview recovery remained green at 320, 390 and 1440 px. CSS only; storage, provider integration, branding and navigation did not change. No production deployment or real messaging was tested.
