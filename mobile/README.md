# OmniSocial mobile projects

Run `npm ci && npm run sync` here with Node 22+ to generate Android and iOS projects from the checked-in app, lockfile and existing icon. Use `npx cap open android` with Android Studio or `npx cap open ios` on macOS with Xcode. The generated folders are local build products. Keep custom changes in the generator. Staging preserves previous web bundles under ignored www-stage-* directories.

The app ID app.omnisocial.planner is provisional. Use an owned ID and signing profiles before distribution. Device storage is isolated from the browser. Check export and restore, platform login redirects, media permissions, downloads, offline restart, review and reply permissions on physical devices. Native push requires APNs/FCM enrollment and a sender. Browser reminders do not provide background push. No signed binary, device acceptance or store submission is implied.
