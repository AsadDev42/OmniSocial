## ADDED Requirements

### Requirement: Private single Team Studio video stays attached after preview expiry

OmniSocial SHALL persist one exact authorized Stable Studio video reference with a matching Team Reel draft, without storing or returning a temporary media link as draft data. Access to the attached original SHALL depend on the signed-in user's current active workspace permission.

#### Scenario: A member reopens a saved draft after the initial URL expires
- **GIVEN** an authorized Team editor has uploaded a supported video in Studio and used it in a draft for that same workspace
- **WHEN** the editor saves the draft, the initial 15-minute signed URL expires, and an authorized member reopens the record
- **THEN** the draft still has its original exact video reference and no saved signed URL
- **AND** the workspace member can retrieve the unchanged approved original through an authenticated path, subject to visible preview-size limits

#### Scenario: The viewer is no longer allowed to see the asset
- **GIVEN** a draft was previously accessible and the signed-in user's membership is then removed
- **WHEN** the former member revisits the draft or requests the original using the old durable reference
- **THEN** the application returns neither video bytes nor a newly signed link
- **AND** an unrelated workspace or signed-out viewer likewise receives neither

#### Scenario: A referenced video is missing
- **GIVEN** a Team draft was saved with its Studio reference and the original is later removed
- **WHEN** a member opens the draft
- **THEN** the text and durable draft remain intact
- **AND** the app describes the missing original with a reselect or detach action and does not present a playing preview

### Requirement: Team Studio video links are draft-only in the first slice

A draft carrying a private Studio video SHALL NOT change to Ready or Posted, leave its workspace, be replicated to a repeat, generate a public share link, or pass media to automated publishing. Detachment must be explicit and private attachment state SHALL never be included in an outbound publishing payload.

#### Scenario: An operator tries to mark a linked post Ready or copy it to another scope
- **GIVEN** a private Team Studio video is currently linked
- **WHEN** an operator submits a Ready/Posted transition, shared client link, repeat, or destination change outside the linked Team draft scope
- **THEN** the operation leaves the draft unchanged, explains how to detach first, and performs no outbound action

#### Scenario: An existing draft does not carry a private Team Studio video
- **GIVEN** a post has no private Studio reference
- **WHEN** its ordinary public link, Personal attachment, or existing private Carousel path is used
- **THEN** its existing behavior and permission checks are unchanged
