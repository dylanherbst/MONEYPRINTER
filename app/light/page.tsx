import type { Metadata, Viewport } from 'next';
import { site } from '../../lib/aimp/site-config';
import { HomeContent } from '../cells/home-content';

// V2 light hero: the white morning forest with the purple tree. A design option, kept out of search results.
export const metadata: Metadata = {
  title: `${site.title} (light)`,
  description: site.description,
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#ffffff', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function LightHomePage() {
  return <HomeContent tone="light" tuneByDefault={process.env.VERCEL_ENV !== 'production'} />;
}
