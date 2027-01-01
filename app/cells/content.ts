// Shared copy and links for the public pages (from the InsertAgentic website brief, 24 Nov 2026). Features that are not
// verified yet are labelled "In development" rather than advertised as working.
import { site } from '../../lib/aimp/site-config';

/** The app is live once its address is configured; until then the site offers early access instead of sign-up. */
export const APP_READY = Boolean(site.appUrl);

export const CTA = 'Start your 7-day free trial';
/** Every plan starts with a 7-day free trial (set on the Stripe Payment Links, 19 Dec 2026): card taken at sign-up, first charge on day 8, cancel before then and pay nothing. */
export const TRIAL_DAYS = 7;

/** Stripe Payment Links, one per plan (monthly, plus GST, 7-day free trial; live since 17 Dec 2026, trial added 19 Dec 2026). Not secret.
 *  After paying, Stripe sends the buyer to the app's sign-up, where they create their account with the same email. */
export const PLAN_CHECKOUT: Record<string, string> = {
  starter: 'https://buy.stripe.com/14A00ja1jcQRdhB6oKejK00',
  growth: 'https://buy.stripe.com/14A5kD7Tb2cdcdxcN8ejK01',
  pro: 'https://buy.stripe.com/28E9AT7Tb9EFelF3cyejK02',
};
/** New Year offer (owner decision 1 Jan 2027): 50% off the first 3 paid months on every plan, for sign-ups until 31 Jan 2027.
 *  Stripe: a 50%-off coupon (repeating, 3 months, redeem by 31 Jan) with promotion code NEWYEAR50; the plan buttons prefill it. */
export const OFFER = { code: 'NEWYEAR50', percent: 50, months: 3, endsAt: '2027-01-31T23:59:59+08:00', endsLabel: '31 January' };
/** True while new sign-ups can still get the offer. */
export const offerLive = (now: number = Date.now()) => now < Date.parse(OFFER.endsAt);
/** A plan's discounted monthly price, e.g. 299 -> "A$149.50". */
export const offerPrice = (amount: number) => `A$${(amount * (100 - OFFER.percent) / 100).toFixed(2)}`;
/** Adds the offer's code to a Stripe checkout link, so it's already applied when the page opens. */
export const withOffer = (href: string) => (href.startsWith('https://buy.stripe.com/') ? `${href}${href.includes('?') ? '&' : '?'}prefilled_promo_code=${OFFER.code}` : href);
/** Where a plan's button goes: its Stripe checkout, or `fallback` (the sign-up page) until the link is added. */
export const checkoutHref = (planId: string, fallback: string) => PLAN_CHECKOUT[planId] || fallback;
export const HAS_CHECKOUT = Object.values(PLAN_CHECKOUT).some(Boolean);
/** Every primary button on the public pages leads to the sign-up page first. */
export const SIGNUP = '/signup';
/** Where the sign-up page's button goes once a plan is bought: the app's create-account form, or the early access list. */
export const SIGNUP_TARGET = APP_READY
  ? `${site.appUrl}/#signup`
  : site.earlyAccessUrl || (site.contactEmail ? `mailto:${site.contactEmail}?subject=${encodeURIComponent('InsertAgentic early access')}` : '');
/** Sign in to the app; empty (hidden) until the app is live. */
export const SIGN_IN = APP_READY ? `${site.appUrl}/` : '';

/** The thirteen-agent team, from the InsertAgentic-Pro app (`launch` branch, 20 Dec 2026; Software Engineering and Payroll & People added). The app still marks every agent
 *  provisional, so names and roles may change before launch. `with` lists who each agent hands work to. */
