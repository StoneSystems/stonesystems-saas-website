import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  client,
  SINGLE_POST_QUERY,
  ALL_SLUGS_QUERY,
  ALL_POSTS_QUERY,
  urlFor,
  SanityBlogPost,
} from '@/lib/sanity';
import { getServicePagesForPost, getServicePageLinks } from '@/lib/servicePage';
import { pickRelatedPosts, pickRelatedServicePages, postNeighbours } from '@/lib/relatedPosts';
import { PostArticle } from '@/components/Blog/PostArticle/PostArticle';
import { KeepReading } from '@/components/Blog/KeepReading/KeepReading';
import { ServicePagesByTrade } from '@/components/ServicePage/ServicePagesByTrade/ServicePagesByTrade';

export const revalidate = 60;

interface PageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const post: SanityBlogPost = await client.fetch(SINGLE_POST_QUERY, { slug: params.slug });
  if (!post) return { title: 'Post Not Found | Stone Systems' };

  const imageUrl = post.featuredImage
    ? urlFor(post.featuredImage).width(1200).height(630).url()
    : undefined;

  return {
    title: post.metaTitle || `${post.title} | Stone Systems Blog`,
    description: post.metaDescription || post.excerpt,
    openGraph: {
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt,
      url: `https://stonesystems.io/blog/${params.slug}`,
      siteName: 'Stone Systems',
      type: 'article',
      publishedTime: post.publishDate,
      authors: post.author ? [post.author] : undefined,
      images: imageUrl
        ? [{ url: imageUrl, width: 1200, height: 630, alt: post.alternativeText || post.title }]
        : undefined,
    },
    alternates: {
      canonical: `https://stonesystems.io/blog/${params.slug}`,
    },
  };
}

export async function generateStaticParams() {
  const slugs: { slug: string }[] = await client.fetch(ALL_SLUGS_QUERY);
  return slugs.map((s) => ({ slug: s.slug }));
}

export default async function BlogPostPage({ params }: PageProps) {
  const post: SanityBlogPost = await client.fetch(SINGLE_POST_QUERY, { slug: params.slug });
  if (!post) notFound();

  // The service pages for the trade this post is about, so the pages link both ways.
  const [servicePages, allPosts, allServicePages] = await Promise.all([
    getServicePagesForPost(post),
    client.fetch(ALL_POSTS_QUERY) as Promise<SanityBlogPost[]>,
    getServicePageLinks(),
  ]);
  // Links out of this post: three posts about the same things, the service pages they point to,
  // and the posts on either side in time, so no post is reachable from the list pages alone.
  const relatedPosts = pickRelatedPosts(post, allPosts, 3);
  const relatedServicePages = pickRelatedServicePages(
    post,
    allServicePages,
    2,
    servicePages.map((page) => page.slug)
  );
  const { newer, older } = postNeighbours(post, allPosts);

  const imageUrl = post.featuredImage
    ? urlFor(post.featuredImage).width(1200).height(600).url()
    : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    author: { '@type': 'Person', name: post.author || 'Stone Systems' },
    datePublished: post.publishDate,
    image: imageUrl || undefined,
    url: `https://stonesystems.io/blog/${params.slug}`,
    publisher: {
      '@type': 'Organization',
      name: 'Stone Systems',
      logo: { '@type': 'ImageObject', url: 'https://stonesystems.io/images/newlogo.png' },
    },
    keywords: post.targetKeyword,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <PostArticle
        kind="blog"
        slug={params.slug}
        title={post.title}
        hero={imageUrl ? { url: imageUrl, alt: post.alternativeText || post.title } : null}
        searchIntent={post.searchIntent}
        date={post.publishDate}
        author={post.author}
        targetKeyword={post.targetKeyword}
        excerpt={post.excerpt}
        content={post.content}
        backLink={{ href: '/blog', label: '← Back to Blog' }}
      >
        <ServicePagesByTrade
          heading="Service pages for your trade"
          text="What we do for contractors in your trade, and how it gets the phone ringing."
          pages={servicePages}
          width="narrow"
        />

        <KeepReading
          posts={relatedPosts}
          servicePages={relatedServicePages}
          newer={newer}
          older={older}
        />
      </PostArticle>
    </>
  );
}
