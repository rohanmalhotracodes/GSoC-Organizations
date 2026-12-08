# Search Console indexing follow-up

Checked December 8, 2026. Production baseline: `e570cd9` (organization identity
cleanup). This is a technical follow-up, not an explanation of Google's ranking
changes or a promise that every URL will be indexed.

## What the reports establish

The maintainer supplied these site-wide Page Indexing counts:

| Status                            | URLs | Interpretation                                                                   |
| --------------------------------- | ---: | -------------------------------------------------------------------------------- |
| Indexed                           |  207 | Google's reported indexed URLs, including any historical addresses.              |
| Discovered, currently not indexed |  449 | Known to Google, with crawling still pending.                                    |
| Crawled, currently not indexed    |  221 | Fetched by Google but excluded from its index.                                   |
| Alternate with proper canonical   |   49 | Another URL is the preferred version; check that it is the intended destination. |
| Page with redirect                |    4 | The destination is the URL that should be considered for indexing.               |
| Excluded by `noindex`             |    2 | URL Inspection confirms `/shortlist/` and `/privacy/`; both are intentional.     |

OpenSEO's connection exposes individual URL Inspection results, but not the
complete Page Indexing tables or their URL lists. The counts above come from the
maintainer's screenshot, not a site-wide API extraction.

Fresh inspections still report November crawls for the years directory, Python,
JavaScript, NumFOCUS and other sampled profiles. The homepage is indexed and was
last crawled at `2026-12-08T13:44:22Z`, before this day's production deployment.
The 2026 directory is still reported as unknown. These inspections have not yet
reported a crawl of the newly deployed versions.

The status descriptions do not establish a specific content-quality problem,
penalty, or cause of the earlier ranking decline.

## Technical checks and bounded improvements

- The current sitemap contains **919 canonical pages**, including **532 organization
  profiles**. Retired profile URLs are excluded.
- Parsing all 919 built pages found one HTML head title, one description, one H1,
  the correct preferred URL, and indexing allowed on each sitemap page. Titles
  and descriptions are distinct. There are no missing sitemap files, broken
  internal page links, orphaned sitemap pages, or links to retired profiles.
- The fresh OpenSEO live crawl was limited to **50 pages** by the account's crawl
  limit. All 50 returned `200` and were indexable. It found no access failures,
  broken internal links, or canonical conflicts in that sample. This is not a
  complete live crawl of the site.
- The crawler flagged 24 short profile titles in its sample. Profile titles now
  identify the content, for example `NumFOCUS | GSoC Projects & Participation`.
- Profiles previously had no links to program-year directories. The **Most recent**
  year now links to its matching directory in ordinary server-rendered HTML.
  This adds 532 profile-to-year links, including 184 to 2026. The 2026 page's
  internal referring-page count increases from 17 to 201 in the build.
- One ASCEND fetch took 6.6 seconds during the crawler sample. Three follow-up
  fetches returned `200` in 828, 251 and 255 ms from the local test environment.
  The single slow observation does not establish persistent server overload.

The profile title and navigation changes improve context and discovery. Their
effect on Google's indexing decisions is unproven. The homepage targeting,
source records, project history, existing redirects and deliberate exclusions
are preserved.

Validation: data checks, formatting, 127 unit tests, 50 desktop/mobile browser
tests and a 922-page production build passed. Browser tests verify that both
current and historical profiles link to the correct year without JavaScript.

Visual checks: desktop [before](./screenshots/indexing/profile-year-desktop-before.png)
and [after](./screenshots/indexing/profile-year-desktop-after.png); mobile
[before](./screenshots/indexing/profile-year-mobile-before.png) and
[after](./screenshots/indexing/profile-year-mobile-after.png).

## Maintainer actions in Search Console

### 1. Send the two affected URL lists

Open **Indexing > Pages**, choose **Discovered - currently not indexed**, then
**Export > CSV**. Repeat for **Crawled - currently not indexed**. Send both
exports, including the URL tables, to the person investigating. The export may
arrive as a ZIP containing Table, Chart and Metadata CSVs; keep the original files.

These lists are needed to classify the 670 URLs against the current sitemap and
redirect map. Some may be retired addresses. Prioritize current year directories,
language directories and organization profiles that should serve visitors.

### 2. Check the sitemap after the change is deployed

In **Sitemaps**, use the existing entry for:

`https://gsocorganizations.xyz/sitemap.xml`

Confirm **Success** and its **Last read** date. Resubmit it once if the last read
predates the deployment. Keep the existing valid submission. A successful sitemap
submission helps discovery but does not establish that its pages are indexed.

### 3. Request indexing for a small priority set

For each URL below, paste it into **URL Inspection**, choose **Test live URL**,
and use **Request indexing** if the live result permits indexing:

- <https://gsocorganizations.xyz/year/2026/>
- <https://gsocorganizations.xyz/technology/python/>
- <https://gsocorganizations.xyz/technology/javascript/>
- <https://gsocorganizations.xyz/org/numfocus/>
- <https://gsocorganizations.xyz/org/python-software-foundation/>
- <https://gsocorganizations.xyz/org/llvm-compiler-infrastructure/>

Make one request per URL. OpenSEO cannot submit these Google requests; IndexNow
also does not submit URLs to Google. Redirected addresses should lead to the
retained profile, rather than being submitted as independent pages.

Check **Manual actions** and **Security issues** too, and include any reported
problems with the exports. Their status cannot be inferred from URL Inspection.

### 4. Compare Google's next observations

Record the new last-crawl dates and index states for this priority set. Make a
first comparison after about a week; Google's documentation allows days to weeks
for crawling and does not guarantee indexing. Focus on retained canonical pages,
because historical known URLs can remain in the reports during migrations.

**Not started** is a fix-validation status, not a switch blocking crawling. Only
start validation after identifying and resolving an actual issue. Intentional
redirect, alternate and `noindex` exclusions can remain excluded.

## References

- [Google: Page Indexing report and exclusion reasons](https://support.google.com/webmasters/answer/7440203?hl=en)
- [Google: URL Inspection and its limitations](https://support.google.com/webmasters/answer/9012289?hl=en)
- [Google: Requesting crawling and indexing](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)
- [OpenSEO live crawl: December 8, 50-page sample](https://app.openseo.so/p/f50a691e-3eb8-4b57-9c90-f7aa904fe1b5/audit?auditId=589f359e-eaaf-4580-8d53-24a4a6fc4981)
