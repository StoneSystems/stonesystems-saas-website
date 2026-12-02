# Build prompt: every Book A Call button on a blog post or a service page carries that page's tags

Paste everything below this line into a fresh Claude Code session opened at `~/Repos/stonesystems-saas-website`.

> Written 2026-12-02 from Manu's ask and Cortana's answers. Today only the "book a call" links written INSIDE an
> article carry the post's tags (website PR #28). The header, footer, sticky mobile bar and the wave band under the
> article all send `utm_source=website`, so a lead who read a blog post or a service page and clicked one of those
> lands under "website" in Cortana, not under the post or the page. Manu: "whenever someone clicks on any of the
> buttons on the website and they're coming from a blog or from a service page, it doesn't matter if the button is a
> header, footer, or sticky mobile button, I want it to go under the blog or service page." File names and line
> numbers under "What is already there" were read from `origin/master` (merge of PR #30) that day. Re-read anything
> you build on.

---

You are working in `~/Repos/stonesystems-saas-website` (stonesystems.io: Next 14 app router, React 18, Mantine 7,
Sanity for blog posts and service pages, deployed by Netlify on merge to `master`). Read `lib/site.ts` and every
file named below before touching anything. This sprint is one pure function, one small client hook, and a change
at every place that builds a booking link. No Sanity write, no content engine change, no new page, no redirect
change.

Other worktrees share this checkout. Work in a new worktree (`~/Repos/stonesystems-saas-website-page-tags`) on
one branch off `origin/master` (`feat/page-tagged-booking-buttons`). Fetch first. Copy this file into the worktree
under `docs/prompts/` and commit it. `node_modules` lives in the main checkout; if you symlink it, never
`git add -A` (it shows as untracked even though `.gitignore` names it).

Never commit to `master`, never merge, never deploy. Commit as `type: summary`. The gate is `npm test` (prettier,
`tsc --noEmit`, jest) plus `npx stylelint '**/*.css'`, plus the live-HTML check under "Prove it" run against
`next dev`. Open one PR into `master` with the checks and the proof in the body. Manu merges.

## What Cortana told us (2026-12-01 and 2026-12-02, its Slack bot)

- A lead keeps `utm_source`, `utm_medium`, `utm_campaign` and `utm_content`. Reports group **Source > Campaign >
  Medium > Ad**; `utm_content` is the "Ad" level. `utm_source` holds 50 characters, the others 500.
- A page view with no UTM is not a touch. The tagged Book A Call click wins in every attribution model; only a paid
  ad click outranks it on the default "Paid Priority" view, which is why Manu reads these in **Last Click**.
- Blog: 84 visits across 32 posts and 2 leads already carry `utm_source=blog` with the post slug as
  `utm_campaign`. Cortana asks for `utm_source=blog&utm_medium=cta&utm_campaign=<post slug>&utm_content=<spot>`.
- Service pages: Cortana wants them as their own source, `services`, one row per page:
  `utm_source=services&utm_medium=cta&utm_campaign=<page slug>&utm_content=<spot>`.
- Header, footer and sticky buttons are the same on every page, so today their leads sit under "website". That is
  the thing to change: on a post or a service page they must carry the page's tags.

## What is already there

- `lib/site.ts`: `bookingUrl(content, source = 'website')` builds
  `https://grow.stonesystems.io?utm_source=website&utm_medium=cta&utm_campaign=book-a-call&utm_content=<content>`.
  `bodyLinkHref(href, kind, slug)` (PR #28) swaps an untagged booking link inside an article body for
  `bodyBookingUrl(kind, slug)`: blog → `utm_source=blog&utm_campaign=<slug>`; trades → `bookingUrl('trades-<slug>-body')`.
  `isUntaggedBookingHref` decides what counts as a booking link. Tests in `lib/site.test.ts` (28 cases).
- Every place that builds a booking link today, with its `utm_content`:
  - `components/Header/Header.tsx:139` `header-contact`, `:276` `products-dropdown`, `:336` and `:421` `header-nav`
    (client component, already imports `usePathname`).
  - `components/Footer/Footer.tsx:90` `footer-top`, `:107` `footer-bottom` (client component).
  - `components/StickyCta/StickyCta.tsx:88` `sticky-mobile` (client component, already imports `usePathname`).
  - `components/CTA-Wave/CTA.tsx:22` `cta-wave` and `components/CTA-No-Wave/CTA.tsx:21` `cta-no-wave` (server
    components, rendered by `components/LayoutWrapper/LayoutWrapper.tsx:33`, which is a client component that already
    reads `usePathname`).
  - `components/ServicePage/ServiceHero.tsx:53` `trades-<slug>-hero`, `components/ServicePage/ServiceBody.tsx:77`
    `trades-<slug>-mid` (server components; they know the slug).
  - Body links: `app/blog/[slug]/page.tsx` and `components/ServicePage/ServiceBody.tsx` call `bodyLinkHref`.
  - Page-specific buttons that stay as they are: `components/Homepage/Hero/Hero.tsx:73` `homepage-hero`,
    `components/TestimonialPage/TestimonialSection/TestimonialSection.tsx:862` `results-top`,
    `components/TradesPage/MainTradesSection/MainTradesSection.tsx:156` `trades-top`.
- `/contact` is a redirect in `next.config.mjs` to the booking URL with `utm_content=contact-redirect` (PR #29).
  Leave it.
- Routes: a blog post is `/blog/<slug>`; `/blog` and `/blog/page/N` are list pages, not posts. A service page is
  `/trades/<slug>`; `/trades` is the index. Press articles are `/press/<slug>` and stay "website".

## The rule

One function decides the tags for any button from the page it sits on:

| Page | `utm_source` | `utm_medium` | `utm_campaign` | `utm_content` |
|---|---|---|---|---|
| `/blog/<slug>` | `blog` | `cta` | `<slug>` | the spot |
| `/trades/<slug>` | `services` | `cta` | `<slug>` | the spot |
| everything else | `website` | `cta` | `book-a-call` | the spot (unchanged today) |

The spot names the button, nothing else: `header-nav`, `header-contact`, `products-dropdown`, `footer-top`,
`footer-bottom`, `sticky-mobile`, `cta-wave`, `cta-no-wave`, `hero`, `mid`, `body`. On a website page the existing
names stay exactly as they are (`homepage-hero`, `results-top`, `trades-top`, and the shared ones above), so nothing
Manu already reads in Cortana moves. The `trades-<slug>-hero` / `-mid` / `-body` names go away: the slug is the
campaign now, so the spot is just `hero`, `mid`, `body`.

Body links keep the slug as campaign (that is what the 54 imported posts and the two existing leads carry) and gain
`utm_medium=cta&utm_content=body`. Source > Campaign do not change, so old and new post leads stay in one row per
post. A funnel link that already carries UTMs is still left alone.

The href must be right in the HTML the server sends, not only after hydration: crawlers, the no-JS case and
Cortana's own pixel read the rendered link. Client components get the path from `usePathname()`, which is correct
during server rendering in the app router.

## Build

1. `lib/site.ts`
   - `pageKindFromPath(pathname)` → `{ kind: 'blog' | 'trades', slug }` for `/blog/<slug>` and `/trades/<slug>`
     (one segment, no trailing-slash or query confusion, `/blog/page/3` and `/blog` are not posts), else `null`.
   - `pageBookingUrl(pathname, spot)` → the URL from the table. For `null` it returns `bookingUrl(spot)` unchanged.
   - `bodyLinkHref(href, kind, slug)` → uses the same table with spot `body`. Delete `bodyBookingUrl` or make it
     call the table; one source of truth. Export the spot names as a const union so a typo fails `tsc`.
   - Keep `bookingUrl` for the website case; its signature does not change.
2. `lib/useBookingUrl.ts` (client): `useBookingUrl(spot)` = `pageBookingUrl(usePathname() ?? '/', spot)`.
3. Header, Footer, StickyCta: replace each `bookingUrl('<spot>')` with `useBookingUrl('<spot>')`. Mind the rules of
   hooks (call once at the top of the component, not inside a map); Header has four call sites, so one hook per
   spot name.
4. CTA-Wave and CTA-No-Wave: they are server components inside a client `LayoutWrapper` that already has the
   pathname. Pass `bookingHref` (or the pathname) down as a prop from `LayoutWrapper` and use it; do not turn them
   into client components just for this.
5. ServiceHero / ServiceBody: `pageBookingUrl('/trades/' + slug, 'hero' | 'mid')`.
6. Body links in `app/blog/[slug]/page.tsx` and `ServiceBody.tsx`: unchanged calls, new output.
7. Update the comments in `lib/site.ts` that describe the scheme (they still say "placeholder" history from PR #28
   was removed; say what Cortana confirmed and the date).

## Prove it

- `lib/site.test.ts`: cases for `pageKindFromPath` (post, service page, list page, index, press, homepage, trailing
  slash, query string), `pageBookingUrl` for each kind and spot, `bodyLinkHref` output for blog and trades, and
  that an already-tagged funnel link is untouched.
- Against `next dev` (port of your choice, the Sanity dataset is public for reads): curl these and list every
  `grow.stonesystems.io` href in the HTML:
  - `/blog/roofing-leads`: every href has `utm_source=blog&utm_medium=cta&utm_campaign=roofing-leads`; the spots
    seen are header-nav, header-contact or products-dropdown, footer-top, footer-bottom, sticky-mobile, cta-wave
    (or cta-no-wave), body; **none** carries `utm_source=website`.
  - `/trades/roofing-seo`: same with `utm_source=services&utm_campaign=roofing-seo` and spots hero, mid, body, plus
    the shared ones; none carries `website` or `trades-roofing-seo-`.
  - `/`, `/blog`, `/blog/page/2`, `/trades`, `/press/meet-kai-stone`: every href still carries
    `utm_source=website&utm_medium=cta&utm_campaign=book-a-call` with the same `utm_content` names as today.
  Put the three lists in the PR body. A Playwright pass (the content engine's `~/Repos/content-engine/e2e` has
  Playwright; import it by absolute path) that clicks nothing but reads the hrefs after hydration on the same pages
  proves the client did not rewrite them to something else.
- Imported posts: `/blog/best-app-for-contractors` body link stays `utm_source=blog&utm_campaign=best-app-for-contractors`
  (it is already tagged, so untouched) while its header and footer now carry the blog tags too.

## What Manu does in Cortana after the deploy

Attribution Table → date range from Apr 1 → switch "Paid Priority" to **Last Click** → tick `blog` and `services`
on Sources → Campaigns tab: one row per post and per service page, every button's conversions under it. The only
leads left under "website" from those pages are clicks that happened before the deploy.

## Do not

- Do not write to Sanity, change the content engine, or touch `/contact`.
- Do not rename any `utm_content` a website page sends today.
- Do not add UTMs to internal links (`/features/...`, `/results`, other posts): only the booking funnel gets tags.
- Do not make server components client components to reach the pathname when a prop will do.
