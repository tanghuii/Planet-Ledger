'use strict';

const RELAY = 'https://planet.tanghui.app';
const ls = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
/** ai-core.js 用的读本地存储（AI 密钥和行星记账共用）。 */
const store = ls;
const C = { session: null, nick: '', planet: '', nickLoaded: false, reqs: [], google: false, state: 'off', msg: '', last: 0, dirty: ls.get('trip.dirty', {}), v: 0, since: ls.get('trip.since', ''), running: null, again: false, t: 0 };
const enc = encodeURIComponent;
const persist = () => { ls.set('trip.dirty', C.dirty); ls.set('trip.since', C.since); };
const meta = (t) => ({ name: t.name, cur: t.cur, planet: t.planet, members: t.members, ...(t.settle ? { settle: t.settle } : {}), ...(t.dest?.length ? { dest: t.dest } : {}), ...(t.start != null ? { start: t.start, end: t.end ?? '' } : {}), ...(t.places ? { places: t.places } : {}), ...(t.linked ? { linked: t.linked } : {}) });
const myName = () => C.nick || C.session?.email || '';
const shortName = () => C.nick || (C.session?.email ?? '').split('@')[0];

const loadSession = () => { C.session = ls.get('hl.session', null); };
function saveSession(o) {
  C.session = { access: o.access_token, refresh: o.refresh_token, expires: Date.now() + (o.expires_in ?? 3600) * 1000, user: o.user.id, email: o.user.email ?? '' };
  ls.set('hl.session', C.session);
}
const NICK_ID = 14;
/** 自己的星球（和行星记账「我的星球」同一项设置：value 是星球的 key，如 earth）。 */
const PLANET_ID = 12;
async function loadNick() {
  try {
    const rows = await api('GET', `/rest/v1/records?select=id,data&kind=eq.setting&id=in.(${NICK_ID},${PLANET_ID},13)&deleted=is.false`);
    C.nick = String(rows.find((r) => r.id === NICK_ID)?.data?.value ?? '').trim();
    C.planet = String(rows.find((r) => r.id === PLANET_ID)?.data?.value ?? '').trim().toLowerCase();
    C.nickLoaded = true;
    let a = rows.find((r) => r.id === 13)?.data?.value;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { a = null; } }
    if (Number.isInteger(Number(a?.ym)) && Number.isInteger(Number(a?.i))) C.monthAnchor = { ym: Number(a.ym), i: ((Number(a.i) % 9) + 9) % 9 };
  } catch (e) {}
}
async function setNick(nick) {
  nick = nick.trim().slice(0, 20);
  if (!nick || nick === C.nick) return;
  await api('POST', '/rest/v1/records?on_conflict=user_id,kind,id', [{ user_id: C.session.user, kind: 'setting', id: NICK_ID, deleted: false, data: { id: NICK_ID, key: 'nickname', value: nick } }], { prefer: 'resolution=merge-duplicates,return=minimal' });
  C.nick = nick;
}
async function setPlanet(key) {
  if (!key || key === C.planet) return;
  await api('POST', '/rest/v1/records?on_conflict=user_id,kind,id', [{ user_id: C.session.user, kind: 'setting', id: PLANET_ID, deleted: false, data: { id: PLANET_ID, key: 'planet', value: key } }], { prefer: 'resolution=merge-duplicates,return=minimal' });
  C.planet = key;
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
// [匹配云端原话, 中文, English]：抛错时按当前语言取
const ERRS = [
  [/invalid login/i, '邮箱或密码不正确。', 'Wrong email or password.'], [/unable to validate email|invalid.*email/i, '请填写正确的邮箱。', 'Please enter a valid email.'], [/only the owner can approve/i, '仅创建人可审批。', 'Only the trip owner can approve.'], [/request_join|decide_request|PGRST202/i, '服务端尚未完成更新，暂不可用。', 'Not available yet: the server has not been updated.'],
  [/weak password|password.*(weak|at least)/i, '密码至少 6 位。', 'Password needs at least 6 characters.'], [/trip not found/i, '该账本不存在或已删除。', 'This trip does not exist or was deleted.'], [/not confirmed/i, '邮箱尚未验证，请点击邮件中的确认链接。', 'Email not verified yet. Open the confirmation link in the email.'],
  [/rate limit|too many|security purposes/i, '操作过于频繁，请几分钟后再试。', 'Too many attempts. Try again in a few minutes.'], [/only the owner/i, '仅创建人可删除账本。', 'Only the trip owner can delete it.'],
];
async function api(method, path, body, { auth = true, prefer } = {}) {
  const headers = { apikey: CLOUD.key, 'Content-Type': 'application/json', Authorization: `Bearer ${auth ? await token() : CLOUD.key}` };
  if (prefer) headers.Prefer = prefer;
  let r;
  try { r = await cfetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined }); }
  catch (e) { throw Object.assign(new Error(tr('无法连接云端，请检查网络。', 'Cannot reach the cloud. Check your connection.')), { offline: true }); }
  const text = await r.text();
  const j = text ? (() => { try { return JSON.parse(text); } catch (e) { return null; } })() : null;
  if (!r.ok) {
    const msg = j?.msg || j?.error_description || j?.message || text.slice(0, 200);
    const hit = ERRS.find(([re]) => re.test(msg));
    if (hit) throw Object.assign(new Error(tr(hit[1], hit[2])), { status: r.status });
    if (r.status === 401 && auth) { signOut(); refresh(); throw new Error(tr('登录已失效，请重新登录。', 'Session expired. Please sign in again.')); }
    throw Object.assign(new Error(tr(`云端出错（${r.status}）：${msg}`, `Cloud error (${r.status}): ${msg}`)), { status: r.status });
  }
  return j;
}
async function token() {
  let s = C.session;
  if (!s) throw new Error(tr('暂未登录。', 'Not signed in.'));
  const f = ls.get('hl.session', null);
  if (f?.user === s.user && f.expires > s.expires) C.session = s = f;
  if (Date.now() < s.expires - 60000) return s.access;
  saveSession(await api('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh }, { auth: false }));
  return C.session.access;
}

const HERE = encodeURIComponent(location.origin + location.pathname);
async function signIn(email, pass) {
  saveSession(await api('POST', '/auth/v1/token?grant_type=password', { email: email.trim(), password: pass }, { auth: false }));
}
async function signUp(email, pass) {
  const o = await api('POST', `/auth/v1/signup?redirect_to=${HERE}`, { email: email.trim(), password: pass }, { auth: false });
  if (o?.access_token) { saveSession(o); return 'in'; }
  if (Array.isArray(o?.identities) && !o.identities.length) throw new Error(tr('该邮箱已注册，请直接登录或找回密码。', 'This email is already registered. Sign in or reset your password.'));
  return 'sent';
}
const resendSignup = (email) => api('POST', `/auth/v1/resend?redirect_to=${HERE}`, { type: 'signup', email: email.trim() }, { auth: false });
const googleUrl = () => `${CLOUD.url.replace(/\/+$/, '')}/auth/v1/authorize?provider=google&redirect_to=${HERE}`;
async function loadAuthSettings() {
  try { const r = await cfetch('/auth/v1/settings', { headers: { apikey: CLOUD.key } }); C.google = !!(await r.json())?.external?.google; } catch (e) {}
}
async function adoptLinkSession() {
  const p = new URLSearchParams(location.hash.slice(1)), access = p.get('access_token');
  if (p.get('error')) { history.replaceState(null, '', location.pathname); setTimeout(() => toast(p.get('error') === 'access_denied' ? tr('已取消登录。', 'Sign-in cancelled.') : tr('登录未完成，请重试。', 'Sign-in did not finish. Please try again.')), 300); return false; }
  if (!access) return false;
  history.replaceState(null, '', location.pathname);
  try {
    const r = await cfetch('/auth/v1/user', { headers: { apikey: CLOUD.key, Authorization: `Bearer ${access}` } });
    if (!r.ok) return false;
    saveSession({ access_token: access, refresh_token: p.get('refresh_token'), expires_in: Number(p.get('expires_in')) || 3600, user: await r.json() });
    return p.get('type') || 'oauth';
  } catch (e) { return false; }
}
function signOut() {
  ls.set('hl.session', null);
  forget();
}
function forget() {
  C.session = null; C.nick = ''; C.planet = ''; C.nickLoaded = false; C.reqs = []; C.ledgerInfo = null; C.monthAnchor = null; C.state = 'off';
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
  if (prev && prev !== me) { S.trips = []; S.tid = null; C.dirty = {}; C.since = ''; }
  ls.set('trip.user', me); ls.set('trip.seen', true);
  await loadNick();
  if (typeof resumeInvite === 'function') await resumeInvite();
  for (const t of S.trips.filter((x) => !x.cloud)) C.dirty[`t|${t.id}`] = ++C.v;
  persist(); save();
  await sync();
  if (typeof maybeWelcome === 'function') maybeWelcome();
}

async function createRemote(t) {
  try {
    const [r] = await api('POST', `/rest/v1/trips?select=code,owner${C.noNum ? '' : ',num'}`, [{ id: t.id, data: meta(t) }], { prefer: 'return=representation' });
    t.cloud = { code: r.code, owner: r.owner, num: r.num };
  } catch (e) {
    if (!C.noNum && /num/.test(e.message)) { C.noNum = true; return createRemote(t); }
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
  let rows;
  try { rows = await api('GET', `/rest/v1/trips?select=id,code,owner,${C.noNum ? '' : 'num,'}data,deleted,updated_at`); }
  catch (e) { if (C.noNum || !/num/.test(e.message)) throw e; C.noNum = true; rows = await api('GET', '/rest/v1/trips?select=id,code,owner,data,deleted,updated_at'); }
  const seen = new Set(), fresh = [];
  let changed = false;
  for (const r of rows) {
    seen.add(r.id);
    let t = S.trips.find((x) => x.id === r.id);
    if (r.deleted) { if (t) { drop(t); changed = true; } continue; }
    if (!t) { t = { id: r.id, items: [], created: Date.parse(r.updated_at), updated: Date.parse(r.updated_at) }; S.trips.push(t); fresh.push(r.id); changed = true; }
    t.cloud = { code: r.code, owner: r.owner, num: r.num };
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
  // 名单和真正能进账本的人对齐：退出了、被移除或注销了账号的人，不再算「已加入」
  let mem = null;
  try { mem = await api('GET', '/rest/v1/trip_members?select=trip_id,user_id'); } catch (e) {}
  if (mem) {
    const by = new Map();
    for (const r of mem) { if (!by.has(r.trip_id)) by.set(r.trip_id, new Set()); by.get(r.trip_id).add(r.user_id); }
    for (const t of S.trips) {
      if (!t.cloud || C.dirty[`t|${t.id}`] || !by.has(t.id)) continue;
      const alive = new Set([...by.get(t.id), t.cloud.owner, C.session.user]);
      if (dropGone(t, alive)) { C.dirty[`t|${t.id}`] = ++C.v; changed = true; schedule(1500); }
    }
  }
  C.since = max; persist(); save();
  return changed;
}
/** 名单里有账号、但已经进不了这个账本的人：没有相关账单就从名单去掉；有账单就留下名字，只是不再算已加入。 */
function dropGone(t, alive) {
  let ch = false;
  for (const m of [...t.members]) {
    if (!m.uid || alive.has(m.uid)) continue;
    if (used(t, m.id)) delete m.uid; else t.members = t.members.filter((x) => x !== m);
    ch = true;
  }
  return ch;
}
/** 创建人把已加入的人从名单里移除：同时收回他进入账本的权限。 */
async function kick(t, list) {
  if (!t.cloud || t.cloud.owner !== C.session?.user) return;
  for (const p of list) await api('DELETE', `/rest/v1/trip_members?trip_id=eq.${enc(t.id)}&user_id=eq.${enc(p.uid)}`, null, { prefer: 'return=minimal' }).catch(() => {});
}

function setState(s, msg = '') {
  C.state = s; C.msg = msg;
  if (s === 'ok') C.last = Date.now();
  for (const el of document.querySelectorAll('.sync')) { el.dataset.s = s; el.title = syncLabel(); }
}
function syncLabel() {
  return { off: tr('未登录', 'Signed out'), busy: tr('同步中…', 'Syncing…'), ok: tr('已同步', 'Synced'), offline: tr('离线，联网后自动同步', 'Offline. Syncs when back online.'), err: tr('同步失败：', 'Sync failed: ') + C.msg }[C.state];
}
function sync() {
  if (!C.session) return Promise.resolve();
  if (C.running) { C.again = true; return C.running; }
  C.running = (async () => {
    setState('busy');
    try { await push(); const ch = await pull(); const rq = await pullRequests(); setState('ok'); if (ch || rq) refresh(); }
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
async function pullRequests() {
  const before = JSON.stringify(C.reqs);
  try { C.reqs = await api('GET', '/rest/v1/trip_requests?select=trip_id,user_id,trip_name,name,planet,who,status,created_at&order=created_at.asc'); } catch (e) { return false; }
  const me = C.session.user;
  for (const r of C.reqs.filter((x) => x.user_id === me && x.status !== 'pending')) {
    const t = S.trips.find((x) => x.id === r.trip_id);
    if (r.status === 'approved' && !t) continue;
    if (r.status === 'approved') { claimMember(t.id, r.name, r.planet); toast(tr(`已加入「${t.name}」`, `Joined "${t.name}"`)); }
    else toast(tr(`加入「${r.trip_name}」的申请未获同意。`, `Your request to join "${r.trip_name}" was declined.`));
    await api('DELETE', `/rest/v1/trip_requests?trip_id=eq.${enc(r.trip_id)}&user_id=eq.${enc(me)}`, null, { prefer: 'return=minimal' }).catch(() => {});
    C.reqs = C.reqs.filter((x) => x !== r);
  }
  return JSON.stringify(C.reqs) !== before;
}
const requestJoin = (n, name, planet) => api('POST', '/rest/v1/rpc/request_join', { n, name, planet });
async function decideRequest(r, ok) {
  await api('POST', '/rest/v1/rpc/decide_request', { tid: r.trip_id, uid: r.user_id, ok });
  C.reqs = C.reqs.filter((x) => x !== r);
}
const peek = (code) => api('POST', '/rest/v1/rpc/peek_trip', { c: code }, { auth: false });
async function removeRemote(t) {
  if (!t.cloud || !C.session) return;
  if (t.cloud.owner === C.session.user) await api('PATCH', `/rest/v1/trips?id=eq.${enc(t.id)}`, { deleted: true }, { prefer: 'return=minimal' });
  else {
    // 退出前先把自己从名单里去掉（有账单的话留下名字），别人那边就不会一直显示「已加入」
    const me = C.session.user;
    if (dropGone(t, new Set(t.members.filter((m) => m.uid && m.uid !== me).map((m) => m.uid))))
      await api('PATCH', `/rest/v1/trips?id=eq.${enc(t.id)}`, { data: meta(t) }, { prefer: 'return=minimal' }).catch(() => {});
    await api('DELETE', `/rest/v1/trip_members?trip_id=eq.${enc(t.id)}&user_id=eq.${enc(me)}`, null, { prefer: 'return=minimal' });
  }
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
