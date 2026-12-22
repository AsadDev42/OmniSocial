## ADDED Requirements

### Requirement: Photos and videos are added while writing a post
Write a post SHALL accept photos and videos from the computer, by drop, by paste and from the library, and SHALL keep them with the post.
#### Scenario: A photo is chosen
- **WHEN** the user presses Add photo or video and picks a file
- **THEN** the file shows in the post and its preview, and is still there after a reload.
#### Scenario: A photo is used by another workspace
- **WHEN** unused files are cleaned up
- **THEN** files that any workspace still uses stay.
