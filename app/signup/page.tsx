import type { Metadata, Viewport } from 'next';
import { indexable, site, siteUrl } from '../../lib/aimp/site-config';
import { fontVars } from '../plant-lab/fonts';
import { APP_READY, CTA, SIGNUP_TARGET } from '../cells/content';
import { EarlyAccessForm } from './early-access-form';
import { SiteHeader } from '../cells/site-header';
import { ToneRoot } from '../cells/tone-root';
import { PricingCards } from '../cells/pricing-cards';
import { PageGlow } from '../cells/page-glow';
import { ToneToggle } from '@/components/hero-tree/ToneToggle';
import '../cells/cells.css';

// The sign-up page: one line, one button. It opens the app's existing-business onboarding once the app is live, and
// the early access list until then.
export const metadata: Metadata = {
  title: `Sign up · ${site.name}`,
  description: `Join the ${site.name} founders list and get our founders discount for your whole first year.`,
  alternates: siteUrl() ? { canonical: siteUrl('/signup') } : undefined,
  robots: indexable ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#05070e' };

export default function SignupPage() {
  return (
    <div className={`cells cells-plain cells-signup ${fontVars}`} data-tone="dark">
      <ToneRoot initial="dark" />
      <PageGlow />
      <SiteHeader solid end={<ToneToggle initial="dark" />} />
      <main className="cells-signup-main" data-chapter="signup">
        <h1>Get your Agentic AI team</h1>
        <section className="cells-prices" aria-label="Plans">
          <PricingCards href={(id) => `?plan=${id}#join`} headingTag="h2" />
        </section>
        <section className="cells-close" id="join" aria-labelledby="signup-line">
          <h2 id="signup-line">{APP_READY ? 'Answer three quick questions and meet your team before you pay anything.' : 'Join our founders list and get our founders discount for your whole first year with us.'}</h2>
          {APP_READY
            ? <a className="cells-btn" href={SIGNUP_TARGET}>{CTA}<span className="cells-go" aria-hidden="true">→</span></a>
            : <EarlyAccessForm />}
          <p className="cells-note">We&apos;ll only email you about early access. 14-day free trial. By joining you agree to our <a href="/policies">Policies</a>.</p>
        </section>
        <p className="cells-more"><a href="/how-it-works">How it works</a><span aria-hidden="true">·</span><a href="/faq">FAQs</a><span aria-hidden="true">·</span><a href="/about">About us</a><span aria-hidden="true">·</span><a href="/policies">Policies</a></p>
      </main>
    </div>
  );
}
