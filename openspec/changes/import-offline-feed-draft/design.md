## Flow
Library → Ideas board → Import a feed file → Choose an article → review its title and HTTPS URL → confirm Use in Personal draft → land in Compose. The file and other articles are never stored. Existing Personal metadata and attachments stay intact, and no Queue entry or provider action is created. Cancel or a changed draft has no write. Conditional confirmation for existing Ideas is unchanged.

## Bounds
Read UTF-8 RSS 2.0 and Atom up to 512 KiB, inspect up to 50 direct entries, and require a title and an absolute HTTPS link without credentials. Reject DTDs, entity declarations, unsupported processing instructions and XInclude. Only plain text leaves the parsed XML; no markup or media is rendered or downloaded. RSS 1.0, OPML, live fetch and polling are outside this slice.
