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

/** What a body is: a blog post under /blog or a service page under /trades. */
export type BodyKind = 'blog' | 'trades';

/**
 * The booking URL for a Book A Call link written INTO the body of a post or a page (by the
 * content engine, or by hand in Sanity). Those links point at /contact, which redirects to the
 * funnel as utm_content=contact-redirect, so Cortana could not tell which post made the lead.
 *
 * Blog posts: the 54 posts imported in 2026-11 already carry utm_source=blog&utm_campaign=<slug>,
 * so new posts use the same two values and old and new posts show up together in Cortana.
 * Service pages: the body link joins its own hero and mid buttons (trades-<slug>-hero / -mid).
 *
 * Confirmed with Cortana on 2026-12-01: it keeps source, medium, campaign and content (content is
 * the "Ad" level), reports group Source > Campaign > Medium > Ad, a tagged Book A Call click wins
 * over an untagged page view in every model, and two leads already carry utm_source=blog with
 * the post slug as campaign. If the names ever change, change them here and only here.
 */
export function bodyBookingUrl(kind: BodyKind, slug: string): string {
  if (kind === 'blog') {
    const params = new URLSearchParams({ utm_source: 'blog', utm_campaign: slug });
    return `${BASE_BOOKING_URL}?${params.toString()}`;
  }
  return bookingUrl(`trades-${slug}-body`);
}

/**
 * The href a body link should render with. A Book A Call link with no UTMs (/contact, the
 * contact page's full URL, or the bare funnel URL) becomes the tagged booking URL for this post
 * or page; every other link, including a funnel link that already carries UTMs, is unchanged.
 */
export function bodyLinkHref(
  href: string | undefined | null,
  kind: BodyKind,
  slug: string
): string {
  const trimmed = (href ?? '').trim();
  if (!trimmed) return '#';
  return isUntaggedBookingHref(trimmed) ? bodyBookingUrl(kind, slug) : trimmed;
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
