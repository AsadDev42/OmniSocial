# Return to Comments after sign-in

**Before:** Instagram showed a workspace connection check while the user was signed out, and the YouTube settings link lost the Comments destination. Users could end up in generic Settings after signing in.

**Now:** one sign-in button serves the Comments page. It opens **Sign in for Comments**, focuses the existing sign-in form and returns to Comments upon successful authentication. Inbox and publishing setup remain separate. The Instagram and YouTube sections still show their own requirements, and a provider lookup only follows an explicit user action.

**Evidence:** the pre-fix browser test failed on the missing common sign-in button. An actual loopback login then passes at 320, 390 and 1440px. The browser verifies the resulting route, no Inbox display, and no Meta or YouTube API calls during entry/login. Existing fixture tests cover explicit source reads separately.

**Security:** the new intent is a fixed internal route used by the existing Settings/auth flow. No credential handling, permissions, external URLs, API methods, dependencies, logo or component system changed. The YouTube reader's existing Personal scope and the Instagram reader's exact workspace checks still apply. This is not live provider acceptance.
