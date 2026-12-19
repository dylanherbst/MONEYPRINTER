'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';

export type PickerPlan = {
  id: string; title: string; price: string; amount: number; audience: string; body: string;
  tier: number; popular?: boolean; perDay: string; href: string;
};

const day = (offset: number) =>
  new Date(Date.now() + offset * 86400000).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });

/**
 * The plans, one at a time, Growth picked first. A switcher (tap or swipe) changes plan;
 * the card leads with what today costs (nothing), shows how many of the agents you get, a short trial timeline
 * with real dates, and a button that stays in reach while you scroll the plans.
 */
export function PlanPicker({ plans, features, trialDays, headingTag: H = 'h3' }: { plans: PickerPlan[]; features: string[]; trialDays: number; headingTag?: 'h2' | 'h3' }) {
  const start = Math.max(0, plans.findIndex((p) => p.popular));
  const [i, setI] = useState(start);
  const p = plans[i];
  const top = plans[plans.length - 1];
  const touch = useRef<number | null>(null);
  const go = (n: number) => setI((n + plans.length) % plans.length);
  // The first-charge date depends on today, so it is filled in by the visitor's browser (pages are built ahead of time).
  const [due, setDue] = useState(`Day ${trialDays + 1}`);
  useEffect(() => setDue(day(trialDays)), [trialDays]);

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

  const missing = features.length - p.tier;

  return (
    <div className="pm">
      <div className="pm-switch" role="tablist" aria-label="Choose a plan" onKeyDown={onKey}>
        {plans.map((x, n) => (
          <button key={x.id} type="button" role="tab" id={`pm-tab-${x.id}`} aria-selected={n === i} aria-controls="pm-card"
            tabIndex={n === i ? 0 : -1} className={n === i ? 'is-on' : ''} onClick={() => setI(n)}>
            {x.title}
            {x.popular && <span className="pm-pop">Popular</span>}
          </button>
        ))}
      </div>

      <div id="pm-card" key={p.id} role="tabpanel" aria-labelledby={`pm-tab-${p.id}`}
        className={`pm-card${p.popular ? ' is-popular' : ''}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="pm-head">
          <div>
            <H className="pm-name">{p.title}</H>
            <p className="pm-for">{p.audience}</p>
          </div>
          {p.popular && <span className="pm-badge">Most chosen</span>}
        </div>

        <div className="pm-today">
          <span>Today</span>
          <b>A$0</b>
          <span className="pm-then">then {p.price}/month + GST</span>
        </div>
        <p className="pm-day">That&rsquo;s {p.perDay} a day after your free week</p>

        <div className="pm-meter" aria-label={`${p.tier} of ${features.length} agents included`}>
          <div className="pm-meter-top"><b>{p.tier} of {features.length} agents</b><span>{p.body}</span></div>
          <div className="pm-dots" aria-hidden="true">
            {features.map((f, n) => <i key={f} className={n < p.tier ? 'on' : ''} />)}
          </div>
        </div>

        <ul className="pm-list">
          {features.slice(0, p.tier).map((f) => <li key={f}>{f.split(':')[0]}</li>)}
        </ul>
        {missing > 0 && (
          <button type="button" className="pm-up" onClick={() => setI(plans.length - 1)}>
            +{missing} more agent{missing > 1 ? 's' : ''} on {top.title}, from {top.price}/month
          </button>
        )}

        <ol className="pm-steps" aria-label="How your free week works">
          <li><b>Today</b><span>Full access to your {p.title} team. You pay nothing.</span></li>
          <li><b>Any time this week</b><span>Cancel in two taps and you&rsquo;re never charged.</span></li>
          <li><b>{due}</b><span>Your first {p.price} + GST charge, only if you keep it.</span></li>
        </ol>
      </div>

      <div className="pm-bar">
        <a className="pm-cta" href={p.href}>Start my free week on {p.title}</a>
        <p>No charge today · cancel any time · {p.price}/month + GST after {trialDays} days</p>
      </div>
    </div>
  );
}
