## ADDED Requirements

### Requirement: The do-not-contact list follows the account
The do-not-contact list SHALL be kept in the browser and, when the browser's data belongs to the signed-in account, on the server as well.

#### Scenario: Another device
- **WHEN** a brand is stopped on one device and the same account opens Outreach on another
- **THEN** the brand is on the list there and shows no reminder or message text

#### Scenario: Server not available
- **WHEN** the server cannot be reached
- **THEN** the brand stays stopped in this browser, the list says that the server copy is not up to date, and the change is sent later

#### Scenario: Contact allowed again
- **WHEN** the person allows contact again
- **THEN** the brand leaves the list on the server and on the other devices of that account
