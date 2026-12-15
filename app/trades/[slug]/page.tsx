import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getRelatedPosts,
  getServicePage,
  getServicePageLinks,
  pictureUrl,
  servicePagePath,
} from '@/lib/servicePage';
import { getServiceArticle } from '@/lib/serviceArticle';
import { client, ALL_POSTS_QUERY, SanityBlogPost } from '@/lib/sanity';
import { pickRelatedPosts } from '@/lib/relatedPosts';
import { PostArticle } from '@/components/Blog/PostArticle/PostArticle';
import { KeepReading } from '@/components/Blog/KeepReading/KeepReading';
import { ServicePagesByTrade } from '@/components/ServicePage/ServicePagesByTrade/ServicePagesByTrade';
import { ServiceHero } from '@/components/ServicePage/ServiceHero';
import { ServiceIntro } from '@/components/ServicePage/ServiceIntro';
import { ServiceIncludes } from '@/components/ServicePage/ServiceIncludes';
import { ServiceProcess } from '@/components/ServicePage/ServiceProcess';
import { ServiceBody } from '@/components/ServicePage/ServiceBody';
import { ServiceRelated } from '@/components/ServicePage/ServiceRelated';
import { ServiceFaq } from '@/components/ServicePage/ServiceFaq';

export const revalidate = 60;

const SITE = 'https://stonesystems.io';

interface PageProps {
  params: { slug: string };
}

/** The published pages are built ahead; a new one is built on its first visit, then kept for a minute. */
export async function generateStaticParams() {
  const links = await getServicePageLinks();
  return links.map((link) => ({ slug: link.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const page = await getServicePage(params.slug);
  if (!page) return { title: 'Page Not Found | Stone Systems' };

  const url = `${SITE}${servicePagePath(params.slug)}`;
  const article = getServiceArticle(params.slug);
  const title = article?.metaTitle || page.metaTitle || `${page.title} | Stone Systems`;
  const description = article?.metaDescription || page.metaDescription;
  const image = pictureUrl(page.hero.picture, 1200);
  const images = image
    ? [{ url: image.startsWith('/') ? `${SITE}${image}` : image, alt: page.hero.picture?.alt }]
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: 'Stone Systems',
      type: 'website',
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images,
    },
  };
}

export default async function ServicePage({ params }: PageProps) {
  const page = await getServicePage(params.slug);
  if (!page) notFound();

  const article = getServiceArticle(params.slug);
  const [links, posts] = await Promise.all([
    getServicePageLinks(),
    article
      ? (client.fetch(ALL_POSTS_QUERY) as Promise<SanityBlogPost[]>)
      : getRelatedPosts(page.trade),
  ]);
  const others = links.filter((link) => link.slug !== params.slug);
  const sameTrade = others.filter((link) => link.trade === page.trade);
  const sameService = others.filter(
    (link) => link.trade !== page.trade && link.service === page.service
  );
  const siblings = [...sameTrade, ...sameService].slice(0, 12);

  const url = `${SITE}${servicePagePath(params.slug)}`;
  const faq = article?.faq ?? page.faq;
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: article?.title ?? page.title,
      serviceType: `${page.trade} ${page.service}`,
      description: article?.metaDescription ?? page.metaDescription,
      url,
      provider: {
        '@type': 'Organization',
        name: 'Stone Systems',
        url: SITE,
        logo: `${SITE}/images/newlogo.png`,
      },
      areaServed: { '@type': 'Country', name: 'United States' },
      audience: { '@type': 'BusinessAudience', audienceType: `${page.trade} contractors` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'Trades', item: `${SITE}/trades` },
        { '@type': 'ListItem', position: 3, name: `${page.trade} ${page.service}`, item: url },
      ],
    },
    ...(faq.length > 0
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faq.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: { '@type': 'Answer', text: item.answer },
            })),
          },
        ]
      : []),
  ];

  const structuredData = (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );

  if (article) {
    const heroUrl = pictureUrl(page.hero.picture, 1200);
    return (
      <>
        {structuredData}
        <PostArticle
          kind="trades"
          slug={params.slug}
          title={article.title}
          hero={heroUrl ? { url: heroUrl, alt: page.hero.picture?.alt || article.title } : null}
          searchIntent={article.searchIntent}
          date={article.updatedDate}
          author={article.author}
          targetKeyword={page.targetKeyword}
          excerpt={article.metaDescription}
          content={article.content}
          backLink={{ href: '/trades', label: '← Back to Trades' }}
        >
          <ServicePagesByTrade
            heading={`More ${page.service} by trade`}
            text="The same work, for the other trades we build for."
            pages={siblings}
            width="narrow"
          />
          <KeepReading
            posts={pickRelatedPosts({ ...page, title: article.title }, posts, 3)}
            servicePages={[]}
            newer={null}
            older={null}
          />
        </PostArticle>
      </>
    );
  }

  return (
    <>
      {structuredData}
      <ServiceHero page={page} />
      <ServiceIntro page={page} />
      <ServiceIncludes page={page} />
      <ServiceProcess page={page} />
      <ServiceBody page={page} />
      <ServiceRelated page={page} siblings={siblings} posts={posts} />
      <ServiceFaq
        heading={`${page.trade} ${page.service}: frequently asked questions`}
        items={page.faq}
      />
    </>
  );
}
