## Decision

Use the existing clipboard choices, a persistent textual status and native disabled semantics. Resolve optional YouTube metadata for the primary Personal video only; shared or unrelated destinations never inherit a title. Put title and description on separate labeled lines and preserve exact input.

For Mastodon, label the 500 limit as OmniSocial's planning/scheduling limit in Compose and in Ready errors. The format bundle retains the original post and identifies reply text separately. [Mastodon's own documentation](https://docs.joinmastodon.org/methods/instance/) distinguishes the server's configured maximum and URL counting from client fallback limits. This change does not query or guess the server's settings and leaves lower/higher server verification open.

Copy success closes the existing dialog; clipboard denial leaves the exact preview available for manual copying. Closing and reopening while a copy result is pending must not close or move focus in the new dialog.
