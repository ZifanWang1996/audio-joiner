const contactPath = '/api/_site/contact';
const eventsPath = '/api/_site/events';
const minute = 60_000;
const day = 1440 * minute;
const json = (status, body, headers = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const fail = (status, error, headers) => json(status, { error }, headers);
const plainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const hex = () => crypto.randomUUID().replaceAll('-', '').slice(0, 16);

async function readJson(request, limit) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return fail(415, 'unsupported_media');
  if (Number(request.headers.get('content-length')) > limit) return fail(413, 'body_too_large');
  if (!request.body) return fail(400, 'invalid_fields');
  const reader = request.body.getReader();
  const bytes = new Uint8Array(limit);
  let offset = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.length > limit) {
        await reader.cancel();
        return fail(413, 'body_too_large');
      }
      bytes.set(value, offset);
      offset += value.length;
    }
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset)));
    return plainObject(data) ? data : fail(400, 'invalid_fields');
  } catch {
    return fail(400, 'invalid_fields');
  } finally {
    reader.releaseLock();
  }
}

async function visitorKey(request, env) {
  const visit = env.SHIPSITE_ENVIRONMENT === 'preview' && request.headers.get('x-shipsite-qa-visit');
  const source = visit && /^[\w.-]{1,128}$/.test(visit) ? `qa:${visit}` : `ip:${request.headers.get('cf-connecting-ip') ?? 'unknown'}`;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function rateClaim(db, scope, visitor, now, token, window, shortMax, dayMax) {
  return db.prepare(`INSERT INTO audio_joiner_rate_log(scope, visitor, at, token)
    SELECT ?1, ?2, ?3, ?4 WHERE
      (SELECT count(*) FROM audio_joiner_rate_log WHERE scope = ?1 AND visitor = ?2 AND at > ?3 - ?5) < ?6
      AND (SELECT count(*) FROM audio_joiner_rate_log WHERE scope = ?1 AND visitor = ?2 AND at > ?3 - ?7) < ?8`)
    .bind(scope, visitor, now, token, window, shortMax, day, dayMax);
}

async function submitContact(db, data, visitor, now) {
  const { email, message, request_id: requestId } = data;
  if (Object.keys(data).length !== 3 || typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)
    || typeof message !== 'string' || !message.trim() || [...message.trim()].length > 4000
    || typeof requestId !== 'string' || !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(requestId)) return fail(400, 'invalid_fields');
  const id = `msg_${hex()}`;
  const payload = { email, message: message.trim(), request_id: requestId.toLowerCase() };
  const existing = `SELECT payload FROM shipsite_contact_messages WHERE json_valid(payload) AND json_extract(payload, '$.request_id') = ?1`;
  // All statements share one transaction. A replay does not spend the visitor's quota.
  const [, , , result] = await db.batch([
    db.prepare('DELETE FROM audio_joiner_rate_log WHERE at <= ?').bind(now - day),
    rateClaim(db, 'contact', visitor, now, id, 10 * minute, 3, 10),
    db.prepare(`INSERT INTO shipsite_contact_messages(id, path, payload, created_at)
      SELECT ?1, '/contact/', ?2, ?3 WHERE EXISTS (SELECT 1 FROM audio_joiner_rate_log WHERE scope = 'contact' AND visitor = ?4 AND at = ?5 AND token = ?1)
      ON CONFLICT DO NOTHING`).bind(id, JSON.stringify(payload), new Date(now).toISOString(), visitor, now),
    db.prepare(existing).bind(payload.request_id),
    db.prepare(`DELETE FROM audio_joiner_rate_log WHERE scope = 'contact' AND visitor = ? AND at = ? AND token = ? AND NOT EXISTS (SELECT 1 FROM shipsite_contact_messages WHERE id = ?)`).bind(visitor, now, id, id),
  ]);
  const row = result.results[0];
  if (!row) return fail(429, 'rate_limited', { 'Retry-After': '600' });
  const stored = JSON.parse(row.payload);
  return stored.email === payload.email && stored.message === payload.message ? json(200, { received: true }) : fail(409, 'request_id_conflict');
}

const eventProps = {
  page_view: { entrance: [true] },
  task_start: { source: ['file', 'example'] },
  task_complete: { format: ['wav', 'mp3', 'm4a'], mode: ['single', 'batch'] },
  task_error: { reason: ['decode', 'export', 'preview'] },
  export: { format: ['wav', 'mp3', 'm4a'] },
  preview_complete: { transition: ['cut', 'gap', 'crossfade'] },
  preset_apply: {},
};

async function recordEvent(db, data, visitor, now) {
  const { name, path, props = {} } = data;
  if (typeof name !== 'string' || !Object.hasOwn(eventProps, name) || typeof path !== 'string' || !/^\/(?:[a-z0-9-]+\/)*$/.test(path)
    || path.length > 160 || !plainObject(props)) return fail(400, 'invalid_fields');
  const allowed = eventProps[name];
  if (Object.entries(props).some(([key, value]) => !Object.hasOwn(allowed, key) || !allowed[key].includes(value))) return fail(400, 'invalid_fields');
  const id = `evt_${hex()}`;
  const [, , , insert] = await db.batch([
    db.prepare('DELETE FROM audio_joiner_rate_log WHERE at <= ?').bind(now - day),
    db.prepare('DELETE FROM shipsite_events WHERE occurred_at < ?').bind(new Date(now - 90 * day).toISOString()),
    rateClaim(db, 'events', visitor, now, id, minute, 60, 1500),
    db.prepare(`INSERT INTO shipsite_events(id, name, path, props, occurred_at)
      SELECT ?1, ?2, ?3, ?4, ?5 WHERE EXISTS (SELECT 1 FROM audio_joiner_rate_log WHERE scope = 'events' AND visitor = ?6 AND at = ?7 AND token = ?1)`)
      .bind(id, name, path, JSON.stringify(props), new Date(now).toISOString(), visitor, now),
  ]);
  return insert.meta.changes === 1 ? new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } }) : fail(429, 'rate_limited', { 'Retry-After': '60' });
}

export async function siteApi(request, env) {
  const { origin, pathname } = new URL(request.url);
  if (pathname !== contactPath && pathname !== eventsPath) return fail(404, 'not_found');
  if (request.method !== 'POST') return fail(405, 'method_not_allowed', { Allow: 'POST' });
  if (request.headers.get('origin') !== origin) return fail(403, 'invalid_origin');
  const data = await readJson(request, pathname === contactPath ? 20 * 1024 : 2048);
  if (data instanceof Response) return data;
  if (!env.DB) return fail(503, 'database_unavailable');
  try {
    const visitor = await visitorKey(request, env);
    return pathname === contactPath ? await submitContact(env.DB, data, visitor, Date.now()) : await recordEvent(env.DB, data, visitor, Date.now());
  } catch {
    return fail(503, 'database_unavailable');
  }
}
