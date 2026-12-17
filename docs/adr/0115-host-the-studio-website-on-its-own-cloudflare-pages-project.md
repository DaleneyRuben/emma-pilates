# Host the studio website on its own Cloudflare Pages project

Status: accepted

The studio had no public website: `emmapilatesstudio.com` and `www` were kept free for one ([ADR-0096](./0096-host-the-public-pages-on-cloudflare-pages.md)) while only `app.emmapilatesstudio.com` answered, with the store-required pages. On 2026-12-17 the owner sent the official Brand Book, approved option A («Portada marfil») of the «Muy pronto» canvas (Claude Design, slug `474a8fee-0475-4063-859f-2d73c49caa23`, boards `project/Main.dc.html` at 1440 × 1000 and `project/A-celular.dc.html` at 390 × 844), and asked for it to be published free on the apex and `www`.

## Decision

The page lives in `apps/studio-website/` as plain static files with no framework, no build step, no JavaScript, no cookies, no analytics, and no third-party requests, like `apps/public-site/`: one responsive `index.html` that draws both boards, `estilos.css`, a `404.html`, and a `_headers` file whose CSP allows only the site's own stylesheet, fonts, and images (`default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'`), with `no-referrer`, `nosniff`, HSTS, and `frame-ancestors 'none'`. The copy is the boards' Spanish, word for word.

It is served by a **new** Cloudflare Pages project, `emma-pilates-website`, in the same Cloudflare account as `emma-pilates-public`, created in the dashboard (no `wrangler.toml`): Git integration on the same repository, production branch `main`, no build command, root directory `apps/studio-website`, build watch path `apps/studio-website/*`, preview deployments off. A merge to `main` that touches the folder publishes it; any other merge publishes nothing. Its custom domains are the apex `emmapilatesstudio.com` and `www.emmapilatesstudio.com`. The steps, and what must not change in the DNS zone, are in [infrastructure.md](../architecture/infrastructure.md#cloudflare-pages-studio-website).

`www` answers with a permanent redirect to the apex, keeping the path and query string, through one Cloudflare **Redirect Rule** on the zone (Rules → Redirect Rules, a custom rule on the hostname `www.emmapilatesstudio.com`). The rule runs before Pages, so `www` must still be attached to the project (its proxied `CNAME` is what makes the zone receive the request), but Pages never answers it. The canonical URL in the page is `https://emmapilatesstudio.com/`.

The brand's fonts are **self-hosted**: Alex Brush 400, Crimson Pro 400, 400 italic, and 600, and Fira Sans 300, 400, and 500, as the Latin `woff2` subsets Fontsource 5.3.1 publishes, with the SIL Open Font License beside them in `fuentes/OFL.txt`. ADR-0096 avoided Google Fonts so a privacy page would make no third-party request; the website keeps that rule and still shows the brand's faces. The official logo (1026 × 429) ships unchanged in proportion and colour, as WebP with a PNG fallback at 660 and 1026 px wide. The share image is the whole logo on Marfil (1200 × 630). The favicon and the 180 px home-screen icon are the head of the logo's figure on Marfil.

## Accessibility deviations from the boards

Three hovers and one colour on the boards fall under WCAG AA, so the page departs from them where the eye can barely tell:

- Palo de rosa `#B68382` on Marfil is 2.997:1, a hair under the 3:1 that «MUY PRONTO» needs as large text. The text uses `#B38180` (3.09:1); borders and decorations keep the brand value.
- The board turns an app button Palo de rosa on hover; Marfil text on it is 3:1, under the 4.5:1 its size needs. The hover is a Rosa empolvado ring around the Plomo button instead.
- The board fills a social button Palo de rosa with Marfil text on hover (3:1). The hover fills it Rosa empolvado under Plomo text (5:1).
- The board turns a text link Palo de rosa on hover (3:1). The link keeps Plomo and its underline turns Palo de rosa and thicker.

Every link is at least 44 px tall, focus shows a 2 px Plomo outline, outbound links carry an accessible name that names the studio, and the circles' breathing and the fade-in stop under `prefers-reduced-motion`.

## Alternatives

Adding the page to `emma-pilates-public` and attaching the apex there was rejected: that project would then answer `/privacidad` on the apex too, and ADR-0096 keeps the store-required pages on their own host so a website change can never break a store listing. Cloudflare Workers static assets would work but add a configuration file for nothing Pages lacks. A hosted website builder was not chosen for the teaser: it would add an account, trackers, and a monthly cost, and the owner may still pick one for the full website later, which would replace this project's custom domains and nothing else. A Page Rule or a `_redirects` file for `www` was rejected: Page Rules are the legacy product Redirect Rules replace, and `_redirects` matches paths, not hostnames.
