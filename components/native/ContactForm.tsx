'use client';

import { useRef, useState, type FormEvent } from 'react';
import type { UiStrings } from '../../lib/ui-strings';

export default function ContactForm({ t }: { t: UiStrings }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    pending.current = true;
    setBusy(true);
    setStatus(t.contactSending);
    try {
      const response = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), path: window.location.pathname }) });
      if (!response.ok) throw new Error();
      form.reset();
      setStatus(t.contactSent);
    } catch { setStatus(t.contactFailed); }
    finally { pending.current = false; setBusy(false); }
  }
  return <form data-shipsite-contact className="contact-form" action="/api/_site/contact" method="post" onSubmit={send}>
    <label>{t.contactEmail}<input type="email" name="email" required autoComplete="email" maxLength={254}/></label>
    <label>{t.contactMessage}<textarea name="message" required maxLength={6000}/></label>
    <button className="button page-primary" type="submit" disabled={busy}>{t.contactSend}</button>
    <p data-shipsite-status role="status" aria-live="polite">{status}</p>
  </form>;
}
