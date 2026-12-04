import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/api';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: '*',
      allow: '/',
      disallow: ['/cart', '/checkout', '/account', '/order/', '/track', '/api/', '/admin', '/payment', '/revalidate'],
    }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
