import type { CSSProperties, ReactNode } from 'react';
import Image from 'next/image';
import { Container, Title, Group, Badge, Text } from '@mantine/core';
import { PortableText } from '@portabletext/react';
import { IconUser, IconCalendar, IconTarget } from '@tabler/icons-react';
import { urlFor } from '@/lib/sanity';
import { bodyLinkHref, bodyLinkRelExtra, PageKind } from '@/lib/site';
import classes from './PostArticle.module.css';

// Containment for the `fill` hero image lives inline so a late or missing stylesheet
// cannot let the photo escape its banner and cover the viewport.
const heroImageWrapperStyle: CSSProperties = { position: 'relative', overflow: 'hidden' };
const heroImageStyle: CSSProperties = { objectFit: 'cover', objectPosition: 'center' };

interface Props {
  /** Where the article lives. Decides the tags on the Book A Call links inside it. */
  kind: PageKind;
  slug: string;
  title: string;
  hero?: { url: string; alt: string } | null;
  searchIntent?: string;
  /** YYYY-MM-DD. */
  date?: string;
  author?: string;
  targetKeyword?: string;
  excerpt?: string;
  content?: any[];
  backLink: { href: string; label: string };
  /** What follows the body: the related links. */
  children?: ReactNode;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** The body's renderers. The slug tags the Book A Call links inside the text (see bodyLinkHref). */
function portableTextComponents(kind: PageKind, slug: string) {
  return {
    types: {
      image: ({ value }: any) => {
        const url = urlFor(value).width(900).url();
        return (
          <div className={classes.contentImage}>
            <Image
              src={url}
              alt={value.alt || ''}
              width={900}
              height={500}
              style={{ objectFit: 'cover', borderRadius: 8, width: '100%', height: 'auto' }}
            />
          </div>
        );
      },
    },
    marks: {
      link: ({ children, value }: any) => (
        <a
          href={bodyLinkHref(value?.href, kind, slug)}
          target="_blank"
          rel={`noopener noreferrer${bodyLinkRelExtra(value?.rel)}`}
          className={classes.link}
        >
          {children}
        </a>
      ),
    },
  };
}

/**
 * The look of a blog post: hero banner, meta bar, title, excerpt, body. Used by every post under
 * /blog and by a service page under /trades whose text is an article (lib/serviceArticle.ts), so
 * the two can never drift apart.
 */
export function PostArticle({
  kind,
  slug,
  title,
  hero,
  searchIntent,
  date,
  author,
  targetKeyword,
  excerpt,
  content,
  backLink,
  children,
}: Props) {
  return (
    <div className={classes.outer}>
      {/* Hero image */}
      {hero && (
        <div className={classes.heroImageWrapper} style={heroImageWrapperStyle}>
          <Image src={hero.url} alt={hero.alt} fill priority style={heroImageStyle} />
          <div className={classes.heroOverlay} />
        </div>
      )}

      <Container size="md" className={classes.container}>
        {/* Meta bar */}
        <div className={classes.metaBar}>
          {searchIntent && (
            <Badge className={classes.badge} variant="filled">
              {searchIntent}
            </Badge>
          )}
          {date && (
            <Group gap={5}>
              <IconCalendar size={14} className={classes.metaIcon} />
              <Text className={classes.metaText}>{formatDate(date)}</Text>
            </Group>
          )}
          {author && (
            <Group gap={5}>
              <IconUser size={14} className={classes.metaIcon} />
              <Text className={classes.metaText}>By {author}</Text>
            </Group>
          )}
          {targetKeyword && (
            <Group gap={5}>
              <IconTarget size={14} className={classes.metaIcon} />
              <Text className={classes.metaText}>{targetKeyword}</Text>
            </Group>
          )}
        </div>

        {/* Title */}
        <Title order={1} className={classes.title}>
          {title}
        </Title>

        {/* Excerpt */}
        {excerpt && <Text className={classes.excerpt}>{excerpt}</Text>}

        {/* Content */}
        {content && (
          <div className={classes.content}>
            <PortableText value={content} components={portableTextComponents(kind, slug)} />
          </div>
        )}

        {children}

        {/* Back link */}
        <div className={classes.backWrapper}>
          <a href={backLink.href} className={classes.backLink}>
            {backLink.label}
          </a>
        </div>
      </Container>
    </div>
  );
}
