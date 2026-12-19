import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site';

const PUBLIC_PATHS = [
  { path: '/', changeFrequency: 'weekly', priority: 1 },
  { path: '/browse', changeFrequency: 'daily', priority: 0.9 },
  { path: '/wanted', changeFrequency: 'daily', priority: 0.8 },
  { path: '/impact', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/impact/method', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/how-it-works', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/safety', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/faq', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/guidelines', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.4 },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteConfig.url.replace(/\/+$/, '');
  const now = new Date();

  return PUBLIC_PATHS.map((entry) => ({
    url: `${baseUrl}${entry.path === '/' ? '' : entry.path}`,
    lastModified: now,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}
