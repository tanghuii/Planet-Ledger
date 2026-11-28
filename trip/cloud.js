'use strict';

const RELAY = 'https://planet.tanghui.app';
const USER_DOMAIN = '@users.planet.tanghui.app';
const ls = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
const C = { session: null, nick: '', state: 'off', msg: '', last: 0, dirty: ls.get('trip.dirty', {}), v: 0, since: ls.get('trip.since', ''), running: null, again: false, t: 0 };
const enc = encodeURIComponent;
const persist = () => { ls.set('trip.dirty', C.dirty); ls.set('trip.since', C.since); };
const meta = (t) => ({ name: t.name, cur: t.cur, planet: t.planet, members: t.members, ...(t.linked ? { linked: t.linked } : {}) });
const isUserAcct = () => (C.session?.email ?? '').endsWith(USER_DOMAIN);
const myName = () => C.nick || C.session?.name || (isUserAcct() ? '用户名账号' : C.session?.email ?? '');
const shortName = () => C.nick || C.session?.name || (isUserAcct() ? '' : (C.session?.email ?? '').split('@')[0]);

const loadSession = () => { C.session = ls.get('hl.session', null); };
function saveSession(o) {
  C.session = { access: o.access_token, refresh: o.refresh_token, expires: Date.now() + (o.expires_in ?? 3600) * 1000, user: o.user.id, email: o.user.email ?? '', name: o.user.user_metadata?.username || '' };
  ls.set('hl.session', C.session);
}
const NICK_ID = 14;
async function loadNick() {
  try {
    const [r] = await api('GET', `/rest/v1/records?select=data&kind=eq.setting&id=eq.${NICK_ID}&deleted=is.false`);
    C.nick = String(r?.data?.value ?? '').trim();
  } catch (e) {}
}
async function setNick(nick) {
  nick = nick.trim().slice(0, 20);
  if (!nick || nick === C.nick) return;
  await api('POST', '/rest/v1/records?on_conflict=user_id,kind,id', [{ user_id: C.session.user, kind: 'setting', id: NICK_ID, deleted: false, data: { id: NICK_ID, key: 'nickname', value: nick } }], { prefer: 'resolution=merge-duplicates,return=minimal' });
  C.nick = nick;
}

function bases() {
  const d = CLOUD.url.replace(/\/+$/, '');
  return ls.get('hl.apiBase', '') === 'direct' ? [d, RELAY] : [RELAY, d];
}
async function cfetch(path, init) {
  let last;
  for (const b of bases()) {
    try { const r = await fetch(b + path, init); ls.set('hl.apiBase', b === RELAY ? 'relay' : 'direct'); return r; } catch (e) { last = e; }
  }
  throw last;
}
const ERRS = [
  [/invalid login/i, '用户名或密码不正确。'], [/username taken/i, '该用户名已被注册。'], [/bad username/i, '用户名须为 2–20 个字符，且不含空格、@ 和 /。'],
  [/weak password|password.*(weak|at least)/i, '密码至少 6 位。'], [/trip not found/i, '该账本不存在或已删除。'], [/not confirmed/i, '邮箱尚未验证，请点击邮件中的确认链接。'],
  [/rate limit|too many|security purposes/i, '操作过于频繁，请几分钟后再试。'], [/only the owner/i, '仅创建人可删除账本。'],
];
async function api(method, path, body, { auth = true, prefer } = {}) {
  const headers = { apikey: CLOUD.key, 'Content-Type': 'application/json', Authorization: `Bearer ${auth ? await token() : CLOUD.key}` };
  if (prefer) headers.Prefer = prefer;
  let r;
  try { r = await cfetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined }); }
  catch (e) { throw Object.assign(new Error('无法连接云端，请检查网络。'), { offline: true }); }
  const text = await r.text();
  const j = text ? (() => { try { return JSON.parse(text); } catch (e) { return null; } })() : null;
  if (!r.ok) {
    const msg = j?.msg || j?.error_description || j?.message || text.slice(0, 200);
    const hit = ERRS.find(([re]) => re.test(msg));
    if (hit) throw Object.assign(new Error(hit[1]), { status: r.status });
    if (r.status === 401 && auth) { signOut(); refresh(); throw new Error('登录已失效，请重新登录。'); }
    throw Object.assign(new Error(`云端出错（${r.status}）：${msg}`), { status: r.status });
  }
  return j;
}
async function token() {
  let s = C.session;
  if (!s) throw new Error('暂未登录。');
  const f = ls.get('hl.session', null);
  if (f?.user === s.user && f.expires > s.expires) C.session = s = f;
  if (Date.now() < s.expires - 60000) return s.access;
  saveSession(await api('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh }, { auth: false }));
  return C.session.access;
}

async function userEmail(name) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name.trim().toLowerCase()));
  return 'u' + [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32) + USER_DOMAIN;
}
async function signIn(id, pass) {
  const email = id.includes('@') ? id.trim() : await userEmail(id);
  saveSession(await api('POST', '/auth/v1/token?grant_type=password', { email, password: pass }, { auth: false }));
}
async function signUp(name, pass) {
  await api('POST', '/rest/v1/rpc/trip_signup', { username: name.trim(), password: pass }, { auth: false });
  await signIn(name, pass);
}
function signOut() {
  ls.set('hl.session', null);
  forget();
}
function forget() {
  C.session = null; C.nick = ''; C.state = 'off';
  S.trips = []; S.tid = null;
  C.dirty = {}; C.since = ''; persist(); ls.set('trip.user', null); save();
}

