'use client';

import { upload } from '@vercel/blob/client';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { DESIGNS, SECTIONS, type Field } from '@/lib/client-brief-form';

type Answers = Record<string, string | string[]>;
type Upload = { key: string; group: string; name: string; size: number; pathname?: string; pct: number; error?: string };
type Draft = { sid: string; answers: Answers; files: Upload[]; tab?: Tab; step?: number };
type Tab = 'website' | 'logo';

const TABS: { id: Tab; label: string; steps: typeof SECTIONS }[] = [
  { id: 'website', label: 'Website', steps: SECTIONS.filter((x) => x.tab === 'website') },
  { id: 'logo', label: 'Logo', steps: SECTIONS.filter((x) => x.tab === 'logo') },
];

const newSid = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).toLowerCase();
const safeName = (n: string) => n.normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/-+/g, '-').slice(-90) || 'file';
const mb = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

function loadDraft(key: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? 'null') as Draft | null;
    return d && typeof d.sid === 'string' ? d : null;
  } catch {
    return null;
  }
}

export function BriefForm({ token }: { token: string }) {
  const draftKey = `ia-brief-${token}`;
  const [sid, setSid] = useState('');
  const [answers, setAnswers] = useState<Answers>({});
  const [files, setFiles] = useState<Upload[]>([]);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('website');
  const [step, setStep] = useState(0);
  const loaded = useRef(false);
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Restore the client's draft (answers and finished uploads) so a long form survives closing the tab.
  useEffect(() => {
    const d = loadDraft(draftKey);
    setSid(d?.sid ?? newSid());
    if (d) {
      setAnswers(d.answers ?? {});
      setFiles((d.files ?? []).filter((f) => f.pathname));
      if (d.tab === 'website' || d.tab === 'logo') {
        setTab(d.tab);
        setStep(Math.min(Math.max(0, d.step ?? 0), TABS.find((t) => t.id === d.tab)!.steps.length - 1));
      }
    }
    loaded.current = true;
  }, [draftKey]);
  useEffect(() => {
    if (!loaded.current || !sid || state === 'sent') return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ sid, answers, files: files.filter((f) => f.pathname), tab, step }));
    } catch { /* storage unavailable: the form still works */ }
  }, [draftKey, sid, answers, files, state, tab, step]);

  // After moving between steps, bring the step's heading into view and focus it (screen readers announce the step).
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    top.current?.querySelector<HTMLElement>('.brief-sec h2')?.focus({ preventScroll: true });
  }, [tab, step]);
  useEffect(() => {
    top.current?.querySelector<HTMLElement>('.brief-crumbs [aria-current="step"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [tab, step]);
  const go = (t: Tab, i: number) => { moved.current = true; setTab(t); setStep(i); setError(''); };

  const set = (name: string, value: string | string[]) => setAnswers((a) => ({ ...a, [name]: value }));
  const toggle = (name: string, option: string) => {
    const cur = Array.isArray(answers[name]) ? (answers[name] as string[]) : [];
    set(name, cur.includes(option) ? cur.filter((o) => o !== option) : [...cur, option]);
  };
  const patch = (key: string, p: Partial<Upload>) => setFiles((fs) => fs.map((f) => (f.key === key ? { ...f, ...p } : f)));

  async function addFiles(group: string, list: FileList | null) {
    if (!list || !sid) return;
    for (const file of Array.from(list)) {
      const key = `${group}-${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`;
      setFiles((fs) => [...fs, { key, group, name: file.name, size: file.size, pct: 0 }]);
      try {
        const blob = await upload(`client-briefs/${token}/${sid}/${group}/${safeName(file.name)}`, file, {
          access: 'private',
          handleUploadUrl: '/api/client-brief/upload',
          clientPayload: JSON.stringify({ token, sid }),
          contentType: file.type || 'application/octet-stream',
          multipart: file.size > 40 * 1024 * 1024,
          onUploadProgress: ({ percentage }) => patch(key, { pct: Math.round(percentage) }),
        });
        patch(key, { pct: 100, pathname: blob.pathname });
      } catch (e) {
        patch(key, { error: e instanceof Error && e.message.length < 120 ? e.message : 'Upload failed. Please try again.' });
      }
    }
  }

  const uploading = files.some((f) => !f.pathname && !f.error);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (uploading) return;
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(typeof answers.email === 'string' ? answers.email.trim() : '')) {
      go('website', 0);
      setError('Add your business email address so we can reply, then send again.');
      return;
    }
    setState('sending');
    const company = (e.currentTarget as HTMLFormElement).elements.namedItem('company') as HTMLInputElement | null;
    try {
      const res = await fetch('/api/client-brief', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          token, sid, answers, company: company?.value ?? '',
          files: files.filter((f) => f.pathname).map(({ group, pathname, name, size }) => ({ group, pathname, name, size })),
        }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !out.ok) throw new Error(out.error || 'Something went wrong. Please try again.');
      setState('sent');
      try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setState('idle');
    }
  }

  if (state === 'sent') {
    return (
      <section className="cells-sec brief-done" role="status" aria-live="polite">
        <h2>Thanks, we’ve got everything.</h2>
        <p>Your details and files have been sent. We’ll be in touch soon with the next steps. If you think of anything else, just reply to our email or send it through.</p>
      </section>
    );
  }

  const field = (f: Field) => {
    const id = `brief-${f.kind}-${f.name}`;
    const hint = f.hint ? <span className="brief-hint" id={`${id}-hint`}>{f.hint}</span> : null;
    if (f.kind === 'files') {
      const mine = files.filter((x) => x.group === f.name);
      return (
        <div className="brief-field brief-files" key={id}>
          <span className="brief-q" id={`${id}-q`}>{f.label}</span>
          {hint}
          <label className="brief-drop">
            <input type="file" multiple accept={f.accept} aria-labelledby={`${id}-q`}
              onChange={(ev: ChangeEvent<HTMLInputElement>) => { void addFiles(f.name, ev.target.files); ev.target.value = ''; }} />
            <span>Choose files</span>
          </label>
          {mine.length > 0 && (
            <ul className="brief-up">
              {mine.map((u) => (
                <li key={u.key} className={u.error ? 'is-error' : u.pathname ? 'is-done' : ''}>
                  <span className="brief-up-name">{u.name}</span>
                  <span className="brief-up-meta">{u.error ?? (u.pathname ? mb(u.size) : `${u.pct}%`)}</span>
                  {(u.pathname || u.error) && (
                    <button type="button" onClick={() => setFiles((fs) => fs.filter((x) => x.key !== u.key))} aria-label={`Remove ${u.name}`}>Remove</button>
                  )}
                  {!u.pathname && !u.error && <i style={{ width: `${u.pct}%` }} aria-hidden="true" />}
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }
    if (f.kind === 'checks' || f.kind === 'radio') {
      const cur = answers[f.name];
      return (
        <fieldset className="brief-field brief-choices" key={id} aria-describedby={f.hint ? `${id}-hint` : undefined}>
          <legend className="brief-q">{f.label}</legend>
          {hint}
          {f.options.map((o) => (
            <label key={o} className="brief-choice">
              <input type={f.kind === 'radio' ? 'radio' : 'checkbox'} name={f.name}
                checked={f.kind === 'radio' ? cur === o : Array.isArray(cur) && cur.includes(o)}
                onChange={() => (f.kind === 'radio' ? set(f.name, o) : toggle(f.name, o))} />
              <span>{o}</span>
            </label>
          ))}
        </fieldset>
      );
    }
    const t = f as Extract<Field, { kind: 'text' | 'email' | 'tel' | 'url' | 'textarea' }>;
    const value = typeof answers[t.name] === 'string' ? (answers[t.name] as string) : '';
    const common = {
      id, name: t.name, value, placeholder: t.placeholder, required: t.required, autoComplete: t.autoComplete ?? 'off',
      'aria-describedby': f.hint ? `${id}-hint` : undefined,
      onChange: (ev: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(f.name, ev.target.value),
    };
    return (
      <div className="brief-field" key={id}>
        <label className="brief-q" htmlFor={id}>{t.label}{t.required && <span className="brief-req"> (required)</span>}</label>
        {hint}
        {f.kind === 'textarea' ? <textarea rows={3} {...common} /> : <input type={f.kind} inputMode={f.name === 'abn' ? 'numeric' : undefined} {...common} />}
      </div>
    );
  };

  const steps = TABS.find((t) => t.id === tab)!.steps;
  const sec = steps[step] ?? steps[0];
  const lastWebsite = tab === 'website' && step === steps.length - 1;
  const lastLogo = tab === 'logo' && step === steps.length - 1;
  const answered = (x: (typeof SECTIONS)[number]) =>
    x.fields.some((f) => (f.kind === 'files' ? files.some((u) => u.group === f.name && u.pathname) : !!answers[f.name] && String(answers[f.name]).length > 0))
    || (!!x.designs && !!answers.design);
  const tabKeys = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next: Tab = tab === 'website' ? 'logo' : 'website';
    go(next, 0);
    document.getElementById(`brief-tab-${next}`)?.focus();
  };

  return (
    <form className="brief-form" onSubmit={submit}>
      <div ref={top} className="brief-top">
        <div className="brief-tabs" role="tablist" aria-label="Brief">
          {TABS.map((t) => (
            <button key={t.id} id={`brief-tab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="brief-panel"
              tabIndex={tab === t.id ? 0 : -1} className="brief-tab" onClick={() => go(t.id, 0)} onKeyDown={tabKeys}>
              {t.label}
              <span className="brief-tab-count">{t.steps.filter(answered).length}/{t.steps.length}</span>
            </button>
          ))}
        </div>
        <nav aria-label={`${tab === 'website' ? 'Website' : 'Logo'} steps`} className="brief-crumbs">
          <ol>
            {steps.map((x, i) => (
              <li key={x.id}>
                <button type="button" onClick={() => go(tab, i)} aria-current={i === step ? 'step' : undefined}
                  className={`${i === step ? 'is-on' : ''}${answered(x) ? ' is-done' : ''}`}>
                  <span className="brief-crumb-n" aria-hidden="true">{answered(x) && i !== step ? '✓' : i + 1}</span>
                  {x.crumb}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <div id="brief-panel" role="tabpanel" aria-labelledby={`brief-tab-${tab}`}>
        <section key={sec.id} className="cells-sec brief-sec" aria-labelledby={`brief-h-${sec.id}`}>
          <p className="brief-num">Step {step + 1} of {steps.length}</p>
          <h2 id={`brief-h-${sec.id}`} tabIndex={-1}>{sec.title}</h2>
          {sec.intro && <p className="brief-intro-text">{sec.intro}</p>}
          {sec.designs && (
            <fieldset className="brief-designs">
              <legend className="brief-q">Which style do you prefer?</legend>
              {[...DESIGNS, { id: 'Mix', title: 'A mix of several', body: 'Tell us which parts you like below.' }].map((d) => (
                <label key={d.id} className={`brief-design${answers.design === d.id ? ' is-on' : ''}`}>
                  <input type="radio" name="design" checked={answers.design === d.id} onChange={() => set('design', d.id)} />
                  <b>{d.id === 'Mix' ? d.title : `Option ${d.id}: ${d.title}`}</b>
                  <span>{d.body}</span>
                  {'href' in d && d.href && <a href={d.href} target="_blank" rel="noopener noreferrer">View example</a>}
                </label>
              ))}
            </fieldset>
          )}
          <div className="brief-fields">{sec.fields.map(field)}</div>
          {sec.outro && <p className="brief-outro">{sec.outro}</p>}

          {error && <p className="brief-error" role="alert">{error}</p>}
          <div className="brief-nav">
            {step > 0 ? (
              <button type="button" className="brief-back" onClick={() => go(tab, step - 1)}>Back</button>
            ) : tab === 'logo' ? (
              <button type="button" className="brief-back" onClick={() => go('website', TABS[0].steps.length - 1)}>Back to website</button>
            ) : <span />}
            {!lastWebsite && !lastLogo && (
              <button type="button" className="brief-next" onClick={() => go(tab, step + 1)}>Next: {steps[step + 1].crumb}<span aria-hidden="true" className="brief-arrow" /></button>
            )}
            {lastWebsite && (
              <button type="button" className="brief-next" onClick={() => go('logo', 0)}>Next: logo questions<span aria-hidden="true" className="brief-arrow" /></button>
            )}
            {lastLogo && (
              <button className="brief-next" type="submit" disabled={state === 'sending' || uploading || !sid}>
                {uploading ? 'Waiting for uploads…' : state === 'sending' ? 'Sending…' : 'Send my details'}
              </button>
            )}
          </div>
          {lastWebsite && (
            <p className="brief-skip">
              Only need a website?{' '}
              <button type="submit" className="brief-link" disabled={state === 'sending' || uploading || !sid}>
                {uploading ? 'Waiting for uploads…' : state === 'sending' ? 'Sending…' : 'Send without logo questions'}
              </button>
            </p>
          )}
        </section>
      </div>

      {/* Honeypot: hidden from people, ignored if filled. */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="brief-hp" aria-hidden="true" />
      <p className="brief-hint brief-foot">Your answers save on this device as you go. Only your business email is required.</p>
    </form>
  );
}
