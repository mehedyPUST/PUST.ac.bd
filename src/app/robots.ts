import type { MetadataRoute } from 'next';

const APP_ORIGIN = (() => {
  const candidate =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://pust.ac.bd';
  try {
    return new URL(candidate).origin;
  } catch {
    return 'https://pust.ac.bd';
  }
})();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/portal/', '/dashboard/'],
      },
    ],
    sitemap: `${APP_ORIGIN}/sitemap.xml`,
    host: APP_ORIGIN,
  };
}
