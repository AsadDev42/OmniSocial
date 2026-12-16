# Team first view

On #44, after opening Team from the local planner, Add local assignee started at y=1012 on 320×568 and y=943 on 390×844, below both first views. Sign in began at y=454 on both phones. The old local form did work after scrolling. The new order places the visible local action at y=330 and y=311 respectively, before workspace sign-in. The desktop action stays visible.

`scripts/qa_team_local_action_priority.py` exercises the actual navigation at 320/390 touch and 1440 keyboard, confirms a 44px phone action, uses the assignee in Personal Compose and reloads the draft. Explicit incoming invitations keep workspace setup first and focused, and mock owner/viewer sessions retain their existing controls. These local checks generate optional evidence screenshots with `TEAM_UX_SCREENSHOTS=1`. No real invitation, provider call, or customer data. Theme tokens and approved assets are unchanged.
