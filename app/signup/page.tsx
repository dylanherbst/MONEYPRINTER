import type { Metadata, Viewport } from 'next';
import { indexable, site, siteUrl } from '../../lib/aimp/site-config';
import { fontVars } from '../plant-lab/fonts';
import { APP_READY, CTA, HAS_CHECKOUT, SIGNUP_TARGET, checkoutHref } from '../cells/content';
import { EarlyAccessForm } from './early-access-form';
import { SiteHeader } from '../cells/site-header';
import { ToneRoot } from '../cells/tone-root';
import { PricingCards } from '../cells/pricing-cards';
import { PageGlow } from '../cells/page-glow';
import { ToneToggle } from '@/components/hero-tree/ToneToggle';
import '../cells/cells.css';

// The sign-up page: pick a plan and check out with Stripe (14-day free trial). Below the plans, anyone not ready to
// choose can leave their email. Once the app is live, the button opens its onboarding instead.
export const metadata: Metadata = {
  title: `Create your ecosystem · ${site.name}`,
  description: `Choose a plan and create your ${site.name} ecosystem: your Agentic AI team, with a 14-day free trial.`,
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
        <h1>Create your ecosystem</h1>
        <section className="cells-prices" aria-label="Plans">
          <PricingCards href={(id) => checkoutHref(id, `?plan=${id}#join`)} headingTag="h2" />
        </section>
        <section className="cells-close" id="join" aria-labelledby="signup-line">
          <h2 id="signup-line">{APP_READY ? 'Answer three quick questions and meet your team before you pay anything.'
            : HAS_CHECKOUT ? 'Not sure which plan? Leave your email and we’ll help you choose.'
            : 'Leave your email and we’ll set up your ecosystem with you.'}</h2>
          {APP_READY
            ? <a className="cells-btn" href={SIGNUP_TARGET}>{CTA}<span className="cells-go" aria-hidden="true">→</span></a>
            : <EarlyAccessForm />}
          <p className="cells-note">14-day free trial, a reminder before your first charge, cancel any time. By continuing you agree to our <a href="/policies">Policies</a>.</p>
        </section>
        <p className="cells-more"><a href="/how-it-works">How it works</a><span aria-hidden="true">·</span><a href="/faq">FAQs</a><span aria-hidden="true">·</span><a href="/about">About us</a><span aria-hidden="true">·</span><a href="/policies">Policies</a></p>
      </main>
    </div>
  );
}
