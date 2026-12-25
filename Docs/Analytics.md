# Analytics

Umami Cloud was selected by the owner for the GitHub Pages portfolio. The public website ID is not a credential. The tracker lives in `Source/Components/Analytics.ts` and is inserted into the HTML head only after site startup, only on the approved HTTPS production hostname/path. No dependency, server, client API secret, recording or heatmap script is required.

## Events

- Page view: one per document load, not one per hash anchor. Up to three safe campaign parameters (source, medium, campaign) are preserved; other query parameters and fragments are dropped. Referrers contain only an origin, never an arbitrary path or query.
- `case_view`: each project heading visible at least 50% for 750 ms, once per page; property `case`.
- `scroll_depth`: 25, 50, 75 and 100 percent reached once per page; property `percent`. Passive scroll handler, bounded timeout, no continuous animation loop.
- `video_play` and `video_finish`: once per actual video element within a project, using case slug and video ordinal. No media URLs or text from the visitor.
- `contact_click`: active contact links only, with the stable channel ID. The disabled resume tile does not count until it has a real link.

- `font_prank`: `shown`, `changed`, `restored`, `dismissed` (including ignored notifications), once per action per document, with a single `action` property. No tracking of font choice or text.

The default SDK fields include hostname, screen dimensions, language and page title. No account IDs, form data, full URLs, error collection, session replay or cross-site identifiers are configured. Umami Cloud still processes network metadata as described in its [privacy FAQ](https://umami.is/privacy-faq). Review privacy disclosure and regional requirements before final public launch; cookie-free analytics alone is not a legal compliance guarantee.

## Exclude visits

Dev builds, localhost, debug URLs, unrelated paths, DNT/GPC and the local Umami opt-out are excluded. [Opt out on this browser](https://disketaa.github.io/Portfolio/?analytics=off) sets the official `umami.disabled` flag before loading the tracker. Use the same link on each personal device; the flag is per origin. To reverse intentionally, remove that flag in the browser storage and reload the normal site. Respect browser blockers; do not proxy around user preferences.

## Domain migration

Keep the same Umami website ID and update its hostname in Umami; update the approved production hostname and path constants in Analytics.ts, canonical/Open Graph/sitemap, opt-out URL and tests together. Never place an authentication/API key in the front end. Verify the new hostname with a genuine page view after DNS and HTTPS are ready.

## Verification

The 2026-12-26 Playwright Edge production route used the actual fetched Umami SDK (9,727 bytes) with all ingestion requests intercepted: valid pageview, case view, scroll milestones, contact event and synthetic video play/finish payloads. Unknown query data and hash were absent; debug, persisted opt-out and localhost did not load the SDK. No synthetic traffic was sent to the account. The videos are not populated yet; actual playback remains to be verified with case media.

References: [tracker configuration](https://docs.umami.is/docs/tracker-configuration), [tracker functions](https://docs.umami.is/docs/tracker-functions), [exclude own visits](https://docs.umami.is/docs/exclude-my-own-visits).
