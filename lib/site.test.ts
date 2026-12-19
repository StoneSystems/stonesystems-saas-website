/// <reference types="jest" />
import {
  bodyLinkHref,
  bodyLinkRelExtra,
  bookingUrl,
  isUntaggedBookingHref,
  pageBookingUrl,
  pageKindFromPath,
  taggedBookingUrl,
} from './site';

describe('isUntaggedBookingHref', () => {
  it.each([
    '/contact',
    '/contact/',
    '/contact?ref=x',
    'https://stonesystems.io/contact',
    'https://www.stonesystems.io/contact/',
    'https://grow.stonesystems.io',
    'https://grow.stonesystems.io/',
    'https://grow.stonesystems.io/?ref=blog',
    ' https://grow.stonesystems.io ',
  ])('is true for %s', (href) => {
    expect(isUntaggedBookingHref(href)).toBe(true);
  });

  it.each([
    'https://grow.stonesystems.io?utm_source=blog&utm_campaign=roofing-seo',
    'https://grow.stonesystems.io/?utm_source=website&utm_medium=cta&utm_campaign=book-a-call&utm_content=footer-top',
    'https://grow.stonesystems.io/contractor-crm',
    'https://grow.stonesystems.io/blog/local-seo-for-contractors',
    '/contact-us',
    '/blog/contact-forms-for-contractors',
    '/features/seo',
    'https://stonesystems.io/trades/roofing-seo',
    'https://support.google.com/business/answer/3038177',
    'mailto:hello@stonesystems.io',
    '#faq',
    ['java', 'script:alert(1)'].join(''), // a script URL, written so lint allows the test
    'INSERT-CTA-LINK',
    '',
  ])('is false for %s', (href) => {
    expect(isUntaggedBookingHref(href)).toBe(false);
  });
});

describe('pageKindFromPath', () => {
  it.each([
    ['/blog/roofing-leads', { kind: 'blog', slug: 'roofing-leads' }],
    ['/blog/roofing-leads/', { kind: 'blog', slug: 'roofing-leads' }],
    ['/blog/roofing-leads?ref=x#faq', { kind: 'blog', slug: 'roofing-leads' }],
    ['/trades/roofing-seo', { kind: 'trades', slug: 'roofing-seo' }],
  ])('%s is a tagged page', (path, expected) => {
    expect(pageKindFromPath(path)).toEqual(expected);
  });

  it.each([
    '/',
    '/blog',
    '/blog/',
    '/blog/page/3',
    '/trades',
    '/press/meet-kai-stone',
    '/features/seo',
    '/results',
    '',
    null,
    undefined,
    '/blog/a/b',
  ])('%s is not', (path) => {
    expect(pageKindFromPath(path as string)).toBeNull();
  });
});

describe('taggedBookingUrl and pageBookingUrl', () => {
  it('tags a blog post with the slug as campaign and the spot as content', () => {
    expect(taggedBookingUrl('blog', 'roofing-leads', 'header-nav')).toBe(
      'https://grow.stonesystems.io?utm_source=blog&utm_medium=cta&utm_campaign=roofing-leads&utm_content=header-nav'
    );
  });

  it('tags a service page as the source "services"', () => {
    expect(taggedBookingUrl('trades', 'electrician-seo', 'hero')).toBe(
      'https://grow.stonesystems.io?utm_source=services&utm_medium=cta&utm_campaign=electrician-seo&utm_content=hero'
    );
  });

  it('decides from the path: every spot on a post or a service page carries its tags', () => {
    for (const spot of ['header-nav', 'footer-top', 'sticky-mobile', 'cta-wave', 'body'] as const) {
      expect(pageBookingUrl('/blog/hvac-marketing-agency', spot)).toBe(
        taggedBookingUrl('blog', 'hvac-marketing-agency', spot)
      );
      expect(pageBookingUrl('/trades/roofing-seo/', spot)).toBe(
        taggedBookingUrl('trades', 'roofing-seo', spot)
      );
    }
  });

  it('leaves every other page on the site-wide tags', () => {
    for (const path of ['/', '/blog', '/blog/page/2', '/trades', '/press/meet-kai-stone', null]) {
      expect(pageBookingUrl(path, 'header-nav')).toBe(bookingUrl('header-nav'));
      expect(pageBookingUrl(path, 'header-nav')).toContain(
        'utm_source=website&utm_medium=cta&utm_campaign=book-a-call'
      );
    }
  });
});

describe('bodyLinkHref', () => {
  it('replaces an untagged Book A Call link', () => {
    expect(bodyLinkHref('https://stonesystems.io/contact', 'blog', 'hvac-marketing-agency')).toBe(
      'https://grow.stonesystems.io?utm_source=blog&utm_medium=cta&utm_campaign=hvac-marketing-agency&utm_content=body'
    );
    expect(bodyLinkHref('/contact', 'trades', 'real-estate-marketing')).toBe(
      'https://grow.stonesystems.io?utm_source=services&utm_medium=cta&utm_campaign=real-estate-marketing&utm_content=body'
    );
  });

  it('leaves every other link alone', () => {
    const tagged =
      'https://grow.stonesystems.io?utm_source=blog&utm_campaign=best-app-for-contractors';
    expect(bodyLinkHref(tagged, 'blog', 'best-app-for-contractors')).toBe(tagged);
    expect(bodyLinkHref('/features/seo', 'blog', 'x')).toBe('/features/seo');
    expect(bodyLinkHref('https://www.sba.gov/', 'blog', 'x')).toBe('https://www.sba.gov/');
  });

  it('gives an empty or missing href a harmless anchor', () => {
    expect(bodyLinkHref(undefined, 'blog', 'x')).toBe('#');
    expect(bodyLinkHref('   ', 'trades', 'x')).toBe('#');
  });
});

describe('bodyLinkRelExtra', () => {
  it('adds nothing to a plain link', () => {
    expect(bodyLinkRelExtra(undefined)).toBe('');
    expect(bodyLinkRelExtra('')).toBe('');
  });
  it('adds sponsored or nofollow when the link asks for it', () => {
    expect(bodyLinkRelExtra('sponsored')).toBe(' sponsored');
    expect(bodyLinkRelExtra('Nofollow sponsored nofollow')).toBe(' nofollow sponsored');
  });
  it('ignores anything else', () => {
    expect(bodyLinkRelExtra('ugc "><script>')).toBe('');
  });
});
