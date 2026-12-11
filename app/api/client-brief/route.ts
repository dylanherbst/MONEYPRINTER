import { put } from '@vercel/blob';
import { ANSWER_KEYS, DESIGNS, SECTIONS } from '@/lib/client-brief-form';
import { BRIEF_EMAIL_TO, UPLOAD_GROUPS, briefFolder, briefInvite, signPath } from '@/lib/client-briefs';

// Receives a finished client brief: saves the answers next to the uploaded files in private Blob storage
// (client-briefs/<token>/<submission>/answers.json), then emails everything to the owner when an email sender
// (Resend, RESEND_API_KEY) is connected. The brief is always saved, even if the email can't be sent.

const SID = /^[a-z0-9-]{8,40}$/;
type FileRef = { group: string; pathname: string; name: string; size: number };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export async function POST(request: Request) {
  let body: { token?: unknown; sid?: unknown; answers?: unknown; files?: unknown; company?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'Something went wrong. Please try again.' }, { status: 400 });
  }
  const token = typeof body.token === 'string' ? body.token : '';
  const sid = typeof body.sid === 'string' ? body.sid : '';
  const invite = briefInvite(token);
  if (!invite || !SID.test(sid)) return Response.json({ ok: false, error: 'This link is no longer valid.' }, { status: 404 });
  if (typeof body.company === 'string' && body.company.trim()) return Response.json({ ok: true, emailed: false });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ ok: false, error: 'The form can’t be sent right now. Please try again soon.' }, { status: 503 });

  // Keep only known questions, as trimmed strings (lists joined), with sensible length limits.
  const raw = (body.answers && typeof body.answers === 'object' ? body.answers : {}) as Record<string, unknown>;
  const answers: Record<string, string> = {};
  for (const k of ANSWER_KEYS) {
    const v = raw[k];
    const s = Array.isArray(v) ? v.filter((x) => typeof x === 'string').join(', ') : typeof v === 'string' ? v : '';
    if (s.trim()) answers[k] = s.trim().slice(0, 6000);
  }
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(answers.email ?? '')) {
    return Response.json({ ok: false, error: 'Enter your business email address in section 01.' }, { status: 400 });
  }
  const folder = briefFolder(token, sid);
  const files: FileRef[] = (Array.isArray(body.files) ? body.files : [])
    .filter((f): f is FileRef => !!f && typeof f.pathname === 'string' && f.pathname.startsWith(folder) && !f.pathname.includes('..')
      && typeof f.group === 'string' && (UPLOAD_GROUPS as readonly string[]).includes(f.group))
    .slice(0, 300)
    .map((f) => ({ group: f.group, pathname: f.pathname, name: String(f.name ?? '').slice(0, 200), size: Number(f.size) || 0 }));

  const submittedAt = new Date().toISOString();
  const business = answers.tradingName || answers.legalName || answers.email;
  try {
    await put(`${folder}answers.json`, JSON.stringify({ client: invite.client, submittedAt, answers, files }, null, 2), {
      access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true,
    });
  } catch {
    return Response.json({ ok: false, error: 'Something went wrong. Please try again.' }, { status: 500 });
  }

  // Email the owner (only when an email sender is connected).
  let emailed = false;
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    const origin = new URL(request.url).origin;
    const fileLink = (p: string) => `${origin}/api/client-brief/file?p=${encodeURIComponent(p)}&s=${signPath(p)}`;
    const html: string[] = [
      `<h1 style="font:600 22px sans-serif">Website brief: ${esc(business)}</h1>`,
      `<p style="font:14px sans-serif;color:#555">${esc(invite.client)} · sent ${esc(new Date(submittedAt).toLocaleString('en-AU', { timeZone: 'Australia/Perth' }))} (Perth)</p>`,
    ];
    const text: string[] = [`Website brief: ${business}`, ''];
    for (const s of SECTIONS) {
      html.push(`<h2 style="font:600 17px sans-serif;margin-top:24px">${s.num}. ${esc(s.title)}</h2><table style="font:14px sans-serif;border-collapse:collapse">`);
      text.push(`${s.num}. ${s.title.toUpperCase()}`);
      const rows: [string, string][] = [];
      if (s.designs) {
        const pick = answers.design ? DESIGNS.find((d) => d.id === answers.design) : null;
        rows.push(['Preferred design', pick ? `Option ${pick.id}: ${pick.title}` : answers.design ?? '']);
      }
      for (const f of s.fields) {
        if (f.kind === 'files') {
          const list = files.filter((x) => x.group === f.name);
          rows.push([f.label, list.length ? `${list.length} file${list.length > 1 ? 's' : ''}` : '']);
          if (list.length) {
            html.push(`<tr><td style="padding:4px 12px 4px 0;vertical-align:top;color:#555">${esc(f.label)}</td><td style="padding:4px 0">${list
              .map((x) => `<a href="${fileLink(x.pathname)}">${esc(x.name || 'file')}</a>`).join('<br>')}</td></tr>`);
            text.push(`${f.label}:`, ...list.map((x) => `  ${x.name}: ${fileLink(x.pathname)}`));
            rows.pop();
            continue;
          }
        } else rows.push([f.label, answers[f.name] ?? '']);
      }
      for (const [label, value] of rows) {
        html.push(`<tr><td style="padding:4px 12px 4px 0;vertical-align:top;color:#555;width:42%">${esc(label)}</td><td style="padding:4px 0;white-space:pre-wrap">${value ? esc(value) : '<span style="color:#aaa">Not answered</span>'}</td></tr>`);
        text.push(`${label}: ${value || '(not answered)'}`);
      }
      html.push('</table>');
      text.push('');
    }
    html.push(`<p style="font:13px sans-serif;color:#777;margin-top:24px">File links open from this email only. Everything is also saved in Vercel → Storage → Blob → ${esc(folder)}</p>`);
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: process.env.BRIEF_EMAIL_FROM || 'InsertAgentic briefs <onboarding@resend.dev>',
          to: [BRIEF_EMAIL_TO],
          reply_to: answers.email,
          subject: `Website brief: ${business}`,
          html: html.join('\n'),
          text: text.join('\n'),
        }),
      });
      emailed = res.ok;
    } catch {
      emailed = false;
    }
  }
  return Response.json({ ok: true, emailed });
}
