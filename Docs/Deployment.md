# GitHub Pages deployment

The repository is Disketaa/Portfolio. The site is built and prerendered to `dist/index.html` (exact lowercase name), with Vite's relative `base: './'` for the expected project URL https://disketaa.github.io/Portfolio/. The same production output also works at the origin root. The build manifest resolves SSR source asset references to hashed client assets; no source directory or server-side runtime is published.

The Pages workflow runs on pushes to main or on manual dispatch from main, checks the exact build with the existing `npm run check:push` gate, uploads only `dist`, and deploys in a separate protected `github-pages` environment job. It never enables Pages itself. No additional application dependency or client token is necessary. Quality CI continues independently. The checked-in GitHub Activity snapshot remains unchanged; automatic refresh is a separate approved task.

For initial publication or after changing Pages settings:

1. In Repository Settings → Pages, select GitHub Actions as the publishing source.
2. Push the approved commit to main, or in Actions → Pages run the workflow on main. If Quality fails, the deployment does not execute.
3. Verify the resulting deployment URL, images, fonts, anchors, responsiveness and browser console at the actual project path.

The owner approved automatic deployments from main for public device testing. Pull requests and other branches do not deploy. The independent Quality workflow continues to run. Do not enable a custom domain or change the Pages source without the owner's direction.

Reference: [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Search and link previews

The owner approved the Editorial artwork for the public project's link previews. The HTML head in `Index.html` provides the canonical URL, title and description, Open Graph properties, image alt text and the large-image Twitter card before JavaScript executes. Prerender copies `Source/Assets/SocialPreview.png` (1200 × 630, 54,117 bytes) to the stable case-sensitive URL [SocialPreview.png](https://disketaa.github.io/Portfolio/SocialPreview.png); it is not loaded by the application. `Docs/SocialPreview.gif` is the approved repository/README asset (1200 × 630, 96 frames, 20 fps, 4.8 s, infinite loop, 265,976 bytes), not part of the Pages artifact or a client import. Both are actual captured Hero artwork; prototype UI, alternative graphics and controls are removed.

The public test site has `noindex, follow` while case studies are unfinished. Keep crawlers able to fetch HTML and the social image (no blanket disallow). Prerender emits `robots.txt` and `sitemap.xml` from the PascalCase source files. A project site at `/Portfolio/` cannot control the origin-root `/robots.txt`; the HTML noindex directive is the relevant indexing control. On launch after the owner has approved the case content, remove the noindex directive, review canonical URLs and sitemap, then submit the sitemap in Search Console if configured. Search indexing and social platform cache refresh are not guaranteed by deployment.

Repository-link previews are separate from the Pages URL. To set the GitHub repository image, open [Portfolio Settings](https://github.com/Disketaa/Portfolio/settings), find Social preview → Edit → Upload an image, and choose `Source/Assets/SocialPreview.png`. The current 1200 × 630 PNG satisfies GitHub's documented minimum size and 1 MB limit; it is the approved artwork rather than a re-crop. The optional GIF can be embedded in README later, not used as the OG image.

Artwork handoff: the static Editorial composition is an actual 1200 × 630 DPR 1 reduced-motion capture using the native 4 px scanner/portrait/wordmark rasterizers, 28 px binary-alpha Tinylorder labels, no top separator and no lower copy. Floppy positions (percent x/y, size px, roll/yaw/pitch degrees) are:

- 41, -7, 304, 148, -14, -7
- 104, 38, 274, 50, -14, 10
- 52, 115, 292, -38, 12, 8

The GIF was captured at 50 ms intervals across three native 1.6 s wordmark-warp cycles, one 4.4 s portrait blink retimed into 4.8 s, and gentle periodic projected floppy motion. FFmpeg assembled the 96 PNG frames into one global palette without additional dithering. The approved assets are retained as frozen deliverables; a future redesign should reuse the actual Hero/projection rasterizers rather than scale an existing pixel pattern.

References: [Open Graph protocol](https://ogp.me/), [Google noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing), [GitHub repository social previews](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview).
