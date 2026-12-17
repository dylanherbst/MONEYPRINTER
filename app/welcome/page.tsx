import type { Metadata, Viewport } from 'next';
import { site } from '../../lib/aimp/site-config';
import { InfoShell } from '../cells/info-shell';

// Where Stripe sends customers after checkout (set as each Payment Link's "after payment" page).
export const metadata: Metadata = {
  title: `Welcome · ${site.name}`,
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#05070e' };

export default function WelcomePage() {
  return (
    <InfoShell current="/signup">
      <section className="cells-sec cells-intro" aria-labelledby="welcome-h1">
        <p className="cells-label">You&apos;re in</p>
        <h1 id="welcome-h1">Welcome to your ecosystem.</h1>
        <p className="cells-body">
          Your payment is through and your receipt is on its way to your email. Now create your account with the same
          email you paid with, and your Agentic AI team is ready. You can cancel any time.
        </p>
        {site.appUrl && <p><a className="cells-btn" href={`${site.appUrl}/#signup`}>Create your account<span className="cells-go" aria-hidden="true">→</span></a></p>}
      </section>
    </InfoShell>
  );
}
