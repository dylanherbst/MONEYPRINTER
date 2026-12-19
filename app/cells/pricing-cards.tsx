import { PLANS, PLAN_FEATURES, PRICES_NOTE, TRIAL_DAYS, perDay } from './content';
import { PlanPicker } from './plan-picker';
import { PlanMore } from './plan-more';

/**
 * The three plans, laid out the way three-tier subscriptions convert best: the middle plan is the recommended
 * one (raised, labelled, strongest button); every card lists the same features so the step up is obvious;
 * the price is large with a per-day figure; each card has its own button; the safety net sits right under them.
 * Cards stay short: the full feature list opens with "See what’s included" (all three open together).
 * `href(planId)` says where each plan's button goes.
 */
export function PricingCards({ href, headingTag: H = 'h3' }: { href: (planId: string) => string; headingTag?: 'h2' | 'h3' }) {
  return (
    <div className="plans">
      {/* Phones: one plan at a time (PlanPicker). Wider screens: the three cards side by side. */}
      <PlanPicker trialDays={TRIAL_DAYS} features={PLAN_FEATURES}
        plans={PLANS.map((p) => ({ id: p.id, title: p.title, price: p.price, amount: p.amount, audience: p.audience, body: p.body,
          tier: p.tier, popular: p.popular, perDay: perDay(p.amount), href: href(p.id) }))} />
      <ul className="plans-grid">
        {PLANS.map((p) => (
          <li key={p.id} className={`plan${p.popular ? ' is-popular' : ''}`}>
            {p.popular && <span className="plan-badge">Most popular</span>}
            <H className="plan-name">{p.title}</H>
            <p className="plan-for">{p.audience}</p>
            <p className="plan-price"><b>{p.price}</b><span>/month + GST</span></p>
            <p className="plan-day">That&rsquo;s {perDay(p.amount)} a day</p>
            <a className={`plan-cta${p.popular ? ' is-primary' : ''}`} href={href(p.id)}>Try {p.title} free for 7 days</a>
            <p className="plan-body">{p.body}</p>
            <PlanMore summary={`See what’s included (${p.tier} of ${PLAN_FEATURES.length} agents)`}>
              <ul className="plan-features">
                {PLAN_FEATURES.map((f, i) => (
                  <li key={f} className={i < p.tier ? 'is-in' : 'is-out'}>
                    <span className="sr-only">{i < p.tier ? 'Included: ' : 'Not included: '}</span>{f}
                  </li>
                ))}
              </ul>
            </PlanMore>
          </li>
        ))}
      </ul>
      <ul className="plans-safety" aria-label="What every plan includes">
        <li>7 days free, then billed monthly</li>
        <li>Cancel in two taps</li>
        <li>Nothing goes out until you approve it</li>
      </ul>
      <p className="plans-note">{PRICES_NOTE}</p>
    </div>
  );
}
