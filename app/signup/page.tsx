import type { Metadata, Viewport } from 'next';
import { indexable, site, siteUrl } from '../../lib/aimp/site-config';
import { fontVars } from '../plant-lab/fonts';
import { APP_READY, HAS_CHECKOUT, SIGNUP_TARGET, checkoutHref } from '../cells/content';
import { EarlyAccessForm } from './early-access-form';
import { SiteHeader } from '../cells/site-header';
import { ToneRoot } from '../cells/tone-root';
import { PricingCards } from '../cells/pricing-cards';
import { PageGlow } from '../cells/page-glow';
import { ToneToggle } from '@/components/hero-tree/ToneToggle';
import '../cells/cells.css';

// The sign-up page: pick a plan and pay with Stripe (plus GST). After paying, Stripe sends the buyer to the app to create
// their account with the same email. Below the plans: a way back in for buyers, and an email form for anyone not ready.
export const metadata: Metadata = {
  title: `Create your ecosystem · ${site.name}`,
  description: `Choose a plan and create your ${site.name} ecosystem: your Agentic AI team.`,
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
          {APP_READY && HAS_CHECKOUT && <>
            <h2 id="signup-line">Already chose a plan? Create your account with the same email you paid with.</h2>
            <a className="cells-btn" href={SIGNUP_TARGET}>Create your account<span className="cells-go" aria-hidden="true">→</span></a>
          </>}
          <h2 id={APP_READY && HAS_CHECKOUT ? undefined : 'signup-line'}>{HAS_CHECKOUT ? 'Not sure which plan? Leave your email and we’ll help you choose.'
            : 'Leave your email and we’ll set up your ecosystem with you.'}</h2>
          <EarlyAccessForm />
          <p className="cells-note">Every plan starts with a 7-day free trial: nothing is charged until day 8. Then billed monthly, plus GST, cancel any time. By continuing you agree to our <a href="/policies">Policies</a>.</p>
        </section>
        <p className="cells-more">{/* How it works hidden: <a href="/how-it-works">How it works</a><span aria-hidden="true">·</span> */}<a href="/faq">FAQs</a><span aria-hidden="true">·</span><a href="/about">About us</a><span aria-hidden="true">·</span><a href="/policies">Policies</a></p>
      </main>
    </div>
  );
}