export type Agent = { id: string; title: string; body: string; with: string[] };
export const AGENTS: Agent[] = [
  { id: 'growth', title: 'Growth Manager', body: 'The team lead. Sets priorities, builds your 90-day plan, sends each piece of work to the right specialist and keeps track of results.', with: ['Every agent'] },
  { id: 'receptionist', title: 'Receptionist', body: 'Coming soon. It will answer incoming calls, check your availability, and book, reschedule and cancel appointments. Until then, Sales replies to messages and books from one inbox.', with: ['Sales', 'Job Manager', 'Integration & Migration'] },
  { id: 'sales', title: 'Sales', body: 'Replies to Instagram and Facebook messages, texts and email from one inbox, qualifies leads, drafts quotes and follows up.', with: ['Receptionist', 'Job Manager', 'Marketing', 'Social'] },
  { id: 'marketing', title: 'Marketing', body: 'Plans campaigns, builds landing pages with checkout, sends email newsletters once you approve, turns your best posts into ad drafts, asks for reviews and sends a weekly report that covers your social posts too. Running Facebook and Instagram ads is coming soon.', with: ['Social', 'Sales', 'Niche Operations'] },
  { id: 'social', title: 'Social', body: 'Creates posts, carousels, Stories and branded Reels with a voiceover, all in your brand, checks each one before it goes out, and posts to Instagram and Facebook once you approve. Its Growth Engine shows what each post brought in, from views to enquiries and sales, and turns what worked into new versions.', with: ['Marketing', 'Sales'] },
  { id: 'jobs', title: 'Job Manager', body: 'Runs each job from start to finish: quotes, invoices, chasing overdue payments and memberships.', with: ['Sales', 'Receptionist', 'Integration & Migration', 'Niche Operations'] },
  { id: 'optimise', title: 'Optimisation', body: 'Reads your reports and records only, and can’t change anything. What it finds goes to the Growth Manager.', with: ['Growth Manager', 'Job Manager', 'Integration & Migration'] },
  { id: 'integrations', title: 'Integration & Migration', body: 'Checks your connections and brings your contacts over from a spreadsheet, or your contacts and invoices from Xero if you’re moving off it. It shows a dry run first, imports only after you confirm, and can undo an import.', with: ['Job Manager', 'Receptionist', 'Optimisation'] },
  { id: 'niche', title: 'Niche Operations', body: 'Handles the work specific to your industry, like attendance, class timetables and members who stop coming, for gyms and similar businesses.', with: ['Job Manager', 'Marketing'] },
  { id: 'recruitment', title: 'Recruitment', body: 'Writes job ads with the pay checked against the award, puts them on your careers page and Google, ranks applicants against what the job needs and books interviews. You decide who moves on. On Pro.', with: ['Growth Manager', 'Job Manager', 'Payroll & People'] },
  { id: 'people', title: 'Payroll & People', body: 'Keeps your team paid right: new-starter checklists, rosters, timesheets and leave, pay checked against the minimum wage and award, and every pay run checked before it goes. Your staff get their own app to clock on and off and ask for leave. Pay runs go through Employment Hero, and you approve and pay. On Pro.', with: ['Recruitment', 'Bookkeeper', 'Job Manager'] },
  { id: 'engineer', title: 'Software Engineering', body: 'Builds the tools your business needs that the app doesn’t have yet, like a calculator, tracker, form or dashboard, from a request in plain English. You preview it, ask for changes and publish it when you’re happy. On Pro.', with: ['Growth Manager', 'Integration & Migration'] },
  { id: 'bookkeeper', title: 'Bookkeeper', body: 'Keeps your books up to date: matches bank lines, turns receipts into bills, and prepares payment batches, month-end and BAS figures. You approve every step. It never moves money or lodges anything. On Pro.', with: ['Job Manager', 'Optimisation', 'Integration & Migration', 'Payroll & People'] },
];

/** Features around the agents (InsertAgentic-Pro app, Dec 2026), shown on How it works under "Also in the app". */
export const EXTRAS: { title: string; body: string }[] = [
  { title: 'Business goals', body: 'A live Business Pulse, a 90-day plan, new opportunities to chase and an executive council to help you decide what’s next.' },
  { title: 'One inbox', body: 'Instagram and Facebook messages, texts and email in one place, with replies drafted by your Sales agent.' },
  { title: 'Leads that don’t slip', body: 'Ad and organic leads side by side, win-back messages, referral asks with tracked links, follow-ups and automatic STOP opt-outs.' },
  { title: 'Growth Engine', body: 'Real views and engagement for every post, simple tests between versions, what’s worked so far, next steps based on your results, and enquiries, bookings and sales per post. Numbers you don’t have yet say “Not measured yet”.' },
  { title: 'Marketing tools', body: 'Landing pages and funnels with checkout on your own domain, email sequences and newsletters, a campaign planner and a weekly report that includes your social posts. Facebook and Instagram ads are coming soon.' },
  { title: 'Media Studio', body: 'Your brand kit, high-quality AI pictures with 3–4 options to choose from and change in words, carousels and Stories, and branded Reels with your logo, colours and an Australian voiceover. AI-made posts are labelled.' },
  { title: 'Check before posting', body: 'Every post is checked before you approve it: length, Instagram’s hashtag limit, a clear next step, and any claim your business details don’t back up.' },
  { title: 'Your view, your way', body: 'Switch between Simple, Advanced and Approvals views. Running on autopilot? Approvals view shows just what needs your OK.' },
  { title: 'Team & Payroll', body: 'Your team in one place: new starters, rosters, timesheets, leave and pay runs through Employment Hero. Staff get their own app to clock on and off. On Pro.' },
  { title: 'Hiring', body: 'Job ads with the pay checked against the award, your own careers page, ranked applicants and interview bookings. Hire someone and they move straight into Team & Payroll. On Pro.' },
  { title: 'Accounts', body: 'Bank matching, bills from receipts, payment batches, month-end and BAS figures, all prepared for you to approve. On Pro.' },
  { title: 'Custom tools', body: 'Need something the app doesn’t do? Describe it and the Software Engineering agent builds it, like a calculator, tracker or form, for you to preview and publish. On Pro.' },
  { title: 'Calendars and bookings', body: 'Your availability, bookings and who’s working each day in one calendar, with Google Calendar kept in sync.' },
  { title: 'Approvals and autopilot', body: 'Choose what needs your OK and what can run on its own. One switch pauses your whole AI team.' },
];

