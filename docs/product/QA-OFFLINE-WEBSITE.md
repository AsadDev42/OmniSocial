# Offline marketing presentation

Tested the combined draft and current marketing pages in fresh Chromium browser contexts, using a loopback HTTP server. Start at the app, wait for an active service worker, and disconnect before visiting any marketing page. All ten marketing routes retained their redesign stylesheet and decoded real product visuals at 390px and 1440px. The homepage selected the compact Calendar image on mobile.

Local Compose was still reachable offline. The API remained network-only. With an optional screenshot deliberately unavailable on a separate loopback server, the main shell still installed and Compose opened without a network. These are offline browser checks, not hosted-provider or live PWA verification.
