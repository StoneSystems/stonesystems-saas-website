/// <reference types="jest" />
import { bodyBookingUrl, bodyLinkHref, bookingUrl, isUntaggedBookingHref } from './site';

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

describe('bodyBookingUrl', () => {
  it('tags a blog post the way the imported posts already are', () => {
    expect(bodyBookingUrl('blog', 'roofing-leads')).toBe(
      'https://grow.stonesystems.io?utm_source=blog&utm_campaign=roofing-leads'
    );
  });

  it('tags a service page body like its own buttons', () => {
    expect(bodyBookingUrl('trades', 'electrician-seo')).toBe(
      bookingUrl('trades-electrician-seo-body')
    );
    expect(bodyBookingUrl('trades', 'electrician-seo')).toContain(
      'utm_content=trades-electrician-seo-body'
    );
  });
});

describe('bodyLinkHref', () => {
  it('replaces an untagged Book A Call link', () => {
    expect(bodyLinkHref('https://stonesystems.io/contact', 'blog', 'hvac-marketing-agency')).toBe(
      'https://grow.stonesystems.io?utm_source=blog&utm_campaign=hvac-marketing-agency'
    );
    expect(bodyLinkHref('/contact', 'trades', 'real-estate-marketing')).toBe(
      bookingUrl('trades-real-estate-marketing-body')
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
