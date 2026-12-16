## ADDED Requirements

### Requirement: An ordered library image selection can become a Personal carousel

The Media Library SHALL let the operator choose two to ten stored local images, see the selection order and open the exact originals in the existing Personal draft. It SHALL NOT claim preview thumbnails are originals or schedule a post from Library.

#### Scenario: Queue the selected originals
- **WHEN** an operator uploads local files, selects original images in order and takes the selection to Compose
- **THEN** Compose previews the selected slides in that order for the exact chosen destination, while retaining existing draft fields
- **AND** when the operator saves and reloads a dated local draft, Queue presents the ordered original downloads and Calendar's feed projection uses the first slide

#### Scenario: Do not attach an invalid selection
- **WHEN** a selected file or draft changed, an original is unavailable, Personal is not the active new draft, or the operator cancels replacement
- **THEN** the previous draft and its attachments remain intact and no provider request occurs
