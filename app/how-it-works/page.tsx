import type { Metadata, Viewport } from 'next';
import { redirect } from 'next/navigation';
import { indexable, site, siteUrl } from '../../lib/aimp/site-config';
import { InfoShell } from '../cells/info-shell';
import { PricingCards } from '../cells/pricing-cards';
import { AGENTS, EXTRAS, ROUTES, SIGNUP, STEPS, checkoutHref } from '../cells/content';

export const metadata: Metadata = {
  title: `How it works · ${site.name}`,
  description: 'Thirteen AI agents led by a Growth Manager: answer messages, qualify leads, quote, invoice and find what’s slipping. You approve everything. Plans from A$249/month.',
  alternates: siteUrl() ? { canonical: siteUrl('/how-it-works') } : undefined,
  robots: indexable ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#05070e' };

const ComingSoon = () => <em className="cells-tag">Coming soon</em>;

/** How it works is hidden for now: visitors are sent to the home page. Set to false to show the page again. */
const HIDDEN = true;

export default function HowItWorksPage() {
  if (HIDDEN) redirect('/');
  return (
    <InfoShell closing="More time for your customers. Less time chasing admin." current="/how-it-works">
      <section className="cells-sec cells-intro" data-chapter="" aria-labelledby="how-h1">
        <p className="cells-label">How it works</p>
        <h1 id="how-h1">Your Agentic AI team.</h1>
        <p className="cells-body">AI agents that answer enquiries, quote, chase payments and find where your business is losing money. You approve everything before it goes out.</p>
      </section>

      <section className="cells-sec" data-chapter="" aria-labelledby="cells-h-routes">
        <p className="cells-label">What it handles today</p>
        <h2 id="cells-h-routes">Reply faster, get paid sooner, stop losing money.</h2>
        <ul className="cells-cards cells-cards-3">
          {ROUTES.map((r) => (
            <li key={r.title}>
              <a href={SIGNUP} className="cells-card cells-card-link">
                <b>{r.title}</b>
                <span>{r.body}</span>
                <span className="cells-card-go" aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="cells-sec" data-chapter="" aria-labelledby="cells-h-steps">
        <p className="cells-label">From enquiry to paid</p>
        <h2 id="cells-h-steps">Five steps. You approve every one.</h2>
        <ol className="cells-check">
          {STEPS.map((s) => <li key={s.title}><span><b>{s.title}.</b> {s.body}</span></li>)}
        </ol>
      </section>

      <section className="cells-sec" data-chapter="" id="what-you-get" aria-labelledby="cells-h-output">
        <p className="cells-label">Meet the team</p>
        <h2 id="cells-h-output">Thirteen agents, one team, working from your real prices and records.</h2>
        <ul className="cells-cards cells-cards-3">
          {AGENTS.map((a) => (
            <li key={a.id} className="cells-card"><b>{a.title}</b><span>{a.body}</span></li>
          ))}
        </ul>
      </section>

      <section className="cells-sec" data-chapter="" id="also" aria-labelledby="cells-h-also">
        <p className="cells-label">Also in the app</p>
        <h2 id="cells-h-also">Everything around your team, in one place.</h2>
        <ul className="cells-cards cells-cards-3">
          {EXTRAS.map((x) => (
            <li key={x.title} className="cells-card"><b>{x.title}</b><span>{x.body}</span></li>
          ))}
        </ul>
      </section>

      <section className="cells-sec" data-chapter="" id="pricing" aria-labelledby="cells-h-pricing">
        <p className="cells-label">Pricing</p>
        <h2 id="cells-h-pricing">Simple monthly plans.</h2>
        <PricingCards href={(id) => checkoutHref(id, `/signup?plan=${id}#join`)} />
      </section>
    </InfoShell>
  );
}
