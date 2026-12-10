import type { Metadata, Viewport } from 'next';
import { indexable, site, siteUrl } from '../../lib/aimp/site-config';
import { HomeContent } from './home-content';

// The public home page: the InsertAgentic story told with a cloud of cells that morphs as you scroll (served at /).
export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  openGraph: {
    type: 'website', url: siteUrl('/'), siteName: site.name,
    title: 'Build your Agentic workforce or get left behind',
    description: site.description,
  },
  alternates: siteUrl() ? { canonical: siteUrl('/') } : undefined,
  robots: indexable ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#05070e', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// The Tune panel is a design tool: shown on test versions, hidden on the live site unless the address has ?tune=1.
const TUNE_BY_DEFAULT = process.env.VERCEL_ENV !== 'production';

export default function CellsPage() {
  return <HomeContent tone="dark" tuneByDefault={TUNE_BY_DEFAULT} />;
}
