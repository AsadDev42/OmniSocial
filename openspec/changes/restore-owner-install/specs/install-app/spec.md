## ADDED Requirements

### Requirement: Install the app from Settings
Settings SHALL show how to install OmniSocial in the browser that is open. A button SHALL appear only while the browser offers an installation.

#### Scenario: The browser offers it
- **WHEN** the browser has offered an installation
- **THEN** Install app is there, and pressing it opens the question of the browser once

#### Scenario: Not offered
- **WHEN** the browser does not offer it
- **THEN** the page tells where to find it in that browser

#### Scenario: Safari
- **WHEN** the page is open on an iPhone, an iPad or in Safari on a Mac
- **THEN** the steps say that the installed app starts empty and lead to Backup

#### Scenario: Installed
- **WHEN** the browser confirms the installation, or the app runs as an installed app
- **THEN** the page says so and shows no button
