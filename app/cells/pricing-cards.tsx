import { PLANS, PLAN_FEATURES, PRICES_NOTE, TRIAL_DAYS, perDay } from './content';
import { PlanPicker } from './plan-picker';

/**
 * The plans as one card at a time (PlanPicker): Growth picked first, "A$0 today" up front, an agents meter,
 * a free-week timeline with the real first-charge date, and one clear trial button. Two columns on wide screens.
 * `href(planId)` says where each plan's button goes; `headingTag` keeps the page's heading order.
 */
export function PricingCards({ href, headingTag: H = 'h3' }: { href: (planId: string) => string; headingTag?: 'h2' | 'h3' }) {
  return (
    <div className="plans">
      {/* One plan at a time on every screen size (PlanPicker); two columns on wide screens. */}
      <PlanPicker trialDays={TRIAL_DAYS} features={PLAN_FEATURES} headingTag={H}
        plans={PLANS.map((p) => ({ id: p.id, title: p.title, price: p.price, amount: p.amount, audience: p.audience, body: p.body,
          tier: p.tier, popular: p.popular, perDay: perDay(p.amount), href: href(p.id) }))} />
      <p className="plans-note">{PRICES_NOTE}</p>
    </div>
  );
}
