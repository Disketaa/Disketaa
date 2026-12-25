# GitHub Pages deployment

The repository is Disketaa/Portfolio. The site is built and prerendered to `dist/index.html` (exact lowercase name), with Vite's relative `base: './'` for the expected project URL https://disketaa.github.io/Portfolio/. The same production output also works at the origin root. The build manifest resolves SSR source asset references to hashed client assets; no source directory or server-side runtime is published.

The Pages workflow runs on pushes to main or on manual dispatch from main, checks the exact build with the existing `npm run check:push` gate, uploads only `dist`, and deploys in a separate protected `github-pages` environment job. It never enables Pages itself. No additional application dependency or client token is necessary. Quality CI continues independently. The checked-in GitHub Activity snapshot remains unchanged; automatic refresh is a separate approved task.

For initial publication or after changing Pages settings:

1. In Repository Settings → Pages, select GitHub Actions as the publishing source.
2. Push the approved commit to main, or in Actions → Pages run the workflow on main. If Quality fails, the deployment does not execute.
3. Verify the resulting deployment URL, images, fonts, anchors, responsiveness and browser console at the actual project path.

The owner approved automatic deployments from main for public device testing. Pull requests and other branches do not deploy. The independent Quality workflow continues to run. Do not enable a custom domain or change the Pages source without the owner's direction.

Reference: [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
