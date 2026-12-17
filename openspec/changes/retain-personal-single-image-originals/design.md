## Scope and data flow

Ordinary Compose Personal attachment → existing browser original and generated thumbnail → local Queue saves the same slide reference and its display preview → Queue revalidates the exact live reference, then reads original from its existing IndexedDB/OPFS record. The record, size and image MIME must agree. Preview is an independent download named as preview. A missing asset reports unavailable next to the same controls, rather than choosing a replacement.

Older preview-only posts cannot prove the original. The old display preview remains, but editing or merely finding a visually similar item in the Library does not establish identity.

## Boundaries

One canonical control group in Queue; existing shared plain buttons and status text, untouched tokens/Calendar/branding. No Team/provider/API/SQLite contract or original upload. Local JSON may contain a reference and its preview but does not contain full original bytes. Existing Personal post metadata sync/explicit replacement continues; the normal confirmed replacement warns that the affected local file references will not transfer, and a Cancel retains the files' availability.
