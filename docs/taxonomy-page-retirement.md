# Taxonomy page retirement

The 358 individual technology, topic, and category pages have been retired.
The technology, topic, and category indexes now open matching Explorer filters.
Organization-profile tags do the same. All organization records, verified
repository links, participation-year pages, and HTML pagination are retained.

`data/taxonomy-page-redirects.json` preserves the retired URLs and their matching
Explorer destinations. The edge middleware returns a permanent 301 redirect
before consulting cached assets. Unknown URLs in those retired route families
return a real 404. Keep this migration map when archive labels change so old
links continue working; it is not a list of pages to generate or index.

Destinations include every exact archive-label variant grouped by the former
page, including case variants and punctuation. Repeated query parameters select
multiple labels; encoded punctuation such as `C++` or the topic `AI,` is retained.
Explorer filter URLs use the homepage canonical and are omitted from the sitemap.

With the current 532 organization profiles, the build contains 564 HTML pages
and the sitemap contains 561 URLs. Privacy, saved organizations, and the 404
page remain outside the sitemap. Those counts will change as archive coverage
and reviewed identities change.

After this change reaches production, check a retired technology, topic, and
category URL and confirm its 301 destination shows the expected filtered results.
The existing sitemap address remains `/sitemap.xml`; no new sitemap submission
is required. Search Console can continue listing retired URLs while Google
recrawls them. A smaller sitemap does not guarantee higher rankings or immediate
changes to indexing counts.
