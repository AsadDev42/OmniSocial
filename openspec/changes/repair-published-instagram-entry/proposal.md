## Why
A repeat audit of published r217 found separate-server Instagram OAuth preflights failing and a reader discarding valid long IDs. Its Instagram recovery copy incorrectly named Facebook.

## What changes
Allow only the two Instagram OAuth start paths over the existing origin checks, preserve validated provider thread identity, and show native Instagram recovery text. No expansion of provider permissions, automatic workflows, design system or logo.
