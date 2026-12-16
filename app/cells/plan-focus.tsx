'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type Plan = { id: string; title: string; price: string; audience: string; body: string; tier: number; popular?: boolean; perDay: string };

/**
 * "Choose <plan>": lifts the chosen card out of the grid, glides it to the centre of the screen and opens it up
 * (full feature list, checkout button), while everything behind it blurs. Close with the button, Esc or a click
 * outside. Without JavaScript the button is a plain link to the checkout.
 */
export function PlanFocus({ plan, href, features }: { plan: Plan; href: string; features: string[] }) {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const trigger = useRef<HTMLAnchorElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const from = useRef<DOMRect | null>(null);

  const show = (e: React.MouseEvent) => {
    e.preventDefault();
    from.current = trigger.current?.closest('.plan')?.getBoundingClientRect() ?? null;
    setHost(trigger.current?.closest<HTMLElement>('.cells') ?? document.body);
    setOpen(true);
  };
  const hide = () => setOpen(false);

  // Glide from the card's place in the grid to the centre (skipped when reduced motion is on).
  useLayoutEffect(() => {
    const el = panel.current;
    const r = from.current;
    if (!open || !el || !r || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = el.getBoundingClientRect();
    const dx = r.left + r.width / 2 - (to.left + to.width / 2);
    const dy = r.top + r.height / 2 - (to.top + to.height / 2);
    const s = Math.min(1, r.width / to.width);
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.6 }, { transform: 'none', opacity: 1 }],
      { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    panel.current?.querySelector<HTMLElement>('.plan-focus-go')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide();
      if (e.key === 'Tab' && panel.current) { // keep focus inside the panel
        const f = panel.current.querySelectorAll<HTMLElement>('a[href], button');
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    addEventListener('keydown', key);
    const btn = trigger.current;
    return () => { document.documentElement.style.overflow = prev; removeEventListener('keydown', key); btn?.focus({ preventScroll: true }); };
  }, [open]);

  return (
    <>
      <a ref={trigger} className={`plan-cta${plan.popular ? ' is-primary' : ''}`} href={href} onClick={show} aria-haspopup="dialog">
        Choose {plan.title}
      </a>
      {open && host && createPortal(
        <div className="plan-focus" onClick={(e) => { if (e.target === e.currentTarget) hide(); }}>
          <div ref={panel} className={`plan plan-focus-card${plan.popular ? ' is-popular' : ''}`} role="dialog" aria-modal="true" aria-labelledby={`plan-focus-${plan.id}`}>
            <button type="button" className="plan-focus-x" onClick={hide} aria-label="Back to all plans">×</button>
            {plan.popular && <span className="plan-badge">Most popular</span>}
            <h2 id={`plan-focus-${plan.id}`} className="plan-name">{plan.title}</h2>
            <p className="plan-for">{plan.audience}</p>
            <p className="plan-price"><b>{plan.price}</b><span>/month</span></p>
            <p className="plan-day">That&rsquo;s {plan.perDay} a day</p>
            <p className="plan-body">{plan.body}</p>
            <ul className="plan-features">
              {features.map((f, i) => (
                <li key={f} className={i < plan.tier ? 'is-in' : 'is-out'}>
                  <span className="sr-only">{i < plan.tier ? 'Included: ' : 'Not included: '}</span>{f}
                </li>
              ))}
            </ul>
            <a className="plan-cta is-primary plan-focus-go" href={href}>Start your 14-day free trial</a>
            <p className="plan-trial">Then {plan.price}/month. A reminder before your first charge, cancel any time.</p>
            <button type="button" className="plan-focus-back" onClick={hide}>Back to all plans</button>
          </div>
        </div>,
        host,
      )}
    </>
  );
}
