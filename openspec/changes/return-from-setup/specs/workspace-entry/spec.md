## ADDED Requirements

### Requirement: Canceling setup preserves browser navigation
Canceling a signed-out Settings setup entry SHALL restore the originating gate without duplicating it in browser history, clear the entered password, and focus the returned surface.

#### Scenario: The operator returns from Settings without signing in
- **WHEN** an operator opens Compose from Accounts, starts sign-in, and cancels
- **THEN** the operator returns to Compose, and the next browser Back returns to Accounts

### Requirement: Local inbox copy does not imply sending or required sign-in
The signed-out Manual inbox setup SHALL explain how to open a local log without signing in. After the local choice, the app SHALL confirm that replies are not sent from the log.

#### Scenario: The operator opens the local Manual inbox
- **WHEN** a signed-out operator chooses Open manual inbox
- **THEN** the log opens and the status feedback describes the local log, not posting or publishing
