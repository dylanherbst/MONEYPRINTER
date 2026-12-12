/**
 * The website and logo brief, written to suit any kind of business. The page and the owner's email are both built
 * from this list, so a question added here shows in both.
 */
import type { UploadGroup } from './client-briefs';

export type Field =
  | { kind: 'text' | 'email' | 'tel' | 'url' | 'textarea'; name: string; label: string; hint?: string; placeholder?: string; required?: boolean; autoComplete?: string }
  | { kind: 'checks' | 'radio'; name: string; label: string; hint?: string; options: string[] }
  | { kind: 'files'; name: UploadGroup; label: string; hint?: string; accept: string };

export type Section = { id: string; num: string; title: string; intro?: string; outro?: string; fields: Field[]; designs?: boolean };

export const DESIGNS: { id: string; title: string; body: string; href?: string }[] = [
  { id: 'A', title: 'Premium and bold', body: 'Large photos, bold type and a polished, professional finish.' },
  { id: 'B', title: 'Dark and modern', body: 'A dark background, sharp lines and a modern, high-end feel.' },
  { id: 'C', title: 'Warm and natural', body: 'Warm colours, soft textures and a friendly, approachable feel.' },
  { id: 'D', title: 'Clean and minimal', body: 'Plenty of white space, simple layouts and easy reading.' },
];

