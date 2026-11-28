// Run after web-auth/build.py. This suite never contacts a deployed site or writes
// real feedback/activity records: every request uses a fresh in-memory D1 adapter.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';

const root = new URL('../../', import.meta.url);
const source = readFileSync(new URL('output/hpa_private_site/dist/_worker.js', root), 'utf8');
const worker = (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).default;
const accounts = JSON.parse(readFileSync(new URL('output/hpa_private_site/accounts-private.json', root)));
const origin = 'https://humanpowerflight.pages.dev';
const realNow = Date.now;
let now = realNow();
Date.now = () => now;
let checks = 0;

function database() {
  const sqlite = new DatabaseSync(':memory:');
  const statement = (query, args = []) => ({
    bind: (...values) => statement(query, values),
    first: async column => {
      const row = sqlite.prepare(query).get(...args);
      return column ? row?.[column] ?? null : row || null;
    },
    all: async () => ({results: sqlite.prepare(query).all(...args)}),
    run: async () => /RETURNING/i.test(query)
      ? {results: sqlite.prepare(query).all(...args)}
      : {results: [], meta: sqlite.prepare(query).run(...args)},
  });
  return {
    sqlite,
    prepare: statement,
    exec: async query => sqlite.exec(query),
    batch: async statements => {
      sqlite.exec('BEGIN');
      try {
        const results = [];
        for (const item of statements) results.push(await item.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

const db = database();
const env = {
  AUTH_DB: db,
  ASSETS: {fetch: async request => new Response('protected asset: ' + new URL(request.url).pathname)},
};
const request = (path, options = {}) => worker.fetch(new Request(origin + path, options), env, {});
const post = (path, fields, cookie = '', extraHeaders = {}) => request(path, {
  method: 'POST',
  headers: {
    Origin: origin,
    'Content-Type': 'application/x-www-form-urlencoded',
    Cookie: cookie,
    ...extraHeaders,
  },
  body: new URLSearchParams(fields),
});
const expected = async (promise, status, message) => {
  const result = await promise;
  assert.equal(result.status, status, message);
  checks++;
  return result;
};
const sessionFrom = async response => {
  const raw = response.headers.get('Set-Cookie');
  assert.ok(raw, 'successful new session has a cookie');
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(raw.includes(flag));
  assert.match(raw, /Max-Age=28800(?:;|$)/, 'guest/member session lasts eight hours');
  const cookie = raw.split(';')[0];
  const me = await (await expected(request('/auth/me', {headers: {Cookie: cookie}}), 200, 'session resolves')).json();
  return {cookie, me};
};
const guest = async () => sessionFrom(await expected(post('/auth/guest', {next: '/team?lang=fa', lang: 'fa'}), 303, 'guest sign-in'));
const member = async username => {
  const account = accounts.find(item => item.username === username);
  assert.ok(account, 'required test account exists');
  return sessionFrom(await expected(post('/auth/login', {username, password: account.password}), 303, 'member sign-in'));
};
const feedback = (session, changes = {}) => ({
  csrf: session.me.csrf,
  submissionId: crypto.randomUUID(),
  messenger: 'telegram',
  contact: '@visitor_2026',
  category: 'question',
  message: 'Why was the rear propeller configuration selected?',
  page: '/team',
  ...changes,
});
const submit = (session, fields = feedback(session), extraHeaders = {}) => post('/auth/feedback', fields, session.cookie, extraHeaders);
const rows = () => db.sqlite.prepare('SELECT COUNT(*) AS n FROM hpa_feedback').get().n;
const stored = id => db.sqlite.prepare('SELECT * FROM hpa_feedback WHERE id=?').get(id);
const denyNoLeak = async (promise, status, secret, message) => {
  const response = await expected(promise, status, message);
  assert.ok(!(await response.text()).includes(secret), message + ': no submitted text leaked');
};

try {
  for (const lang of ['fa', 'en']) {
    const html = await (await expected(request('/login?lang=' + lang), 200, 'bilingual login')).text();
    assert.ok(html.includes('action="/auth/guest"'), 'guest action is discoverable before login');
    assert.match(html, new RegExp('lang="' + lang + '"'));
  }
  await expected(post('/auth/guest', {}, '', {Origin: 'https://attacker.invalid'}), 403, 'cross-origin guest creation rejected');
  await expected(request('/auth/guest', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'next=%2F'}), 403, 'origin-less guest creation rejected');
  await expected(request('/auth/guest', {method: 'POST', headers: {Origin: origin, 'Content-Type': 'application/json'}, body: '{}'}), 400, 'guest endpoint rejects unsupported body');
  const redirect = await expected(post('/auth/guest', {next: '//attacker.invalid'}), 303, 'guest session with unsafe redirect');
  assert.equal(redirect.headers.get('Location'), '/', 'guest return URL cannot leave the site');

  const admin = await member('admin');
  const ta = await member('ta');
  const visitor = await guest();
  assert.equal(visitor.me.username, 'guest');
  assert.equal(visitor.me.role, 'guest');
  assert.equal(visitor.me.activityTracked, false, 'anonymous browsing is not professor/TA telemetry');
  assert.match(visitor.me.csrf, /^[a-f0-9]{32,}$/);
  assert.equal(visitor.me.expires, Math.floor(now / 1000) + 8 * 3600);
  assert.notEqual(visitor.cookie, admin.cookie);
  const visitCount = db.sqlite.prepare('SELECT COUNT(*) AS n FROM hpa_access_events').get().n;
  assert.equal(visitCount, 1, 'only the named TA login is tracked');
  for (const path of ['/', '/team', '/business', '/models/pusher-refined.json', '/app.js']) {
    const result = await expected(request(path, {headers: {Cookie: visitor.cookie}}), 200, 'guest reads project: ' + path);
    assert.match(result.headers.get('Cache-Control'), /no-store/, 'guest asset auth remains uncached');
  }
  const existing = await expected(post('/auth/guest', {next: '/team?lang=en', lang: 'en'}, admin.cookie), 303, 'guest action preserves existing admin');
  assert.equal(existing.headers.get('Location'), '/team?lang=en');
  assert.equal(existing.headers.get('Set-Cookie'), null, 'guest action does not replace or downgrade admin token');
  assert.equal((await (await request('/auth/me', {headers: {Cookie: admin.cookie}})).json()).role, 'admin');

  const secret = 'private-feedback-marker-2026';
  const payload = feedback(visitor, {
    message: 'پیشنهاد من برای طراحی بال — ' + secret + '\n<img src=x onerror=alert("review")> & "quoted"',
    username: 'admin', role: 'admin', status: 'reviewed',
  });
  await expected(post('/auth/feedback', payload), 401, 'feedback requires a session');
  await expected(submit(visitor, {...payload, csrf: 'wrong'}), 403, 'feedback CSRF enforced');
  await expected(submit(visitor, payload, {Origin: 'https://attacker.invalid'}), 403, 'feedback Origin enforced');
  await expected(request('/auth/feedback', {method: 'POST', headers: {Cookie: visitor.cookie, 'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams(payload)}), 403, 'feedback requires Origin header');
  assert.equal(rows(), 0, 'unauthorized requests do not write feedback');

  const created = await expected(submit(visitor, payload), 201, 'guest can send feedback');
  const result = await created.json();
  assert.equal(result.ok, true);
  assert.equal(result.id, payload.submissionId);
  const row = stored(result.id);
  assert.equal(row.username, 'guest', 'identity cannot be forged through posted fields');
  assert.equal(row.status, 'new', 'review state cannot be forged through posted fields');
  assert.equal(row.message, payload.message, 'Unicode and newlines retained in storage');
  assert.equal(row.page, payload.page);
  assert.equal(row.messenger, 'telegram');
  assert.ok(row.session_digest && !visitor.cookie.includes(row.session_digest), 'feedback stores digest, never raw cookie token');
  const beforeRetry = rows();
  const retry = await expected(submit(visitor, payload), 200, 'same-session retry is idempotent');
  assert.equal((await retry.json()).id, result.id);
  assert.equal(rows(), beforeRetry, 'retry creates no second message');
  await expected(submit(visitor, {...payload, message: 'Different message with an existing submission id.'}), 409, 'same id with changed content is a conflict');
  assert.equal(stored(result.id).message, payload.message, 'conflicting retry cannot mutate original text');
  const secondVisitor = await guest();
  await denyNoLeak(submit(secondVisitor, {...payload, csrf: secondVisitor.me.csrf}), 409, secret, 'another guest cannot claim submission UUID');
  assert.notEqual(secondVisitor.cookie, visitor.cookie, 'each guest browser has separate session');

  for (const actor of [visitor, ta]) {
    for (const path of ['/admin/feedback', '/admin/feedback?lang=en', '/admin/activity']) {
      await denyNoLeak(request(path, {headers: {Cookie: actor.cookie}}), 403, secret, 'non-admin denied ' + path);
    }
    await expected(post('/auth/revoke', {csrf: actor.me.csrf, username: 'admin'}, actor.cookie), 403, 'non-admin cannot revoke users');
    await expected(post('/admin/feedback/status', {csrf: actor.me.csrf, id: result.id, status: 'reviewed'}, actor.cookie), 403, 'non-admin cannot review messages');
  }
  await expected(post('/auth/activity', {csrf: visitor.me.csrf, id: crypto.randomUUID(), page: 'team', section: 'page', kind: 'open', seq: '0', total: '0', context: JSON.stringify({layout: 'pusher', design: 'refined', language: 'fa', variant: ''})}, visitor.cookie), 403, 'guest cannot write tracked activity');
  await denyNoLeak(request('/admin/feedback'), 401, secret, 'unauthenticated inbox denied');
  for (const path of ['/account', '/auth/me', '/team']) {
    const text = await (await expected(request(path, {headers: {Cookie: visitor.cookie}}), 200, 'guest standard page')).text();
    assert.ok(!text.includes(secret), 'feedback never appears outside admin inbox');
  }

  for (const lang of ['fa', 'en']) {
    const inbox = await expected(request('/admin/feedback?lang=' + lang, {headers: {Cookie: admin.cookie}}), 200, 'admin reads inbox ' + lang);
    assert.match(inbox.headers.get('Cache-Control'), /no-store/);
    const html = await inbox.text();
    assert.match(html, new RegExp('lang="' + lang + '"'));
    assert.match(html, new RegExp('dir="' + (lang === 'fa' ? 'rtl' : 'ltr') + '"'));
    assert.ok(html.includes(secret), 'stored feedback visible to administrator');
    assert.ok(html.includes('visitor_2026'), 'contact visible to administrator');
    assert.ok(!html.includes('<img src=x'), 'message cannot create executable markup');
    assert.ok(html.includes('&lt;img'), 'message markup is escaped rather than dropped');
    assert.ok(!html.includes(row.session_digest), 'session digests are not exposed to inbox UI');
    assert.ok(!/href=["'](?:javascript:|tg:|https?:\/\/(?:t\.me|ble\.ir)\/visitor_2026)/i.test(html), 'contact is displayed as text, not an automatic external target');
  }
  const changeStatus = (fields = {}, headers = {}) => post('/admin/feedback/status', {csrf: admin.me.csrf, id: result.id, status: 'reviewed', lang: 'en', ...fields}, admin.cookie, headers);
  await expected(changeStatus({csrf: 'wrong'}), 403, 'review action CSRF enforced');
  await expected(changeStatus({}, {Origin: 'https://attacker.invalid'}), 403, 'review action Origin enforced');
  await expected(changeStatus({status: 'deleted'}), 400, 'only supported review statuses accepted');
  const reviewed = await expected(changeStatus(), 303, 'admin marks message reviewed');
  assert.equal(new URL(reviewed.headers.get('Location'), origin).pathname, '/admin/feedback');
  assert.equal(new URL(reviewed.headers.get('Location'), origin).searchParams.get('lang'), 'en', 'review action retains inbox language');
  assert.equal(stored(result.id).status, 'reviewed');
  await expected(changeStatus({status: 'new', lang: 'fa'}), 303, 'admin can restore new status');
  assert.equal(stored(result.id).status, 'new');

  const validationVisitor = await guest();
  const invalidFields = [
    {submissionId: 'not-a-uuid'},
    {messenger: 'email'},
    {contact: ''},
    {contact: 'https://t.me/user'},
    {contact: '<script>alert(1)</script>'},
    {contact: 'has spaces'},
    {category: 'other'},
    {message: 'abcd'},
    {message: ' '.repeat(20)},
    {message: 'س'.repeat(3001)},
    {page: '/admin/feedback'},
    {page: 'https://attacker.invalid/'},
    {page: '//attacker.invalid/'},
  ];
  const beforeValidation = rows();
  for (const fields of invalidFields) await expected(submit(validationVisitor, feedback(validationVisitor, fields)), 400, 'invalid feedback field rejected: ' + Object.keys(fields)[0]);
  await expected(request('/auth/feedback', {method: 'POST', headers: {Origin: origin, Cookie: validationVisitor.cookie, 'Content-Type': 'application/json'}, body: '{}'}), 400, 'feedback accepts only supported forms');
  assert.equal(rows(), beforeValidation, 'invalid submissions do not insert rows');
  const unicode = feedback(validationVisitor, {messenger: 'bale', contact: 'reviewer_2026', category: 'suggestion', message: 'س'.repeat(3000), page: '/business'});
  await expected(submit(validationVisitor, unicode), 201, 'maximum-length Persian message survives URL encoding');
  assert.equal(stored(unicode.submissionId).message.length, 3000);
  assert.equal(stored(unicode.submissionId).messenger, 'bale');
  const minimum = feedback(validationVisitor, {message: 'abcde', category: 'criticism'});
  await expected(submit(validationVisitor, minimum), 201, 'minimum message length accepted');
  await expected(submit(ta, feedback(ta, {message: 'TA account can also leave a question.'})), 201, 'ordinary authenticated users can send feedback');
  await expected(submit(admin, feedback(admin, {message: 'Administrator feedback uses the same validation.'})), 201, 'admin may use feedback form');

  const limitedVisitor = await guest();
  const submissions = Array.from({length: 5}, (_, i) => feedback(limitedVisitor, {message: 'Distinct feedback message number ' + i}));
  for (const fields of submissions) await expected(submit(limitedVisitor, fields), 201, 'within session submission budget');
  const atLimit = rows();
  await expected(submit(limitedVisitor, submissions[0]), 200, 'retry remains idempotent at submission limit');
  assert.equal(rows(), atLimit, 'idempotent retry at limit does not insert');
  const rateLimited = await expected(submit(limitedVisitor), 429, 'sixth new submission in ten minutes rejected');
  assert.ok(Number(rateLimited.headers.get('Retry-After')) > 0, 'rate response includes retry guidance');
  assert.equal(rows(), atLimit, 'rate-limited message not inserted');
  await expected(submit(secondVisitor, feedback(secondVisitor)), 201, 'separate guest sessions do not share a five-message allowance');
  now += 601_000;
  await expected(submit(limitedVisitor, feedback(limitedVisitor)), 201, 'submission allowance resets after ten minutes');

  const expiring = await guest();
  const expiringTime = expiring.me.expires;
  now = expiringTime * 1000 - 1000;
  await expected(request('/auth/me', {headers: {Cookie: expiring.cookie}}), 200, 'guest session valid before expiry');
  now = expiringTime * 1000;
  await expected(request('/auth/me', {headers: {Cookie: expiring.cookie}}), 401, 'guest session expires at eight hours');
  await expected(submit(expiring), 401, 'expired guest cannot submit feedback');

  const freshAdmin = await member('admin');
  const logoutGuest = await guest();
  await expected(post('/auth/logout', {csrf: 'wrong'}, logoutGuest.cookie), 403, 'guest logout requires CSRF');
  const logout = await expected(post('/auth/logout', {csrf: logoutGuest.me.csrf}, logoutGuest.cookie), 303, 'guest can sign out');
  assert.match(logout.headers.get('Set-Cookie'), /Max-Age=0/);
  await expected(request('/models/pusher-refined.json', {headers: {Cookie: logoutGuest.cookie}}), 401, 'signed-out guest loses asset access');
  const revokedA = await guest();
  const revokedB = await guest();
  await expected(post('/auth/revoke', {csrf: freshAdmin.me.csrf, username: 'guest'}, freshAdmin.cookie), 303, 'administrator can revoke all guest sessions');
  for (const actor of [revokedA, revokedB]) await expected(request('/auth/me', {headers: {Cookie: actor.cookie}}), 401, 'guest revocation invalidates all guest tokens');
  assert.equal(stored(result.id).message, payload.message, 'session revocation does not delete feedback');
  await expected(request('/admin/feedback?lang=en', {headers: {Cookie: freshAdmin.cookie}}), 200, 'guest revocation preserves administrator session');
  for (const account of accounts) assert.ok(!source.includes(account.password), 'deployment never embeds plaintext account passwords');

  console.log(`PASS: ${checks} guest/feedback HTTP checks; cookie security and expiry; preserved admin; guest asset access and role isolation; Origin/CSRF; Unicode/limits; trusted identity; duplicate retries and ownership; bilingual escaped inbox; admin review state; per-session throttling; logout/revocation; no network or production records.`);
} finally {
  Date.now = realNow;
  db.sqlite.close();
}
