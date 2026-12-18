## ADDED Requirements

### Requirement: Discoverable workspace support
The app SHALL open the existing help and support dialog through an action in Workspace navigation, its mobile equivalent, and workspace search.

#### Scenario: Local planner asks for help
- **WHEN** a planner without a workspace server opens Help and support
- **THEN** the help guide is available, no report is sent or stored, and the app explains the server sign-in requirement

#### Scenario: Connected workspace user submits a private report
- **WHEN** an authenticated user submits a support report on a server that provides support records
- **THEN** the existing private record and exact reference are shown without implying that a notification was sent

#### Scenario: User finishes looking at help
- **WHEN** the user dismisses the dialog without discarding an unsaved report
- **THEN** the originating workspace view stays unchanged and the originating control regains focus
