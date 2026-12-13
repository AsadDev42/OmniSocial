---
version: alpha
name: OmniSocial Marketing
description: Editorial marketing pages for the OmniSocial browser workspace.
colors:
  primary: "#6836cd"
  light:
    paper: "#fbfaf8"
    horizon: "#eff2f8"
    surface: "#ffffff"
    ink: "#211b2b"
    muted: "#61576d"
    border: "#e5dfea"
  dark:
    paper: "#151219"
    horizon: "#1c2230"
    surface: "#201a28"
    ink: "#f5f0f8"
    muted: "#c4b8ce"
    border: "#3b3046"
    accent: "#c1a6ff"
typography:
  body:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.58
  small:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 400
  heading:
    fontFamily: system-ui
    fontSize: 38px
    fontWeight: 620
    lineHeight: 1.06
    letterSpacing: -0.055em
spacing:
  touchTarget: 44px
  maxContent: 1220px
rounded:
  panel: 20px
  action: 99px
motion:
  control:
    duration: 160ms
    timingFunction: ease-out
components:
  primary-action:
    backgroundColor: "{colors.light.ink}"
    textColor: "{colors.light.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.action}"
  product-stage-light:
    backgroundColor: "{colors.light.horizon}"
    textColor: "{colors.light.muted}"
    rounded: "{rounded.panel}"
  product-frame-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.ink}"
  product-stage-dark:
    backgroundColor: "{colors.dark.horizon}"
    textColor: "{colors.dark.muted}"
    rounded: "{rounded.panel}"
  product-frame-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.ink}"
  primary-action-dark:
    backgroundColor: "{colors.dark.ink}"
    textColor: "{colors.dark.paper}"
    rounded: "{rounded.action}"
  divider-light:
    backgroundColor: "{colors.light.border}"
  divider-dark:
    backgroundColor: "{colors.dark.border}"
  demo-tab-active:
    textColor: "{colors.primary}"
  demo-tab-active-dark:
    textColor: "{colors.dark.accent}"
---
## Overview
The public site shows the workflow before asking visitors to trust a product claim. Lead with the actual interactive queue, calendar, and outreach example. Mark examples as sample data. Put the editor next so a visitor can take a draft into the app.

## Colors
Use a cool silver opening surface, quiet neutral reading surfaces, and violet for the approved mark, links and selected controls. In dark mode the same roles use the dark palette. Colors alone do not identify states.

## Typography
Use the system sans with a fluid display headline. Below it, use section headings, one comfortable reading size, and a small utility size. Distinguish cards and links with weight and layout, not a new font.

## Layout
Keep the home headline centered above a wide workspace. Use a flat workflow index instead of a repeated card grid. Secondary pages go directly into their specific task. Collapse multi-column content naturally at narrow widths and allow text to wrap rather than clipping it.

## Components
Keep the approved wordmark in the header, one dominant action per content section, and native keyboard behavior for tabs, menus and FAQ disclosure. Give the controls useful focus outlines. Disable decorative transitions when reduced motion is requested.

## Do's and Don'ts
Do distinguish manual publishing from optional connected publishing. Do use plain product language and project-relative assets. Do not add popularity counts, invented customer logos, decorative status pills, or claims about hosted sync or real provider delivery.
