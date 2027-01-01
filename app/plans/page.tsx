import type { Metadata, Viewport } from 'next';
import { indexable, site, siteUrl } from '../../lib/aimp/site-config';
import { InfoShell } from '../cells/info-shell';
import { OfferNote } from '../cells/offer';
import { PricingCards } from '../cells/pricing-cards';
import { TRIAL_DAYS, checkoutHref } from '../cells/content';

export const metadata: Metadata = {
  title: `Plans · ${site.name}`,
  description: `${site.name} plans: Starter, Growth and Pro. Every plan starts with a ${TRIAL_DAYS}-day free trial. Prices in AUD plus GST.`,
  alternates: siteUrl() ? { canonical: siteUrl('/plans') } : undefined,
  robots: indexable ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#05070e' };

export default function PlansPage() {
  return (
    <InfoShell current="/plans">
      <section className="cells-sec cells-intro cells-bare plans-page" data-chapter="" aria-labelledby="plans-h1">
        <p className="cells-label">Plans</p>
        <h1 id="plans-h1">Try your Agentic AI team free for {TRIAL_DAYS} days.</h1>
        <p className="cells-body">Pick a plan, use the whole team for a week, and only pay if you keep it.</p>
        <OfferNote />
        <PricingCards href={(id) => checkoutHref(id, `/signup?plan=${id}#join`)} headingTag="h2" />
      </section>
    </InfoShell>
  );
}
