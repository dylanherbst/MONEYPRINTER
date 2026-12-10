import type { Metadata, Viewport } from 'next';
import { indexable, site, siteUrl } from '../../lib/aimp/site-config';
import { fontVars } from '../plant-lab/fonts';
import { CellsStage } from './cells-stage';
import { CTA, SIGNUP } from './content';
import { EcosystemSection } from '@/components/ecosystem-3d/EcosystemSection';
import { HeroTree } from '@/components/hero-tree/HeroTree';
import { SiteHeader } from './site-header';
import './cells.css';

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
  return (
    <div className={`cells ${fontVars}`} data-tone="light">
      <CellsStage tuneByDefault={TUNE_BY_DEFAULT} />

      <SiteHeader current="/" />

      <main data-formations="field,logo,logo-solid">
        {/* V2: the forest hero with the interactive tree (components/hero-tree). Text and buttons stay outside WebGL. */}
        <section className="cells-ch cells-ch-hero v2-hero" data-chapter="field" data-logo="" aria-labelledby="cells-h1">
          <HeroTree />
          <div className="cells-copy v2-copy">
            <p className="cells-kicker"><span className="cells-dot" aria-hidden="true" />{site.name}: {site.descriptor}</p>
            <h1 id="cells-h1">Build your Agentic workforce or get left behind.</h1>
            <p className="cells-lede">A team of AI agents that answer enquiries, quote, chase payments and find where your business is losing money. Built for sole traders and small businesses.</p>
            <div className="cells-actions">
              <a className="cells-btn" href={SIGNUP}>{CTA}<span className="cells-go" aria-hidden="true">→</span></a>
              <a className="cells-link" href="/how-it-works">See how it works</a>
            </div>
          </div>
        </section>
        <section className="v2-band" aria-labelledby="cells-points-h">
          <div className="cells-points">
            <p className="cells-label" id="cells-points-h">A smarter way to grow your business</p>
            <ul>
              <li><b>7 AI agents</b><span>Sales, Job Manager, Business Optimisation, Integrations and more, working as one team.</span></li>
              <li><b>1 platform</b><span>Your prices, jobs, quotes and approvals in one place.</span></li>
              <li><b>Less admin</b><span>Your AI team drafts the work and you approve it, so you spend more time with customers.</span></li>
            </ul>
            <p className="cells-source">You approve everything before it goes out. Results are not guaranteed.</p>
          </div>
        </section>


        {/* Not a chapter. The layered 3D ecosystem (components/ecosystem-3d); the circular map stays on /ecosystem. */}
        <section className="cells-pain cells-eco" id="ecosystem" aria-labelledby="cells-h-eco">
          <div className="cells-copy">
            <p className="cells-label">Your AI team</p>
            <h2 id="cells-h-eco">Seven AI employees. One connected team.</h2>
          </div>
          <div className="cells-eco3d">
            <EcosystemSection />
          </div>
          <a className="cells-link" href="/ecosystem">See the full ecosystem</a>
        </section>
        <section className="cells-ch cells-ch-split" data-chapter="ring" aria-labelledby="cells-h-paid">
          <div className="cells-copy">
            <p className="cells-label">From enquiry to paid</p>
            <h2 id="cells-h-paid">Turn more enquiries into paying customers.</h2>
          </div>
          <div className="cells-copy cells-copy-low">
            <p>From the first message to the quote and the payment, your AI team keeps every job moving with the tools you already use.</p>
          </div>
        </section>

        <section className="cells-ch cells-ch-split cells-ch-final" data-chapter="galaxy" aria-labelledby="cells-h-final">
          <div className="cells-copy">
            <h2 id="cells-h-final">Your business deserves a team behind it.</h2>
          </div>
          <div className="cells-copy cells-copy-low">
            <a className="cells-btn" href={SIGNUP}>{CTA}<span className="cells-go" aria-hidden="true">→</span></a>
            <p className="cells-more"><a href="/how-it-works">How it works</a><span aria-hidden="true">·</span><a href="/faq">FAQs</a><span aria-hidden="true">·</span><a href="/about">About us</a><span aria-hidden="true">·</span><a href="/policies">Policies</a></p>
          </div>
        </section>

      </main>
    </div>
  );
}