/** What the team handles today. */
export const ROUTES = [
  { title: 'Answer every enquiry', body: 'Sales replies to messages from one inbox, qualifies the lead, books the appointment and follows up. Answering phone calls with the Receptionist is coming soon.' },
  { title: 'Quote and get paid', body: 'Job Manager drafts quotes, invoices and payment reminders. Customers accept quotes through a link.' },
  { title: 'Find where you’re losing money', body: 'Optimisation reads your records, spots what’s slipping and tells the Growth Manager, who sends each fix to the right agent.' },
];

/** How it works for the owner. */
export const STEPS = [
  { title: 'A customer enquires', body: 'Sales replies, qualifies the lead, books a time and follows up.' },
  { title: 'The job is booked', body: 'Job Manager drafts the quote from your confirmed prices. The customer accepts through a link.' },
  { title: 'The work is done', body: 'Job Manager drafts the invoice and payment reminders. Stripe and Xero stay in sync.' },
  { title: 'In the background', body: 'Optimisation finds what’s slipping. The Growth Manager sets priorities and hands each fix to the right agent.' },
  { title: 'You approve', body: 'Nothing is sent, booked or charged without your OK.' },
];

/** Plans (prices in AUD per month). Shown on the sign-up page and on How it works. */
export type Plan = { id: string; title: string; price: string; amount: number; audience: string; body: string; tier: number; includes: string[]; popular?: boolean };
export const PLANS: Plan[] = [
  { id: 'starter', title: 'Starter', price: 'A$249', amount: 249, tier: 5, audience: 'For sole traders getting started',
    body: 'Answer every enquiry, quote fast, get paid, bring your contacts over and keep your socials going.', includes: ['Sales', 'Job Manager', 'Optimisation', 'Integration & Migration', 'Social'] },
  { id: 'growth', title: 'Growth', price: 'A$299', amount: 299, tier: 7, popular: true, audience: 'For growing businesses',
    body: 'Run your marketing, with the Receptionist coming soon.', includes: ['Everything in Starter', 'Marketing', 'Receptionist (coming soon)'] },
  { id: 'pro', title: 'Pro', price: 'A$349', amount: 349, tier: 13, audience: 'For businesses that want the whole team',
    body: 'Your full thirteen-agent team, with books, hiring, payroll and custom tools.', includes: ['Everything in Growth', 'Niche Operations', 'Bookkeeper', 'Recruitment', 'Payroll & People', 'Software Engineering', 'Growth Manager leading all thirteen agents'] },
];
/** Every plan lists the same features in this order; a plan includes the first `tier` of them. */
export const PLAN_FEATURES = [
  'Sales: one inbox, qualifies leads, quotes and follows up', 'Job Manager: quotes, invoices, overdue payments', 'Optimisation: finds what’s slipping',
  'Integration & Migration: spreadsheet and Xero import', 'Social: posts, carousels, Stories and Reels, with results per post', 'Marketing: campaigns, landing pages and email (Meta ads coming soon)',
  'Receptionist: answers calls and books (coming soon)', 'Niche Operations: attendance, timetables, memberships', 'Growth Manager: team lead for every agent',
  'Bookkeeper: bank matching, bills from receipts, month-end and BAS prep',
  'Recruitment: job ads, careers page, ranked applicants',
  'Payroll & People: rosters, timesheets, leave and pay runs', 'Software Engineering: custom tools built for you',
];
/** What each plan costs per day, averaged over a year (e.g. A$299 a month is A$9.83 a day). */
export const perDay = (amount: number) => `A$${(amount * 12 / 365).toFixed(2)}`;
/** Small print under the plan cards (the trial and cancel points are shown as ticks above it). */
export const PRICES_NOTE = 'Every plan starts with a 7-day free trial. You won’t be charged until day 8, and if you cancel before then you pay nothing. Prices are per month in AUD, plus GST.';
export const OFFER_NOTE = '7-day free trial, then billed monthly in AUD plus GST. Cancel any time.';

/** Public link to the website and logo brief (its token is listed in lib/client-briefs.ts). */
const FAQ_BRIEF_PATH = '/brief/8PkbMzbGXu_y-wpbATcDjA';

