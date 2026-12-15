import { getServiceArticle, servicePageUpdatedAt } from './serviceArticle';

const article = getServiceArticle('electrician-seo')!;
const blocks = article.content.filter((block) => block._type === 'block');
const text = (block: any) => block.children.map((child: any) => child.text).join('');

describe('the electrician SEO article', () => {
  it('holds the on-page rules: title tag 60 or fewer, description 150 to 160, keyword up front', () => {
    expect(article.metaTitle.length).toBeLessThanOrEqual(60);
    expect(article.title).toBe(article.metaTitle);
    expect(article.metaDescription.length).toBeGreaterThanOrEqual(150);
    expect(article.metaDescription.length).toBeLessThanOrEqual(160);
    expect(article.title.toLowerCase().startsWith('electrician seo')).toBe(true);
  });

  it('has no H1 in the body: the title is the only one on the page', () => {
    expect(blocks.filter((block) => block.style === 'h1')).toHaveLength(0);
  });

  it('carries the FAQ shown in the body, for the FAQPage data', () => {
    const questions = blocks.filter((block) => block.style === 'h3').map(text);
    expect(article.faq.length).toBeGreaterThan(0);
    article.faq.forEach((item) => {
      expect(questions).toContain(item.question);
      expect(item.answer.length).toBeGreaterThan(0);
    });
  });

  it('keeps to the brand rules: no money amount, no guarantee words, no long dashes', () => {
    const all = blocks.map(text).join(' ');
    expect(all).not.toMatch(/\$\s?\d/);
    expect(all).not.toMatch(/guarantee|money-back|risk-free/i);
    expect(all).not.toMatch(/—/);
  });

  it('every picture points at a Sanity asset and has alt text', () => {
    const images = article.content.filter((block) => block._type === 'image');
    expect(images.length).toBeGreaterThan(0);
    images.forEach((image) => {
      expect(image.asset._ref).toMatch(/^image-/);
      expect(image.alt.length).toBeGreaterThan(0);
    });
  });
});

describe('servicePageUpdatedAt', () => {
  it('passes other pages through', () => {
    expect(servicePageUpdatedAt('roofing-seo', '2026-11-24T11:37:38Z')).toBe(
      '2026-11-24T11:37:38Z'
    );
    expect(servicePageUpdatedAt('roofing-seo', undefined)).toBeUndefined();
  });

  it('gives a page with an article the later of the two days', () => {
    expect(servicePageUpdatedAt('electrician-seo', '2026-11-24T11:37:38Z')).toBe(
      article.updatedDate
    );
    expect(servicePageUpdatedAt('electrician-seo', '2099-01-01T00:00:00Z')).toBe(
      '2099-01-01T00:00:00Z'
    );
  });
});
