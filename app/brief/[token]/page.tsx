import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InfoShell } from '../../cells/info-shell';
import { briefInvite } from '@/lib/client-briefs';
import { BriefForm } from './brief-form';
import './brief.css';

// A private, invite-only brief. Unknown links show the normal "page not found"; nothing here is indexed.
export const metadata: Metadata = {
  title: 'Your website brief',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
};

export default async function BriefPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!briefInvite(token)) notFound();
  return (
    <InfoShell>
      <section className="cells-sec brief-intro" aria-labelledby="brief-h">
        <p className="cells-label">Your website and logo</p>
        <h1 id="brief-h">Let’s get your website underway.</h1>
        <p>
          We want to create more than a professional-looking website. Our goal is a strong online presence for your
          business that shows the quality of your craftsmanship, builds customer trust and turns more visitors into
          genuine leads and paying customers.
        </p>
        <p className="brief-calm">
          Don’t stress if you don’t have everything yet. Send through as much as you can and we’ll take care of the
          rest together. Your answers are saved on this device as you go.
        </p>
      </section>
      <BriefForm token={token} />
    </InfoShell>
  );
}
