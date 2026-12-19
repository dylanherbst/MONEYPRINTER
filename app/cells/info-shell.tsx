import type { ReactNode } from 'react';
import { site } from '../../lib/aimp/site-config';
import { fontVars } from '../plant-lab/fonts';
import { CTA, FOOTER_NOTE, SIGNUP } from './content';
import { SiteHeader } from './site-header';
import { ToneRoot } from './tone-root';
import { PageGlow } from './page-glow';
import '@/components/hero-tree/hero-tree.css';
import { ToneToggle } from '@/components/hero-tree/ToneToggle';
import './cells.css';

/** Inner pages in the site's look (How it works, Ecosystem, FAQs, About us, Policies), on the glowing wave background. */
/** forest: show the home page's forest, blurred, behind the page instead of the purple wave (background test). */
export function InfoShell({ children, closing, current, forest }: { children: ReactNode; closing?: string; current?: string; forest?: boolean }) {
  return (
    <div className={`cells cells-plain ${fontVars}`} data-tone="dark">
      {/* Inner pages: no particle animation (that is the home page's); a glowing purple wave background instead. */}
      <ToneRoot initial="dark" />
      {forest ? (
        <div className="v2-backdrop v2-backdrop-still" aria-hidden="true"><div className="v2-backdrop-img" /><div className="v2-backdrop-dim" /></div>
      ) : <PageGlow />}
      <SiteHeader solid current={current} end={<ToneToggle initial="dark" />} />
      <main className="cells-info">
        {children}
        {closing && (
          <section className="cells-sec cells-close" data-chapter="close" aria-labelledby="cells-h-close">
            <h2 id="cells-h-close">{closing}</h2>
            <a className="cells-btn" href={SIGNUP}>{CTA}<span className="cells-go" aria-hidden="true">→</span></a>
            <p className="cells-note">No coding required. Results are not guaranteed.</p>
          </section>
        )}
        <footer className="cells-foot">
          <p><a href="/">{site.name}</a>: {site.descriptor} · {/* How it works hidden: <a href="/how-it-works">How it works</a> · */}<a href="/ecosystem">Ecosystem</a> · <a href="/faq">FAQs</a> · <a href="/about">About us</a> · <a href="/policies">Policies</a></p>
          <p>{FOOTER_NOTE}</p>
        </footer>
      </main>
    </div>
  );
}