function mark(k) { if (!C.session) return; C.dirty[k] = ++C.v; persist(); schedule(); }
const markMeta = (t) => mark(`t|${t.id}`);
const markItem = (t, iid) => mark(`i|${t.id}|${iid}`);
function drop(t) {
  S.trips = S.trips.filter((x) => x !== t);
  for (const k of Object.keys(C.dirty)) if (k.split('|')[1] === t.id) delete C.dirty[k];
  if (S.tid === t.id) S.tid = null;
}

async function afterLogin() {
  const prev = ls.get('trip.user', null), me = C.session.user;
  if (prev && prev !== me) {
    const codes = S.trips.filter((t) => t.cloud).map((t) => t.cloud.code);
    for (const t of S.trips.filter((x) => x.cloud)) drop(t);
    C.dirty = {}; C.since = '';
    for (const c of codes) { try { await api('POST', '/rest/v1/rpc/join_trip', { c }); } catch (e) {} }
  }
  ls.set('trip.user', me); ls.set('trip.seen', true);
  await loadNick();
  for (const t of S.trips.filter((x) => !x.cloud)) C.dirty[`t|${t.id}`] = ++C.v;
  persist(); save();
  await sync();
}

async function createRemote(t) {
  try {
    const [r] = await api('POST', '/rest/v1/trips?select=code,owner', [{ id: t.id, data: meta(t) }], { prefer: 'return=representation' });
    t.cloud = { code: r.code, owner: r.owner };
  } catch (e) {
    if (e.status !== 409) throw e;
    const old = t.id;
    t.id = newId();
    if (S.tid === old) S.tid = t.id;
    return createRemote(t);
  }
  for (const x of t.items) C.dirty[`i|${t.id}|${x.id}`] = ++C.v;
  save(); persist();
}
async function push() {
  for (const k of Object.keys(C.dirty).filter((k) => k[0] === 't')) {
    const v = C.dirty[k], t = S.trips.find((x) => x.id === k.slice(2));
    if (t && !t.cloud) await createRemote(t);
    else if (t) await api('PATCH', `/rest/v1/trips?id=eq.${enc(t.id)}`, { data: meta(t) }, { prefer: 'return=minimal' });
    if (C.dirty[k] === v) delete C.dirty[k];
    persist();
  }
  const rows = [], done = [];
  for (const [k, v] of Object.entries(C.dirty)) {
    if (k[0] !== 'i') continue;
    const [, tid, iid] = k.split('|'), t = S.trips.find((x) => x.id === tid);
    if (!t) { delete C.dirty[k]; continue; }
    if (!t.cloud) continue;
    const it = t.items.find((x) => x.id === iid);
    rows.push({ trip_id: tid, id: iid, data: it ?? {}, deleted: !it });
    done.push([k, v]);
  }
  for (let i = 0; i < rows.length; i += 200) {
    await api('POST', '/rest/v1/trip_items?on_conflict=trip_id,id', rows.slice(i, i + 200), { prefer: 'resolution=merge-duplicates,return=minimal' });
  }
  for (const [k, v] of done) if (C.dirty[k] === v) delete C.dirty[k];
  persist();
}
async function pages(path) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const r = await api('GET', `${path}&order=updated_at.asc&offset=${from}&limit=1000`);
    out.push(...r);
    if (r.length < 1000) return out;
  }
}
async function pull() {
  const rows = await api('GET', '/rest/v1/trips?select=id,code,owner,data,deleted,updated_at');
  const seen = new Set(), fresh = [];
  let changed = false;
  for (const r of rows) {
    seen.add(r.id);
    let t = S.trips.find((x) => x.id === r.id);
    if (r.deleted) { if (t) { drop(t); changed = true; } continue; }
    if (!t) { t = { id: r.id, items: [], created: Date.parse(r.updated_at), updated: Date.parse(r.updated_at) }; S.trips.push(t); fresh.push(r.id); changed = true; }
    t.cloud = { code: r.code, owner: r.owner };
    if (!C.dirty[`t|${r.id}`] && JSON.stringify(r.data) !== JSON.stringify(meta(t))) { Object.assign(t, r.data); changed = true; }
  }
  for (const t of S.trips.filter((x) => x.cloud && !seen.has(x.id))) { drop(t); changed = true; }
  const sel = '/rest/v1/trip_items?select=trip_id,id,data,deleted,updated_at';
  const items = C.since ? await pages(`${sel}&updated_at=gt.${enc(new Date(Date.parse(C.since) - 3000).toISOString())}`) : await pages(sel + '&deleted=is.false');
  if (C.since && fresh.length) items.push(...await pages(`${sel}&deleted=is.false&trip_id=in.(${fresh.map((id) => `"${id}"`).join(',')})`));
  let max = C.since;
  for (const r of items) {
    if (!max || r.updated_at > max) max = r.updated_at;
    const t = S.trips.find((x) => x.id === r.trip_id);
    if (!t || C.dirty[`i|${r.trip_id}|${r.id}`]) continue;
    const i = t.items.findIndex((x) => x.id === r.id), nx = { ...r.data, id: r.id };
    if (r.deleted) { if (i >= 0) { t.items.splice(i, 1); changed = true; } continue; }
    if (i < 0) t.items.push(nx); else if (JSON.stringify(t.items[i]) !== JSON.stringify(nx)) t.items[i] = nx; else continue;
    t.updated = Math.max(t.updated ?? 0, Date.parse(r.updated_at));
    changed = true;
  }
  C.since = max; persist(); save();
  return changed;
}

