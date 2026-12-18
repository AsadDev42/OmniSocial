## ADDED Requirements
### Requirement: Homepage explains its first useful task before scrolling
The hero SHALL present a working local start action alongside actual product proof and a preview path. Content SHALL remain readable without motion or JavaScript.
#### Scenario: Visitor views site on a narrow device
- **WHEN** the homepage loads
- **THEN** the headline, actual Start action and product screenshots are available without requiring a motion or scroll trigger
### Requirement: Workflow chapters support native scrolling and accessible anchors
The site SHALL provide a native link for each workflow chapter, keep all chapter content in document flow, and honor reduced motion. Scroll feedback SHALL NOT block or hijack scrolling.
#### Scenario: Navigate between product chapters
- **WHEN** the visitor scrolls or selects a chapter link
- **THEN** the corresponding chapter and real proof can be read and normal scrolling can continue to the following section
