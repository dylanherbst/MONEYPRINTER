import { site } from '../../lib/aimp/site-config';
import { fontVars } from '../plant-lab/fonts';
import { CellsStage } from './cells-stage';
import { CTA, SIGNUP } from './content';
import { OfferNote } from './offer';
import { EcosystemSection } from '@/components/ecosystem-3d/EcosystemSection';
import { HeroTree } from '@/components/hero-tree/HeroTree';
import { SiteHeader } from './site-header';
import { ToneToggle } from '@/components/hero-tree/ToneToggle';
import './cells.css';

/** The home page body. `tone` picks the V2 hero: the dark night forest or the light morning one with the purple tree. */
export function HomeContent({ tone = 'dark', tuneByDefault }: { tone?: 'dark' | 'light'; tuneByDefault: boolean }) {
  return (
    <div className={`cells ${fontVars}`} data-tone={tone}>
      {/* Background test: the hero forest, blurred, stays fixed behind the whole page; the cells' page colour is see-through. */}
      <div className="v2-backdrop" data-tone={tone} aria-hidden="true"><div className="v2-backdrop-img" /><div className="v2-backdrop-sharp" /></div>
      <CellsStage tuneByDefault={tuneByDefault} tone={tone} />

      <SiteHeader current="/" end={<ToneToggle initial={tone} />} />

      <main data-formations="tree,helix,logo,logo-solid">
        {/* V2: the forest hero with the interactive tree (components/hero-tree). Text and buttons stay outside WebGL. */}
        <section className="cells-ch cells-ch-hero v2-hero" data-tone={tone} data-chapter="tree" aria-labelledby="cells-h1">
          <HeroTree tone={tone} />
          <div className="cells-copy v2-copy">
            <p className="cells-kicker"><span className="cells-dot" aria-hidden="true" />{site.name}: {site.descriptor}</p>
            <h1 id="cells-h1">Build your Agentic Ecosystem Today</h1>
            <p className="cells-lede">A team of AI agents that answer enquiries, quote, chase payments and find where your business is losing money. Built for sole traders and small businesses.</p>
            <div className="cells-actions">
              <a className="cells-btn" href={SIGNUP}>{CTA}<span className="cells-go" aria-hidden="true">→</span></a>
              {/* How it works hidden: <a className="cells-link" href="/how-it-works">See how it works</a> */}
            </div>
            <OfferNote />
          </div>
        </section>
        <section className="v2-band" data-tone={tone} aria-labelledby="cells-points-h">
          <div className="cells-points">
            <p className="cells-label" id="cells-points-h">A smarter way to grow your business</p>
            <ul>
              <li><b>13 AI agents</b><span>Receptionist, Sales, Job Manager, Social, Marketing, Payroll and more, led by a Growth Manager.</span></li>
              <li><b>1 platform</b><span>Your prices, jobs, quotes and approvals in one place.</span></li>
              <li><b>Less admin</b><span>Your AI team drafts the work and you approve it, so you spend more time with customers.</span></li>
            </ul>
            <p className="cells-source">You approve everything before it goes out. Results are not guaranteed.</p>
          </div>
        </section>


        {/* The helix chapter: the cells hold the DNA strand here and become the logo by the Getting paid heading.
            The layered 3D ecosystem (components/ecosystem-3d); the circular map stays on /ecosystem. */}
        <section className="cells-pain cells-eco" id="ecosystem" data-chapter="helix" data-logo="" aria-labelledby="cells-h-eco">
          <div className="cells-copy">
            <p className="cells-label">Your AI team</p>
            <h2 id="cells-h-eco">Thirteen AI employees. One connected team.</h2>
          </div>
          <div className="cells-eco3d">
            <EcosystemSection tone={tone} />
          </div>
          <a className="cells-link" href="/ecosystem">See the full ecosystem</a>
        </section>
        {/* Social and the Growth Engine (from the app, 20 Dec 2026): what gets posted, how it's checked, and what each post brought in. */}
        <section className="v2-band v2-band-social" data-tone={tone} aria-labelledby="cells-h-social">
          <div className="cells-points cells-points-4">
            <p className="cells-label">Social that brings in work</p>
            <h2 id="cells-h-social">Posts that show what they brought in.</h2>
            <ul>
              <li><b>Made in your brand</b><span>Your Social agent makes posts, carousels, Stories and branded Reels with a voiceover, from your logo, colours and photos.</span></li>
              <li><b>Checked, then posted</b><span>Every post is checked before you approve it, then goes to Instagram and Facebook, with AI-made posts labelled.</span></li>
              <li><b>A Growth Engine</b><span>Real views and engagement per post, simple tests between versions, and what worked turned into new posts.</span></li>
              <li><b>Enquiries and sales per post</b><span>Each post gets its own tracked link and DM keyword, so you see which posts bring enquiries, bookings and sales.</span></li>
            </ul>
            <p className="cells-source">Marketing turns your best posts into ad drafts you start yourself, and the weekly report covers your posts. The Growth Manager uses the results to plan what&rsquo;s next. Numbers you don&rsquo;t have yet show as &ldquo;Not measured yet&rdquo;.</p>
          </div>
        </section>

        <section className="cells-ch cells-ch-split" data-chapter="ring" aria-labelledby="cells-h-paid">
          <div className="cells-copy">
            <p className="cells-label">From enquiry to paid</p>
            <h2 id="cells-h-paid">Turn more enquiries into paying customers.</h2>
          </div>
          <div className="cells-copy cells-copy-low">
            <p>From the first message to the quote and the payment, your AI team keeps every job moving with the tools you already use.</p>
          </div>
        </section>

        <section className="cells-ch cells-ch-split cells-ch-final" data-chapter="galaxy" aria-labelledby="cells-h-final">
          <div className="cells-copy">
            <h2 id="cells-h-final">Your business deserves a team behind it.</h2>
          </div>
          <div className="cells-copy cells-copy-low">
            <a className="cells-btn" href={SIGNUP}>{CTA}<span className="cells-go" aria-hidden="true">→</span></a>
            <p className="cells-more">{/* How it works hidden: <a href="/how-it-works">How it works</a><span aria-hidden="true">·</span> */}<a href="/faq">FAQs</a><span aria-hidden="true">·</span><a href="/about">About us</a><span aria-hidden="true">·</span><a href="/policies">Policies</a></p>
          </div>
        </section>

      </main>
    </div>
  );
}