function setState(s, msg = '') {
  C.state = s; C.msg = msg;
  if (s === 'ok') C.last = Date.now();
  for (const el of document.querySelectorAll('.sync')) { el.dataset.s = s; el.title = syncLabel(); }
}
function syncLabel() {
  return { off: '未登录', busy: '同步中…', ok: '已同步', offline: '离线，联网后自动同步', err: '同步失败：' + C.msg }[C.state];
}
function sync() {
  if (!C.session) return Promise.resolve();
  if (C.running) { C.again = true; return C.running; }
  C.running = (async () => {
    setState('busy');
    try { await push(); const ch = await pull(); setState('ok'); if (ch) refresh(); }
    catch (e) { if (C.session) setState(e.offline ? 'offline' : 'err', e.message); }
    finally { C.running = null; if (C.again) { C.again = false; sync(); } }
  })();
  return C.running;
}
function schedule(ms = 600) { clearTimeout(C.t); C.t = setTimeout(sync, ms); }
function refresh() { if (!S.m || S.m.type === 'account') render(); }

async function joinCode(code) {
  const id = await api('POST', '/rest/v1/rpc/join_trip', { c: code });
  await sync();
  return id;
}
const peek = (code) => api('POST', '/rest/v1/rpc/peek_trip', { c: code }, { auth: false });
async function removeRemote(t) {
  if (!t.cloud || !C.session) return;
  if (t.cloud.owner === C.session.user) await api('PATCH', `/rest/v1/trips?id=eq.${enc(t.id)}`, { deleted: true }, { prefer: 'return=minimal' });
  else await api('DELETE', `/rest/v1/trip_members?trip_id=eq.${enc(t.id)}&user_id=eq.${enc(C.session.user)}`, null, { prefer: 'return=minimal' });
}

setInterval(() => { if (C.session && document.visibilityState === 'visible') sync(); }, 15000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
window.addEventListener('online', () => sync());
window.addEventListener('storage', (e) => {
  if (e.key !== 'hl.session') return;
  const s = ls.get('hl.session', null);
  if (s?.user === C.session?.user) { if (s) C.session = s; return; }
  if (!s) { forget(); S.m = null; render(); return; }
  C.session = s; render(); afterLogin();
});
