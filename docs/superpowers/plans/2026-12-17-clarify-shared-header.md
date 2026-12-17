# Clarify shared app header

At 843px, the app's first usable row starts below a 105px header, and the full Search workspace label does not fit. At 1025px actions overlap the search hit area. The footer links inside the small profile popover can also overflow their own container and become unreachable after pressing End.

Keep search centered and clearly editable. Give utilities a quieter appearance and separate hit areas, preserve 44px for touch, and allow the short Search label only if needed. Inside the open profile menu, retain the focused control through updates and scroll the selected control into the menu, not the background page. Keep the inner Notifications list's existing focus behaviour separate. Keep Calendar, layout tokens, identity assets and all provider/permission code unchanged.

Check widths from 320–1440, fine and touch tablet inputs, short windows with keyboard-only use, actual locale/Copilot/profile/notification entry points and the same focused link after a profile-content change.
