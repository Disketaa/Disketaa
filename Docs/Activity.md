# GitHub Activity

The owner selected the Editorial Statistics layout; the other four experiments are removed. Activity precedes Contact. Its centered muted dotted SectionDivider is shared with the other sections, with no numerical prefix. The two-line heading displays the annual public commit count and the approved profile link. The shared input is the static, typed JSON snapshot at `Source/Content/ActivitySnapshot.json`. No browser-side GitHub request or account credential is needed.

## Current snapshot and interaction

Checked 2026-12-24 (UTC), trailing period 2025-12-25 through 2026-12-24: 2,047 public commits, 2,023 publicly displayed profile contributions, 27 account-owned public repositories, and 365 real calendar days. There are 127 active days and the longest consecutive activity streak is 15 days, both derived from the same real daily counts. The active-days metric uses the muted green tone and the streak uses muted orange. The five displayed values share one bounded, one-shot count-up with brief blur, fixed text reserves, reduced-motion fallback, and final values when the section leaves view. No unsupported zeroes are invented.

The contribution grid uses five yellow-palette intensity levels, real month labels (three-letter names on desktop, two-digit numbers at widths up to 680 px), hover/focus date and count, and keyboard navigation via arrow keys, Home and End with one roving tab stop. On narrow screens the calendar remains horizontally usable. The decorative static Wave uses the approved shared Bayer raster (4 px grid, Pixel Radius 1, contrast 85, brightness -0.1, threshold 0.4, dither 2), stored as a 351,096-byte WebP. No runtime image-generation requests or token are needed.

## Metric scopes

- **Profile contributions:** the anonymous public GitHub contribution-calendar view, summed for the 365/366 calendar days in the trailing twelve-month interval (UTC). GitHub allows an account owner to publicly display anonymized counts of private activity; the script never accesses private repository details or authenticates this request. The visible label is "Контрибуции"; this metric is distinct from public commits.
- **Public commits:** official GitHub REST commit-search `total_count` for `author:Disketaa author-date:FROM..TO is:public`. This searches public default branches by author-date. Commits and profile contributions are different scopes: their counts need not be equal and one need not be a subset of the other.
- **Public repositories:** account-owned public repositories from the profile and paginated public owner-repository endpoint; the results must agree.
- **Repository ranking:** top five owned public default branches by REST commit listing filtered to author Disketaa and API since/until; a one-item page and verified final pagination link give the count. The repository timestamp is the last push, not the date of the last contribution. Empty repositories or no matching commits are zero; failed requests are not.
- **Latest activity:** latest nonzero public calendar day, not the timestamp of an event. `checkedAt` and period are available separately.

GraphQL's `ContributionsCollection` offers `contributionCalendar`, `totalCommitContributions`, and repository contribution counts. Auth is mandatory for GraphQL, and the collection does not provide a public-repository visibility filter. The local machine has no GitHub CLI/token. Rather than guessing or accessing potentially private account contributions, this snapshot uses anonymous publicly visible profile-calendar HTML and the official public REST endpoints for commit and repository data. The calendar page is a public GitHub UI rather than a versioned API; the parser checks every expected date and refuses to publish a partial snapshot if its markup changes. If a public-only credential and an audited API solution become available, reassess that source before replacing this adapter.

Official references:

- [GitHub GraphQL user/contribution fields](https://docs.github.com/en/graphql/reference/users)
- [GraphQL authentication](https://docs.github.com/en/graphql/guides/forming-calls-with-graphql)
- [Profile contribution visibility](https://docs.github.com/en/account-and-profile/reference/profile-contributions-reference)
- [Commit search and public qualifiers](https://docs.github.com/en/search-github/searching-on-github/searching-commits)
- [REST commit listing](https://docs.github.com/en/rest/commits/commits)
- [GitHub Actions workflow syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions)

## Refresh

Run `npm run activity:refresh` (or `node Tools/UpdateActivity.mjs`). The Node updater may use the environment-only `ACTIVITY_GITHUB_TOKEN`, `GH_TOKEN`, or `GITHUB_TOKEN` for public REST requests and rate limits; it does not print API payloads or tokens. The calendar never sends Authorization. Validation, dates, request timeout, and all repository counts must finish before the temporary snapshot is atomically renamed over the last good JSON. On failure it exits nonzero and preserves the previous file and timestamp. An initial unavailable fallback contains null values and empty arrays, not invented counts.

`Docs/ActivityWorkflow.yml` is an inactive preview of a daily Actions job, kept outside `.github/workflows`. It restores the latest cached successful snapshot (or the committed fallback if absent), refreshes it, saves successful updates and uploads a snapshot artifact. Failed refreshes upload the retained data and report failure; cached data can expire, so the checked-in snapshot remains the fallback. No workflow has been enabled and no repo branch or published website is modified. The selected visual direction is approved; the workflow is still a draft. If the owner later authorizes activation and deployment, integrate this refresh into the static build pipeline and preserve the last valid snapshot if refresh fails.
