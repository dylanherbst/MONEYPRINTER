'use client';

import type { ReactNode, SyntheticEvent } from 'react';

/** "See what's included" on a plan card. Opening or closing one opens or closes all three, so plans stay easy to compare. */
export function PlanMore({ summary, children }: { summary: string; children: ReactNode }) {
  const sync = (e: SyntheticEvent<HTMLDetailsElement>) => {
    const open = e.currentTarget.open;
    document.querySelectorAll<HTMLDetailsElement>('details.plan-more').forEach((d) => { if (d.open !== open) d.open = open; });
  };
  return (
    <details className="plan-more" onToggle={sync}>
      <summary><span className="plan-more-open">{summary}</span><span className="plan-more-close">Show less</span></summary>
      {children}
    </details>
  );
}
