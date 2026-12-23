# Put the server online

The website runs without a server. Posting by itself, sync between devices, client links and e-mails need one.

## Railway, free to start

Rules read on 2026-12-24: no card, $5 of use each month and one 0.5 GB disk that keeps its data. For the first 30 days the server stays awake. After that you choose the Free plan, and it sleeps after 5 to 10 quiet minutes. **A sleeping server does not send posts at their time**, so use a paid plan once posting by itself matters.

1. On <https://railway.com/new> sign in with GitHub and choose this repository.
2. Add a volume to the service with the mount path `/data`.
3. Under **Variables** set `ALLOW_REGISTRATION=first`, `OMNI_HOSTED_UI=1`, `TRUST_PROXY=1`, `JWT_SECRET` and `TOKEN_ENCRYPTION_KEY`. Make each secret with the command in [.env.example](../backend/.env.example) and keep a private copy.
4. Under **Settings, Networking** generate a domain, then deploy again so the server learns its address.
5. Open `https://<your address>/OmniSocial/` and create your account at once.

## Render, the prepared way

[render.yaml](../render.yaml) holds every setting. Prices read on 2026-12-24: about $7 a month for the server and $0.25 per GB a month for the disk, so about $8.25 with 5 GB. The free plan has no disk and loses all data on every restart, so do not use it.

1. Open <https://render.com/deploy?repo=https://github.com/AsadDev42/OmniSocial>, sign in and add a payment method.
2. Press **Apply**. The first build takes some minutes.
3. Open `https://<your address>.onrender.com/OmniSocial/` and create your account at once. Only the first account can sign up. After that, sign-up closes by itself.
4. In Render, open **Environment** and keep a private copy of `TOKEN_ENCRYPTION_KEY`. Without it, connected accounts cannot be read again.

To let a teammate create an account, set `ALLOW_REGISTRATION` to `1`, and back to `first` when they are in.

The server learns its own address from Render, so sign-in windows, media links and the GitHub website work without more settings. When you use your own domain, set `OMNI_PUBLIC_ORIGIN`, `OMNI_OAUTH_REDIRECT_BASE`, `MEDIA_PUBLIC_BASE_URL` and `CORS_ORIGINS` to it.

## Other hosts

Any host that runs a Dockerfile and mounts a disk at `/data` works. The container starts as root only to hand `/data` to a plain user, then drops root before the server starts. Run one instance only.

Set `JWT_SECRET`, `TOKEN_ENCRYPTION_KEY`, `ALLOW_REGISTRATION=first`, `OMNI_HOSTED_UI=1` and `TRUST_PROXY=1`. On Railway the address is found by itself. Elsewhere, also set the four address settings above.

## What still needs the owner

Each platform needs its own developer app and approval, see [AUTOPOST.md](AUTOPOST.md). E-mails need the `SMTP_` settings in [.env.example](../backend/.env.example).
