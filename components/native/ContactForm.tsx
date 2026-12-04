'use client';

import { useRef, useState, type FormEvent } from 'react';
import type { UiStrings } from '../../lib/ui-strings';

export default function ContactForm({ t }: { t: UiStrings }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const attempt = useRef<{ email: string; message: string; request_id: string } | null>(null);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    pending.current = true;
    setBusy(true);
    setStatus(t.contactSending);
    try {
      const fields = new FormData(form);
      const email = String(fields.get('email') ?? '').trim();
      const message = String(fields.get('message') ?? '').trim();
      if (attempt.current?.email !== email || attempt.current.message !== message) {
        attempt.current = { email, message, request_id: crypto.randomUUID() };
      }
      const response = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(attempt.current) });
      if (!response.ok || (await response.json()).received !== true) throw new Error();
      attempt.current = null;
      form.reset();
      setStatus(t.contactSent);
    } catch { setStatus(t.contactFailed); }
    finally { pending.current = false; setBusy(false); }
  }
  return <form data-shipsite-contact className="contact-form" action="/api/_site/contact" method="post" onSubmit={send}>
    <label>{t.contactEmail}<input type="email" name="email" required autoComplete="email" maxLength={254}/></label>
    <label>{t.contactMessage}<textarea name="message" required maxLength={4000}/></label>
    <button className="button page-primary" type="submit" disabled={busy}>{t.contactSend}</button>
    <p data-shipsite-status role="status" aria-live="polite">{status}</p>
  </form>;
}
