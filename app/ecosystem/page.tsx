import type { Metadata, Viewport } from 'next';
import { indexable, site, siteUrl } from '../../lib/aimp/site-config';
import { InfoShell } from '../cells/info-shell';
import { EcosystemDiagram } from './ecosystem-diagram';
import { AGENTS, EXTRAS } from '../cells/content';

// The ecosystem: every agent, what it does, who it hands work to, and how it all sits on the client's own business
// data. Agent list: app/cells/content.ts (InsertAgentic-Pro, 20 Dec 2026).
export const metadata: Metadata = {
  title: `Ecosystem · ${site.name}`,
  description: `How the thirteen ${site.name} AI employees connect to each other and to your business, with you approving every step.`,
  alternates: siteUrl() ? { canonical: siteUrl('/ecosystem') } : undefined,
  robots: indexable ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#05070e' };

const FLOWS = [
  { title: 'Enquiry to booking', body: 'Sales replies to messages, qualifies the lead, books the appointment, drafts the quote and follows up. The Receptionist, for phone calls, is coming soon.' },
  { title: 'Booking to paid', body: 'Job Manager runs the job from start to finish: quote, invoice and chasing overdue payments. Integration & Migration keeps your connections working.' },
  { title: 'Getting found', body: 'Social creates and posts your content once you approve. Marketing runs campaigns and landing pages and asks for reviews, with Facebook and Instagram ads coming soon. New enquiries land in one inbox for Sales.' },
  { title: 'Your books', body: 'On Pro, the Bookkeeper matches bank lines, turns receipts into bills and prepares payment batches, month-end and BAS figures. You approve every step.' },
  { title: 'Your team', body: 'On Pro, Recruitment finds the right person and hands them to Payroll & People, which runs rosters, timesheets, leave and pay-run checks. You approve and pay.' },
  { title: 'Your industry', body: 'Niche Operations handles attendance, class timetables and members who stop coming, for gyms and similar businesses.' },
  { title: 'Something the app doesn’t do', body: 'On Pro, describe it and the Software Engineering agent builds it as a custom tool for you to preview and publish.' },
  { title: 'One team lead', body: 'Optimisation reads your records and reports what’s slipping to the Growth Manager, which sets priorities and sends each fix to the right agent.' },
];
const BUSINESS = ['Services and prices', 'Customers', 'Jobs and bookings', 'Quotes and invoices', 'Calendar', 'Payment records'];

export default function EcosystemPage() {
  return (
    <InfoShell closing="Thirteen AI employees. One team behind your business." current="/ecosystem">
      <section className="cells-sec cells-intro cells-bare" data-chapter="" aria-labelledby="eco-h1">
        <p className="cells-label">Ecosystem</p>
        <h1 id="eco-h1">Thirteen AI employees. One connected team.</h1>
        <p className="cells-body">Every agent works from the same picture of your business. They hand work to each other, so nothing falls between the cracks, and nothing reaches a customer until you approve it.</p>
      </section>

      <section className="cells-sec" data-chapter="" aria-labelledby="eco-h-map">
        <p className="cells-label">How it fits together</p>
        <h2 id="eco-h-map">Your business at the centre.</h2>
        <EcosystemDiagram siteName={site.name} />
      </section>

      <section className="cells-sec" data-chapter="" aria-labelledby="eco-h-flows">
        <p className="cells-label">How work moves</p>
        <h2 id="eco-h-flows">From first enquiry to money in the bank.</h2>
        <ol className="cells-check">
          {FLOWS.map((f) => <li key={f.title}><span><b>{f.title}.</b> {f.body}</span></li>)}
        </ol>
      </section>

      <section className="cells-sec" data-chapter="" aria-labelledby="eco-h-team">
        <p className="cells-label">The team</p>
        <h2 id="eco-h-team">Who does what, and who they work with.</h2>
        <ul className="cells-cards cells-cards-3">
          {AGENTS.map((a) => (
            <li key={a.id} className="cells-card">
              <b>{a.title}</b>
              <span>{a.body}</span>
              <span className="eco-with">Works with: {a.with.join(', ')}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="cells-sec" data-chapter="" aria-labelledby="eco-h-extras">
        <p className="cells-label">Also in the app</p>
        <h2 id="eco-h-extras">Everything your team works with.</h2>
        <ul className="cells-cards cells-cards-3">
          {EXTRAS.map((x) => (
            <li key={x.title} className="cells-card">
              <b>{x.title}</b>
              <span>{x.body}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="cells-sec" data-chapter="" aria-labelledby="eco-h-data">
        <p className="cells-label">Your business</p>
        <h2 id="eco-h-data">One source of truth.</h2>
        <p className="cells-body">Every agent uses the same facts you’ve confirmed, so prices are never made up and anything not measured shows “Not measured yet”.</p>
        <ul className="eco-chips">
          {BUSINESS.map((b) => <li key={b}>{b}</li>)}
        </ul>
      </section>
    </InfoShell>
  );
}
