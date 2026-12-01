import bundleAnalyzer from '@next/bundle-analyzer';

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

export default withBundleAnalyzer({
  reactStrictMode: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    optimizePackageImports: ['@mantine/core', '@mantine/hooks'],
  },
  async redirects() {
    const home = ['/pricing', '/our-work', '/our-process', '/partners'];
    return [
      ...home.map((source) => ({ source, destination: '/', permanent: true })),
      { source: '/testimonials', destination: '/results', permanent: true },
      { source: '/trades-we-serve', destination: '/trades', permanent: true },
      // /contact is the booking funnel. A redirect() inside app/contact/page.tsx was prerendered and
      // served by Netlify as a 307 with no Location header (checked 2026-12-01): browsers recovered
      // through the client router, but curl, crawlers and no-JS visitors got an error page. The
      // UTMs mirror lib/site.ts bookingUrl('contact-redirect'); keep them in step.
      {
        source: '/contact',
        destination:
          'https://grow.stonesystems.io?utm_source=website&utm_medium=cta&utm_campaign=book-a-call&utm_content=contact-redirect',
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
});