export const SECTIONS: Section[] = [
  {
    id: 'business', num: '01', title: 'Business information',
    fields: [
      { kind: 'text', name: 'legalName', label: 'Legal registered business name', autoComplete: 'organization' },
      { kind: 'text', name: 'tradingName', label: 'Preferred trading name', hint: 'The name customers know you by.' },
      { kind: 'text', name: 'industry', label: 'What type of business are you?', placeholder: 'e.g. carpenter, café, hair salon, accountant' },
      { kind: 'text', name: 'abn', label: 'ABN', placeholder: '12 345 678 901' },
      { kind: 'tel', name: 'phone', label: 'Business phone number', autoComplete: 'tel' },
      { kind: 'email', name: 'email', label: 'Business email address', autoComplete: 'email', required: true, hint: 'We’ll use this to get back to you.' },
      { kind: 'textarea', name: 'serviceAreas', label: 'Areas and suburbs you service', hint: 'Or your shop address, or “Australia-wide / online”.' },
      { kind: 'textarea', name: 'hours', label: 'Business operating hours', placeholder: 'e.g. Mon–Fri 7am–4pm, Sat by appointment' },
      { kind: 'url', name: 'instagram', label: 'Instagram link' },
      { kind: 'url', name: 'facebook', label: 'Facebook link' },
      { kind: 'url', name: 'googleProfile', label: 'Google Business Profile link' },
      { kind: 'text', name: 'website', label: 'Existing website or domain name', hint: 'If you have one.' },
    ],
  },
  {
    id: 'services', num: '02', title: 'Services',
    fields: [
      { kind: 'textarea', name: 'services', label: 'What services or products do you offer?', hint: 'A simple list is perfect. Add prices if you’d like them on the website.' },
      { kind: 'textarea', name: 'mainService', label: 'What are your main or most popular services?' },
      { kind: 'textarea', name: 'wantMore', label: 'Which types of jobs or customers would you like to attract more of?' },
    ],
  },
  {
    id: 'about', num: '03', title: 'About you and your business',
    outro: 'A few short answers are perfectly fine. We’ll take care of writing the professional website content.',
    fields: [
      { kind: 'text', name: 'experience', label: 'How many years of experience do you have?' },
      { kind: 'text', name: 'operating', label: 'How long have you been operating your business?' },
      { kind: 'textarea', name: 'credentials', label: 'What qualifications, licences, registrations, memberships or insurance do you hold?', hint: 'Where applicable.' },
      { kind: 'radio', name: 'team', label: 'Do you work independently or have a team?', options: ['I work independently', 'I have a team'] },
      { kind: 'textarea', name: 'standOut', label: 'What makes your business stand out from others in your industry?' },
      { kind: 'radio', name: 'clients', label: 'Who are your customers mainly?', options: ['Individuals and households', 'Other businesses', 'Both'] },
      { kind: 'textarea', name: 'idealCustomer', label: 'Describe your ideal customer', hint: 'Who they are, where they are and what they usually need.' },
    ],
  },
  {
    id: 'branding', num: '04', title: 'Photos and branding',
    intro: 'Add whatever you have. Ideally 10–20 of your best photos that you’re happy for us to publish. If you don’t have established branding, we can create a professional visual identity that suits your business.',
    fields: [
      { kind: 'files', name: 'logo', label: 'Existing business logo', accept: 'image/*,application/pdf' },
      { kind: 'text', name: 'colours', label: 'Preferred brand colours', placeholder: 'e.g. charcoal and warm timber' },
      { kind: 'checks', name: 'needLogo', label: 'New logo', options: ['I don’t have a logo or branding yet, please create one for me'] },
      { kind: 'files', name: 'projects', label: 'Photos of your work, products or premises', accept: 'image/*' },
      { kind: 'files', name: 'before-after', label: 'Before-and-after photos', hint: 'If they suit your business.', accept: 'image/*' },
      { kind: 'files', name: 'on-site', label: 'Photos or videos of you and your team at work', accept: 'image/*,video/*' },
      { kind: 'files', name: 'owner', label: 'A photo of yourself (or your team) for the Meet the Owner section', accept: 'image/*' },
      { kind: 'files', name: 'branding', label: 'Business cards, uniforms or other branding', accept: 'image/*,application/pdf' },
    ],
  },
  {
    id: 'reviews', num: '05', title: 'Customer reviews',
    intro: 'If you have genuine customer testimonials, Google reviews or Facebook recommendations, add them here so we can showcase them on your website.',
    fields: [
      { kind: 'textarea', name: 'reviews', label: 'Paste reviews or testimonials', hint: 'Include the customer’s first name if they’re happy for it to be shown.' },
      { kind: 'url', name: 'reviewsLink', label: 'Link to your Google or Facebook reviews' },
      { kind: 'files', name: 'reviews', label: 'Screenshots of reviews', accept: 'image/*,application/pdf' },
    ],
  },
  {
    id: 'design', num: '06', title: 'Website design preferences', designs: true,
    intro: 'Here are four design directions. Pick the one you prefer, or tell us which parts of several you like.',
    fields: [
      { kind: 'textarea', name: 'designNotes', label: 'Anything you like from several designs?' },
      { kind: 'textarea', name: 'otherExamples', label: 'Other websites or branding you like', hint: 'Paste links to anything that appeals to you.' },
    ],
  },
  {
    id: 'enquiries', num: '07', title: 'Customer enquiries and quoting',
    fields: [
      { kind: 'radio', name: 'freeQuotes', label: 'Do you offer free quotes?', options: ['Yes', 'No', 'Not relevant to my business'] },
      { kind: 'radio', name: 'consults', label: 'Do you offer consultations (in person or online)?', options: ['Yes', 'No', 'Not relevant to my business'] },
      { kind: 'text', name: 'minJob', label: 'Do you have a minimum job size or order value?' },
      { kind: 'checks', name: 'contactPref', label: 'How would you prefer customers to contact you?', options: ['Call', 'Text', 'Email', 'Online quote or enquiry form', 'Online booking'] },
      { kind: 'text', name: 'enquiryTo', label: 'Where should new website enquiries be sent?', hint: 'An email address or mobile number.' },
      { kind: 'textarea', name: 'quoteQuestions', label: 'Questions you’d like customers to answer when they enquire or request a quote' },
      { kind: 'textarea', name: 'anythingElse', label: 'Anything else we should know?' },
    ],
  },
];

/** Every answer key the server accepts (files are sent separately). */
export const ANSWER_KEYS = [
  ...SECTIONS.flatMap((s) => s.fields.filter((f) => f.kind !== 'files').map((f) => f.name)),
  'design',
];
