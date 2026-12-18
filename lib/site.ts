const BASE_BOOKING_URL = 'https://grow.stonesystems.io';

/**
 * Returns the booking URL with UTM parameters for tracking.
 * @param source - utm_source (default: 'website')
 * @param content - utm_content — which page/section the click came from (e.g. 'homepage-hero', 'pricing-cta')
 */
export function bookingUrl(content: string, source = 'website'): string {
  const params = new URLSearchParams({
    utm_source: source,
    utm_medium: 'cta',
    utm_campaign: 'book-a-call',
    utm_content: content,
  });
  return `${BASE_BOOKING_URL}?${params.toString()}`;
}

// Legacy export for backward compatibility — generic fallback
export const BOOKING_URL = bookingUrl('website-generic');

/** What a page is for tagging: a blog post under /blog/<slug> or a service page under /trades/<slug>. */
export type PageKind = 'blog' | 'trades';
/** Kept for callers that still say "body kind". */
export type BodyKind = PageKind;

/**
 * Where a Book A Call button sits. The spot is the whole of utm_content on a post or a service
 * page, so a typo here would make a new row in Cortana: keep the list closed.
 */
export const BOOKING_SPOTS = [
  'header-nav',
  'header-contact',
  'products-dropdown',
  'footer-top',
  'footer-bottom',
  'sticky-mobile',
  'cta-wave',
  'cta-no-wave',
  'hero',
  'mid',
  'body',
] as const;
export type BookingSpot = (typeof BOOKING_SPOTS)[number];

/** utm_source per page kind. Cortana (2026-12-02) wants service pages as their own source, "services". */
const PAGE_SOURCE: Record<PageKind, string> = { blog: 'blog', trades: 'services' };

/**
 * /blog/<slug> is a post and /trades/<slug> is a service page; /blog, /blog/page/N, /trades, /press/...
 * and everything else are not tagged pages. A trailing slash, a query string or a hash do not matter.
 */
export function pageKindFromPath(
  pathname: string | null | undefined
): { kind: PageKind; slug: string } | null {
  const path = (pathname ?? '').split(/[?#]/)[0].replace(/\/+$/, '');
  const m = /^\/(blog|trades)\/([^/]+)$/.exec(path);
  if (!m) return null;
  const kind = m[1] as PageKind;
  if (kind === 'blog' && m[2] === 'page') return null;
  return { kind, slug: m[2] };
}

/**
 * The booking URL for a button on a blog post or a service page: utm_source=blog|services,
 * utm_medium=cta, utm_campaign=<slug>, utm_content=<spot>. The slug as campaign is what the 54
 * imported posts and Cortana's existing "blog" leads already carry, so old and new leads share a row.
 *
 * Confirmed with Cortana on 2026-12-01/02: it keeps source, medium, campaign and content (content is
 * the "Ad" level), reports group Source > Campaign > Medium > Ad, a tagged Book A Call click wins
 * over an untagged page view in every model, and service pages get the source "services". If the
 * names ever change, change them here and only here.
 */
export function taggedBookingUrl(kind: PageKind, slug: string, spot: BookingSpot): string {
  const params = new URLSearchParams({
    utm_source: PAGE_SOURCE[kind],
    utm_medium: 'cta',
    utm_campaign: slug,
    utm_content: spot,
  });
  return `${BASE_BOOKING_URL}?${params.toString()}`;
}

/**
 * The booking URL for a button, decided by the page it sits on. On a post or a service page every
 * button (header, footer, sticky bar, CTA band, hero, mid, body) carries that page's tags, so the
 * lead lands under the post or the page in Cortana and not under "website". Anywhere else the
 * site-wide tags are unchanged (utm_source=website, utm_campaign=book-a-call).
 */
export function pageBookingUrl(pathname: string | null | undefined, spot: BookingSpot): string {
  const page = pageKindFromPath(pathname);
  return page ? taggedBookingUrl(page.kind, page.slug, spot) : bookingUrl(spot);
}

/**
 * The href a body link should render with. A Book A Call link with no UTMs (/contact, the
 * contact page's full URL, or the bare funnel URL) becomes the tagged booking URL for this post
 * or page with the spot "body"; every other link, including a funnel link that already carries
 * UTMs, is unchanged.
 */
export function bodyLinkHref(
  href: string | undefined | null,
  kind: PageKind,
  slug: string
): string {
  const trimmed = (href ?? '').trim();
  if (!trimmed) return '#';
  return isUntaggedBookingHref(trimmed) ? taggedBookingUrl(kind, slug, 'body') : trimmed;
}

/** The extra `rel` words a body link may carry (set by the content engine on client links). */
const EXTRA_BODY_LINK_RELS = new Set(['sponsored', 'nofollow']);

/**
 * What a body link adds to its "noopener noreferrer" (every body link opens in a new tab): " sponsored" and/or
 * " nofollow" when the link's `rel` field asks for it, else nothing. Anything else in the field is ignored.
 */
export function bodyLinkRelExtra(rel: string | undefined | null): string {
  const extra = (rel ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter((word, i, all) => EXTRA_BODY_LINK_RELS.has(word) && all.indexOf(word) === i);
  return extra.map((word) => ` ${word}`).join('');
}

const CONTACT_PATH = '/contact';
const SITE_HOSTS = new Set(['stonesystems.io', 'www.stonesystems.io']);
const FUNNEL_HOST = new URL(BASE_BOOKING_URL).hostname;

/** True for /contact, https://stonesystems.io/contact and https://grow.stonesystems.io with no utm_* param. */
export function isUntaggedBookingHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed.startsWith('/')) return stripSlash(trimmed.split(/[?#]/)[0]) === CONTACT_PATH;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  const path = stripSlash(url.pathname);
  if (SITE_HOSTS.has(url.hostname)) return path === CONTACT_PATH;
  if (url.hostname === FUNNEL_HOST) {
    if (path !== '') return false;
    let tagged = false;
    url.searchParams.forEach((_value, key) => {
      if (key.startsWith('utm_')) tagged = true;
    });
    return !tagged;
  }
  return false;
}

function stripSlash(path: string): string {
  return path.replace(/\/+$/, '');
}