export const FAQS: { q: string; a: string; link?: { href: string; label: string } }[] = [
  { q: `Who is ${site.name} for?`, a: 'Australian sole traders and small businesses in beauty, fitness, trades, retail and professional services.' },
  { q: 'What does it do today?', a: 'Thirteen agents work as one team. The Growth Manager leads it. Sales replies to messages, qualifies leads, books and follows up, Job Manager quotes, invoices and chases overdue payments, Marketing runs campaigns and asks for reviews (Facebook and Instagram ads are coming soon), Social creates and checks posts, posts them to Instagram and Facebook once you approve and shows which posts bring in enquiries and sales, Optimisation finds what’s slipping, Integration & Migration checks your connections and imports your contacts, Niche Operations handles industry work like class timetables and attendance, and on Pro the Bookkeeper keeps your books up to date for you to approve and Recruitment writes your job ads, puts them on Google and ranks applicants for you to choose from, Payroll & People runs rosters, timesheets, leave and pay-run checks, and Software Engineering builds custom tools the app doesn’t have yet. The Receptionist, which will answer your phone calls, is coming soon.' },
  { q: 'Which social platforms does it post to?', a: 'Instagram and Facebook: single posts, carousels, Stories and Reels. By default nothing is posted until you approve it.' },
  { q: 'Are AI-made posts labelled?', a: 'Yes. Posts made with AI pictures, video or voiceover are labelled as AI-made using Instagram’s and Facebook’s own labels.' },
  { q: 'Can it do my payroll?', a: 'Yes, on Pro. Payroll & People handles new-starter checklists, rosters, timesheets and leave, checks pay against the minimum wage and award, and checks every pay run before it goes. Pay runs go through your own Employment Hero Payroll account (a separate subscription), which works out tax and super, lodges Single Touch Payroll and sends payslips. You finalise and pay; the agent never does. Use other payroll software? You get a run sheet to enter there. Your staff get their own app to clock on and off, see their shifts and ask for leave. We never store tax file numbers or bank details.' },
  { q: 'Can I move off Xero?', a: 'Yes. Integration & Migration brings your Xero contacts and invoices across. You see a dry run first, nothing imports until you confirm, and you can undo it. If you’d rather keep Xero, the team works alongside it.' },
  { q: 'Will it send anything without me?', a: 'No. Every customer message, quote and action is a draft until you approve it, and one switch pauses everything.' },
  { q: 'Will it make up prices or numbers?', a: 'No. Prices come only from your confirmed price list. Anything it can’t measure shows “Not measured yet”.' },
  { q: 'How much does it cost?', a: 'Starter is A$249/month, Growth is A$299/month and Pro is A$349/month, in AUD plus GST. Every plan starts with a 7-day free trial: you add a card when you sign up, you’re not charged until day 8, and if you cancel before then you pay nothing. After that you’re billed monthly and can cancel any time.' },
  { q: 'Is there a free trial?', a: 'Yes. Every plan starts with 7 days free. You’ll need a card to start, but nothing is charged until day 8, and you can cancel in two taps before then.' },
  { q: 'Do I need technical skills?', a: 'No. Choose a plan, create your account with the same email, answer two quick questions and your AI team is ready, with a sample of its work.' },
  { q: `Does ${site.name} guarantee results?`, a: `No. Results depend on your business, customers and offer. ${site.name} helps you respond faster, quote and get paid, and shows you where money is slipping.` },
  { q: 'Is my business and customer information safe?', a: 'We take it seriously. You connect tools like Stripe, Google Calendar and Xero through each provider’s own secure sign-in, we ask for the least access needed, and you can disconnect any of them at any time. Access tokens are encrypted, card details are handled by Stripe and never stored by us, and we never ask for passwords or keys in chat. Nothing is sent, booked or charged until you approve it, and one switch pauses your whole AI team. We handle personal information under the Australian Privacy Principles, never sell it, and delete a connected account’s data within a reasonable time after you disconnect it or close your workspace.',
    link: { href: '/policies', label: 'Read our privacy and security policies' } },
  { q: 'Do I need a website or logo?', a: 'For most businesses, yes. Before people call or book, they look you up. A clear website shows what you do, where you work and real photos of your work, and lets customers enquire at any time, even after hours. A professional logo makes you recognisable and trustworthy everywhere you appear: your website, socials, quotes, invoices, uniforms and signage. Together they also give your Agentic AI team a place to send new enquiries. We design and build both for you. Fill in a short brief and we’ll take it from there.',
    link: { href: FAQ_BRIEF_PATH, label: 'Start your website and logo brief' } },
];

export const FOOTER_NOTE = `${site.name} is an Agentic AI team for Australian sole traders and small businesses. You approve everything before it goes out. Results are not guaranteed.`;
