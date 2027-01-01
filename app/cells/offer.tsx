'use client';

import { useEffect, useState } from 'react';
import { OFFER, offerLive } from './content';

/** Whether the New Year offer is still open. Pages are built ahead of time, so the visitor's own clock decides after load. */
export function useOfferLive() {
  const [live, setLive] = useState(() => offerLive());
  useEffect(() => {
    setLive(offerLive());
    const ms = Date.parse(OFFER.endsAt) - Date.now();
    if (ms <= 0 || ms > 2 ** 31 - 1) return;
    const t = setTimeout(() => setLive(false), ms);
    return () => clearTimeout(t);
  }, []);
  return live;
}

/** A small line announcing the offer; nothing once it has ended. */
export function OfferNote({ className = '' }: { className?: string }) {
  const live = useOfferLive();
  if (!live) return null;
  return (
    <p className={`offer-note ${className}`.trim()}>
      <b>New Year offer</b>
      <span>{OFFER.percent}% off your first {OFFER.months} months on every plan. Ends {OFFER.endsLabel}.</span>
    </p>
  );
}
