# Public tools discovery and mobile reflow

The existing Free tools hub and all three utilities were absent from XML discovery. The new sitemap includes all four without replacing existing routes. The homepage illustration now states that it is a preview, and publishing depends on the channel and account connection.

The 620px weekly heatmap also forced the whole posting-time calculator beyond the phone viewport. The outer tool stack can now shrink, while the heatmap itself still scrolls and remains selectable. No layout tokens or brand assets changed, and no scheduler, Calendar or account functionality changed.

Regression: `scripts/qa_public_tools_discovery.py` walks the homepage menu to each utility at 320, 390 and 1440 px, checks canonical and reflow in both themes, selects a heatmap cell, and downloads a local calendar reminder. Sitemap checks reject missing tools, duplicate entries and noncanonical URLs. Sitemap inclusion does not establish Google indexing.
