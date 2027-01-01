'use client';

import { useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { OFFER, offerPrice, withOffer } from './content';
import { useOfferLive } from './offer';

export type PickerPlan = {
  id: string; title: string; price: string; amount: number; audience: string; body: string;
  tier: number; popular?: boolean; href: string;
};

/**
 * The plans, one at a time, Growth picked first. A switcher (tap or swipe) changes plan;
 * the card leads with what today costs (nothing), shows how many of the agents you get, and a button that stays in reach while you scroll the plans.
 */
export function PlanPicker({ plans, features, trialDays, headingTag: H = 'h3' }: { plans: PickerPlan[]; features: string[]; trialDays: number; headingTag?: 'h2' | 'h3' }) {
  const start = Math.max(0, plans.findIndex((p) => p.popular));
  const [i, setI] = useState(start);
  const p = plans[i];
  const top = plans[plans.length - 1];
  const touch = useRef<number | null>(null);
  const go = (n: number) => setI((n + plans.length) % plans.length);
  // New Year offer: half price for the first months, with the code already applied at checkout.
  const offer = useOfferLive();
  const link = (x: PickerPlan) => (offer ? withOffer(x.href) : x.href);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
  };
  const onTouchStart = (e: TouchEvent) => { touch.current = e.touches[0].clientX; };
  const onTouchEnd = (e: TouchEvent) => {
    if (touch.current === null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
    touch.current = null;
  };

  // One plan's card. On phones only the chosen plan shows (under the switcher); on desktop all three sit side by side,
  // the same size, with the chosen one moved to the middle and brought forward.
  const card = (x: PickerPlan, n: number, wide: boolean) => {
    const on = n === i;
    const missing = features.length - x.tier;
    return (
      <div key={x.id} id={wide ? undefined : 'pm-card'} role={wide ? undefined : 'tabpanel'} aria-labelledby={wide ? undefined : `pm-tab-${x.id}`}
        className={`pm-card${x.popular ? ' is-popular' : ''}${wide ? (on ? ' is-chosen' : ' is-dim') : ''}`}
        data-plan={x.id}
        data-slot={wide ? ['mid', 'right', 'left'][(n - i + plans.length) % plans.length] : undefined}
        onTouchStart={wide ? undefined : onTouchStart} onTouchEnd={wide ? undefined : onTouchEnd}>
        {wide && !on && (
          <button type="button" className="pm-pick" onClick={() => setI(n)} aria-label={`Choose ${x.title}, ${x.price} a month after the free week`} />
        )}
        <div className="pm-head">
          <div>
            <H className="pm-name">{x.title}</H>
            <p className="pm-for">{x.audience}</p>
          </div>
          {x.popular && <span className="pm-badge">Best for growing businesses</span>}
          {x.tier === features.length && <span className="pm-badge pm-badge-full">Full team</span>}
        </div>

        <div className="pm-today">
          <span>Today</span>
          <b>A$0</b>
          {offer ? (
            <span className="pm-then">then <s>{x.price}</s> <strong>{offerPrice(x.amount)}</strong>/month + GST for {OFFER.months} months</span>
          ) : <span className="pm-then">then {x.price}/month + GST</span>}
        </div>

        <div className="pm-meter" aria-label={`${x.tier} of ${features.length} agents included`}>
          <div className="pm-meter-top"><b>{x.tier} of {features.length} agents</b><span>{x.body}</span></div>
          <div className="pm-dots" aria-hidden="true">
            {features.map((f, k) => <i key={f} className={k < x.tier ? 'on' : ''} />)}
          </div>
        </div>

        <ul className="pm-list">
          {features.slice(0, x.tier).map((f) => <li key={f}>{f.split(':')[0]}{f.endsWith('coming soon)') ? ` ${f.slice(f.lastIndexOf('('))}` : ''}</li>)}
        </ul>
        {missing > 0 && !wide && (
          <button type="button" className="pm-up" onClick={() => setI(plans.length - 1)}>
            +{missing} more agent{missing > 1 ? 's' : ''} on {top.title}, from {top.price}/month
          </button>
        )}

        {wide && (on
          ? <a className="pm-cta" href={link(x)}>Start my free week on {x.title}</a>
          : <span className="pm-cta pm-cta-ghost" aria-hidden="true">Choose {x.title}</span>)}
      </div>
    );
  };

  return (
    <div className="pm">
      <div className="pm-phone">
        <div className="pm-switch" role="tablist" aria-label="Choose a plan" onKeyDown={onKey}>
          {plans.map((x, n) => (
            <button key={x.id} type="button" role="tab" id={`pm-tab-${x.id}`} data-plan={x.id} aria-selected={n === i} aria-controls="pm-card"
              tabIndex={n === i ? 0 : -1} className={n === i ? 'is-on' : ''} onClick={() => setI(n)}>
              {x.title}
            </button>
          ))}
        </div>

        {card(p, i, false)}

        <div className="pm-bar" data-plan={p.id}>
          <a className="pm-cta" href={link(p)}>Start my free week on {p.title}</a>
          <p>No charge today · cancel any time · {offer ? `${offerPrice(p.amount)}/month + GST for ${OFFER.months} months` : `${p.price}/month + GST`} after {trialDays} days</p>
        </div>
      </div>

      <div className="pm-desk">
        <div className="pm-row">{plans.map((x, n) => card(x, n, true))}</div>
      </div>
    </div>
  );
}
