## ADDED Requirements

### Requirement: Preserve destination-specific fields in manual bundles

Manual copy MUST output an explicit title only for its eligible selected primary Personal YouTube video and keep it separate from the caption. A saved titled Queue post MUST retain the same separation in the authorized batch copy. A title that is invalid for its selected YouTube destination MUST block that copy with instructions, not be silently omitted or applied to another destination.

#### Scenario: A creator copies multiple destinations

- **WHEN** a Personal YouTube Long video or Short contains a valid explicit title and YouTube is selected in the Compose copy dialog
- **THEN** that selection includes the exact title and its exact description within the existing caption length rules, and the title is not added to other destinations
- **AND** unchecking YouTube removes both fields from that destination without changing any saved content

#### Scenario: Clipboard is denied

- **WHEN** copying the reviewed text fails
- **THEN** the current dialog stays open with the text selected for manual copying

### Requirement: Distinguish Mastodon planning from a server limit

Manual Mastodon copy MUST preserve the full selected caption and separate reply text without inferring a live server's limit. Existing Ready guards MUST stay unchanged.

#### Scenario: Caption is over the OmniSocial threshold

- **WHEN** a Mastodon caption is longer than the 500-character OmniSocial scheduling threshold
- **THEN** existing Ready validation continues to refuse it and identifies the threshold as OmniSocial's
- **AND** the caption can remain a draft and be copied in full with guidance to check the server before posting
