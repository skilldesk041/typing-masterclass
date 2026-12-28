# Z Typers public homepage

## Scope and behavior

The previous React homepage used an untimed sample, a playground status flag, a count capped at 100 winner documents and an inline enrollment/payment modal. The redesign uses the shared scoring functions and the existing Events enrollment workflow. Competition scoring, admin navigation and authentication providers remain unchanged. The previous local Landing.jsx was saved outside the repository as Landing.before.jsx.

The new page contains a scheduled notice, hero with labeled demo illustration, conditional metrics, local 15/30/60 second test, feature navigation, active public competition, install banner, events, four learning steps, demo chart, public winner preview, institute information, approved reviews, FAQ, adaptive actions and footer. Guests can request enrollment. The admin sign-up route is labeled for institutes. There is no new student account service. The institute contact link goes to the existing developer page. The repository has no dedicated privacy or terms routes, so these were not invented.

## Changes

- src/pages/Landing.jsx and src/styles/landing.css implement the page and shared HomeView preview. src/pages/QuickTest.jsx uses computeTypingMetrics. Local typing stays in memory. The hero image uses generated artwork based on the supplied reference. Its figures are illustrative.
- src/components/Navbar.jsx, src/App.jsx, src/pages/UpcomingEvents.jsx and src/context/PWAContext.jsx handle navigation, lazy routes, event selection by ID and first service worker activation. Install uses the existing prompt, falls back to /download and hides in installed mode. The static QR encodes https://ztypers.vercel.app/download.
- src/hooks/useHome.js and src/lib/homeContent.js provide shared public reads, validation, defaults and Firebase Analytics events. No click writes or new public submission endpoints. Existing enrollment and inquiry services retain their own protection.
- src/components/admin/LandingManager.jsx and src/pages/admin/AdminProfile.jsx add the Landing Page tab. No admin sidebar edits.
- index.html, src/components/Seo.jsx, public/sitemap.xml and vercel.json provide metadata, existing structured data, public routes and private route noindex headers. The existing robots file links the sitemap. The static canonical host is ztypers.vercel.app. Confirm it before release. CMS metadata is applied in the browser. Static social crawlers may read the built-in metadata.
- public/typing-*.webp, brand.webp, download-qr.svg, Inter and Outfit variable fonts and license notices are local assets.
- tests/landing.browser.mjs and tests/landing.rules.test.mjs add browser checks and emulator coverage.

## Publishing

Open /admin/profile?tab=landing with site editor access. The editor supports hero copy, a 2:1 image, reviews, announcements and section ordering and visibility. Advanced JSON covers feature tuples [icon, title, description, route], FAQ pairs, CTA pairs, social [name, HTTPS URL], footer [group, text, route], featured event IDs and section headings and descriptions. Use the keys in src/lib/homeContent.js. Use ISO timestamps with timezone offsets for announcements. Sections removed from the ordered list are hidden. Set visibility per key to guest or member, or leave blank for everyone. Preview is inert and uses guest defaults without live records. Save draft, publish, discard and restore the previous published version are available. Restoring fills the editor and requires publishing. Only publish public material. A scheduled notice marked published can be read before its display date.

Both firestore.rules and firestore.spark.rules add settings/home/versions/{published,draft,previous}. Deploy the applicable rules first. firebase.json selects Spark staff authorization. The standard rules require the superadmin token claim. No migration is required. Empty configuration uses bundled defaults. Each version contains json (under 300,000 characters) and updatedAt (server timestamp). Private versions also include by (editor UID). Transactions check for conflicting edits and save one previous version. Draft review and notice entries are filtered before publication. Rules check editor identity, envelope, timestamp and size. Nested JSON validation runs in the application. Image input accepts PNG, JPEG and WebP up to 5 MB and re-encodes it as WebP inside the size limit. Audit logging uses logAdminAction and depends on the existing institute context.

## Data and limits

The page subscribes to one published config document and at most ten active competition records, using the existing server clock and deadline utilities. Targeted rounds are excluded. Four aggregate counts share a three-minute in-memory cache. Unavailable counts stay hidden. Queries are bounded to five published winner records and sixty public published events before local filtering. This is a sample, not an all-time ranking or an exhaustive event list. Features and hero links lead to full views. Existing collection permissions are unchanged. The public renderer selects display fields, but existing broad Firestore read rules on source collections still require independent privacy review. No new composite index was added. Confirm the existing public events query on the deployment database.

## Verification

Run npm test, npm run build and npm run lint. There is no type-check script. Run node tests/landing.browser.mjs with Playwright Chromium installed. Set AXE_PATH to a local axe.min.js for the optional scan. This isolated test blocks remote endpoints. The 15-second sample with three correct and one incorrect character returned 2.4 WPM and 75% accuracy. The browser check covers widths 320, 390, 768, 1024, 1280 and 1440, mobile navigation, duration selection, timed completion, retry, FAQ, dark theme, metadata counts and install fallback. The dark scan returned no axe violations. The initial screenshot comparison caught a card overflow and the final test checks descendant bounds. Screenshots are stored in the workspace parent as before1440.png, before390.png, after1440.png and after390.png. Before screenshots capture the previous viewport with its scroll container.

Run the Firestore emulator on 8080, set SPARK_TEST_PORT to 8080 and use node --test --test-concurrency=1 tests/firestore.rules.test.mjs tests/spark.rules.test.mjs tests/landing.rules.test.mjs. All four tests passed across both rule sets. No production publish, authenticated CMS workflow, payment, native installation or real-device test was performed. A deployed Google PageSpeed Insights result and field INP require a deployed build and field traffic.

## Local mobile Lighthouse

With remote services reachable, the production preview scored Performance 72, Accessibility 100, Best Practices 100 and SEO 100. LCP was 1.4 s, CLS 0.081 and total blocking time 1,710 ms. See ../home-final-audit.html. These are lab results on localhost. The audit preceded extraction of the existing PWA hook into src/hooks/usePWA.js. DownloadApp and PWABanner import that hook. A separate offline audit had failed Firebase requests and is not representative of live data.

The primary performance constraint was script execution. The main bundle was about 280 KB gzipped. The audit also identified Google Analytics and Firebase Auth iframe scripts. Real public data changes the layout after first render. A static Lighthouse score of 100 across all categories has not been reached. No production push or deployment was performed.

## Final check results

Production build passed in 17.82 s. npm test passed and all three migration tests passed. The final Playwright check passed. Full ESLint reported 205 errors and 13 warnings in other files, including Node globals in api/student-login.js. No findings were listed for the landing upgrade files. See ../zt-verified-lint.log. The project does not define a type-check script. Authenticated UI, actual registration and native install still require staging verification.
