## Why

An outside QA report on v124 lists 369 findings. Each was checked against the code, the running app and the owner's decisions. Some are real faults: messages that claim success after a failed save, a sign-in token sent to another server, and server checks that a second request could get around.

## What Changes

- **Server safety**: single-use sign-in codes hold with two servers on one database, requests to addresses given by users check the address they connect to, provider tokens signed the wrong way are refused, and the mail login never travels unencrypted.
- **Honest answers**: a failed save says so and puts the old state back; two old team addresses no longer say "ok" without saving.
- **App and website faults**: tweets in the assistant, server address check, decimal comma, thread tool, calendar file, spreadsheet formulas, labels and US spelling.

## What Remains Unchanged

- The Today page, the Analytics design, Ads & Campaigns, the logo and the website films without buttons.
- Stored data and the database schema.
