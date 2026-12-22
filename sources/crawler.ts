import { postPathname } from './page.ts';

export const renderRobots = (siteOrigin: string): string => `User-agent: *
Allow: /

Sitemap: ${siteOrigin}/sitemap.xml
`;

// Slugs contain only lowercase letters, digits and hyphens, so the addresses need no XML escaping.
export const renderSitemap = (slugs: string[], siteOrigin: string): string => {
  const pathnames = ['/', ...slugs.map(postPathname)];
  const entries = pathnames.map((pathname) => `<url><loc>${siteOrigin}${pathname}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
};
