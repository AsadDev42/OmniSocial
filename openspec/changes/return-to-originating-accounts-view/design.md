## Design
Use the current route history only when the navigation was created from a known Accounts entry in the same local/connected scope. Return through the existing account view and focus restore. With no valid predecessor or after account/workspace changes, return safely to the current directory without exposing an earlier scope or leaving OmniSocial.
