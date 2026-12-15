## Why

The cached marketing pages load offline, but their redesign stylesheet and new product screenshots are not cached. An available page should not lose the layout or product proof as soon as the connection drops.

## What changes

Cache the existing public stylesheet and screenshots as optional assets. An unavailable marketing asset must not block installation of the main app shell. Do not change content, design, provider calls or private caching.
