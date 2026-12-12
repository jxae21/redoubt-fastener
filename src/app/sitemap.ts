import type { MetadataRoute } from 'next';
import { allSlugs } from '@/lib/content';

const SITE = 'https://redoubtfastener.com';
const EXTRA = ['/rfq', '/status', '/rfq/status', '/suppliers/apply', '/suppliers/status'];

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = allSlugs().map((s) => `/${s}`);
  return [...pages, ...EXTRA].map((p) => ({
    url: `${SITE}${p === '/' ? '' : p}`,
    changeFrequency: 'weekly' as const,
    priority: p === '/' ? 1 : 0.7,
  }));
}
