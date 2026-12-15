import electricianSeo from '@/content/service-articles/electrician-seo.json';

/**
 * A service page whose text is a blog article. The page stays what it is: the same address under
 * /trades, the same Sanity document for its trade, service and pictures, the same links to it. Only
 * what the reader sees changes: the article below, in the blog's layout, instead of the template's
 * hero / includes / process blocks.
 *
 * The text was written by the content engine's blog prompts and turned into Portable Text by its
 * converter, so the body is the same shape as a `blogPost`'s `content`. It lives in the repo, not
 * in Sanity: a change goes live with a merge, and "Republish" in the engine does not touch it.
 */
export interface ServiceArticle {
  /** The H1. */
  title: string;
  /** The title tag, 60 characters at most. */
  metaTitle: string;
  metaDescription: string;
  searchIntent: string;
  author: string;
  /** YYYY-MM-DD: the date under the hero, and the page's lastmod in the sitemap. */
  updatedDate: string;
  /** Portable Text, FAQ included. */
  content: any[];
  /** The questions in the body, as plain text, for the FAQPage data. */
  faq: { question: string; answer: string }[];
}

const ARTICLES: Record<string, ServiceArticle> = {
  'electrician-seo': electricianSeo,
};

export function getServiceArticle(slug: string): ServiceArticle | null {
  return Object.prototype.hasOwnProperty.call(ARTICLES, slug) ? ARTICLES[slug] : null;
}

/** The later of the Sanity change and the article's date, so a new article shows as a new lastmod. */
export function servicePageUpdatedAt(slug: string, updatedAt?: string): string | undefined {
  const article = getServiceArticle(slug);
  if (!article) return updatedAt;
  return (updatedAt ?? '') > article.updatedDate ? updatedAt : article.updatedDate;
}
