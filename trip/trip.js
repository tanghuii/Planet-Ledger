'use strict';

const KEY = 'trip.ledger.v1';
const CATS = [
  { k: 'food', n: '餐饮', c: '#FF8A5B', i: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2.2 2-2.2 6 0 8v10"/>' },
  { k: 'move', n: '交通', c: '#4FA3FF', i: '<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M8 21l-1-4M16 21l1-4"/>' },
  { k: 'stay', n: '住宿', c: '#8C7BFF', i: '<path d="M3 19V6M3 14h18v5M21 14a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.6"/>' },
  { k: 'fun', n: '门票', c: '#2BC48A', i: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 8v8" stroke-dasharray="2 2"/>' },
  { k: 'shop', n: '购物', c: '#FF6FA8', i: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>' },
  { k: 'other', n: '其他', c: '#F5B83D', i: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>' },
];
const PAY = { c: '#9AA3C7', i: '<path d="M4 9h14l-3-3M20 15H6l3 3"/>' };
const CURS = ['CNY', 'EUR', 'USD', 'JPY', 'GBP', 'HKD', 'TWD', 'THB', 'KRW', 'SGD', 'AUD', 'CHF'];
const AV = ['#6c5ce7', '#ff6f9f', '#2b9dff', '#22b07d', '#f09a1a', '#a06bff', '#ff6b5b', '#14a8a0'];
const WK = '日一二三四五六';

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
const S = { trips: load(), tid: null, tab: 'bills', m: null, g: null };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S.trips)); } catch (e) {} };
const app = document.getElementById('app');

const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const newId = () => crypto.randomUUID?.() ?? uid() + uid();
const svg = (i) => `<svg viewBox="0 0 24 24">${i}</svg>`;
const catOf = (k) => CATS.find((c) => c.k === k) ?? CATS[5];
const trip = () => S.trips.find((t) => t.id === S.tid);
const mname = (t, id) => t.members.find((m) => m.id === id)?.name ?? '?';
const toCents = (v) => { const n = Number(String(v ?? '').replace(',', '.').trim()); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0; };
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fmts = {};
function money(c, cur, sign) {
  const f = fmts[cur] ??= new Intl.NumberFormat('zh-CN', { style: 'currency', currency: cur });
  const s = f.format(Math.abs(c) / 100);
  return sign && c > 0 ? '+' + s : c < 0 ? '-' + s : s;
}
const sym = (cur) => (new Intl.NumberFormat('zh-CN', { style: 'currency', currency: cur }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? cur);
function avatar(t, id, cls = '') {
  const i = t.members.findIndex((m) => m.id === id), m = t.members[i];
  if (m?.planet) return `<span class="av pl ${cls}">${planetSvg(m.planet, { px: 30, spin: false })}</span>`;
  return `<span class="av ${cls}" style="--c:${AV[Math.max(i, 0) % AV.length]}">${h([...mname(t, id)][0] ?? '?')}</span>`;
}
const isMe = (m) => !!m?.uid && m.uid === C.session?.user;
const meTag = (m) => (isMe(m) ? ' <span class="badge gray">我</span>' : '');
function dayLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const diff = Math.round((Date.parse(today()) - Date.parse(iso)) / 864e5);
  return `${diff === 0 ? '今天 · ' : diff === 1 ? '昨天 · ' : ''}${m}月${d}日 星期${WK[new Date(y, m - 1, d).getDay()]}`;
}
const md = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${m}月${d}日`; };

function shares(x) {
  if (x.mode === 'amt') return x.split;
  const n = x.parts.length, each = Math.floor(x.cents / n), r = x.cents - each * n;
  return Object.fromEntries(x.parts.map((id, i) => [id, each + (i < r ? 1 : 0)]));
}
const exps = (t) => t.items.filter((x) => x.kind !== 'pay');
const total = (t) => exps(t).reduce((s, x) => s + x.cents, 0);
function ledger(t) {
  const r = Object.fromEntries(t.members.map((m) => [m.id, { paid: 0, owe: 0, bal: 0 }]));
  const g = (id) => (r[id] ??= { paid: 0, owe: 0, bal: 0 });
  for (const x of t.items) {
    if (x.kind === 'pay') { g(x.payer).bal += x.cents; g(x.to).bal -= x.cents; continue; }
    g(x.payer).paid += x.cents; g(x.payer).bal += x.cents;
    for (const [id, c] of Object.entries(shares(x))) { g(id).owe += c; g(id).bal -= c; }
  }
  return r;
}
function plan(t) {
  const L = ledger(t), cr = [], db = [];
  for (const m of t.members) { const v = L[m.id].bal; if (v > 0) cr.push([m.id, v]); else if (v < 0) db.push([m.id, -v]); }
  cr.sort((a, b) => b[1] - a[1]); db.sort((a, b) => b[1] - a[1]);
  const out = [];
  for (let i = 0, j = 0; i < db.length && j < cr.length;) {
    const c = Math.min(db[i][1], cr[j][1]);
    out.push({ from: db[i][0], to: cr[j][0], cents: c });
    if (!(db[i][1] -= c)) i++;
    if (!(cr[j][1] -= c)) j++;
  }
  return out;
}
const used = (t, id) => t.items.some((x) => x.payer === id || x.to === id || x.parts?.includes(id) || x.split?.[id] > 0);

function homeView() {
  const list = [...S.trips].sort((a, b) => b.updated - a.updated).map((t) => {
    const ds = exps(t).map((x) => x.date).sort();
    const range = ds.length ? ` · ${md(ds[0])}${ds[0] !== ds.at(-1) ? '–' + md(ds.at(-1)) : ''}` : '';
    return `<div class="card click trip-item" data-act="open" data-id="${t.id}">
      ${planetSvg(t.planet, { px: 52 })}
      <div class="main"><div class="title">${h(t.name)}${pendingFor(t).length ? ` <span class="badge">${pendingFor(t).length} 人申请加入</span>` : ''}</div><div class="sub">${t.members.length} 人 · ${exps(t).length} 笔${range}</div></div>
      <div class="num">${money(total(t), t.cur)}</div></div>`;
  }).join('');
  const all = S.trips.reduce((s, t) => s + exps(t).length, 0);
  return `<div class="wrap tr">
    <header class="tr-top"><a class="round ico" href="../" aria-label="行星记账">‹</a><h1>行星旅行记账</h1>
      ${syncBtn()}</header>
    <div class="stack">
      <div class="card cc tr-hero tr-hero-home"><div class="deco"><i></i><i></i><b></b><b></b></div>
        <div class="between"><div><div class="muted small">旅行共同账本</div><div class="big">${S.trips.length} 个账本</div>
          <div class="muted small" style="margin-top:6px">共 ${all} 笔账单</div></div>${tripLogo(72, 'planet')}</div></div>
      <div class="home-acts"><button class="btn primary" data-act="new-trip">＋ 新建账本</button><button class="btn" data-act="join-num">输入编号加入</button></div>
      ${myPending()}
      ${list || `<div class="card empty">${planetSvg('earth', { px: 64, mood: 0 })}<p class="muted">暂无旅行账本。新建账本后，可邀请同行成员共同记账。</p>
        <button class="btn primary" data-act="new-trip">新建账本</button></div>`}
      ${appLink()}
    </div></div>`;
}

function tripView(t) {
  const tot = total(t), n = t.members.length, p = planetByKey(t.planet) ?? PLANET_BRAND;
  const tabs = [['bills', '账单'], ['settle', '结算'], ['stats', '统计']];
  const body = S.tab === 'settle' ? settleView(t) : S.tab === 'stats' ? statsView(t) : billsView(t);
  return `<div class="wrap tr">
    <header class="tr-top"><button class="round ico" data-act="home" aria-label="返回">‹</button><h1>${h(t.name)}</h1>
      ${syncBtn()}
      <button class="round ico" data-act="edit-trip" aria-label="设置">${svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')}</button></header>
    <div class="card cc tr-hero" style="--cc:${p.shade}"><div class="deco"><i></i><i></i><b></b><b></b></div>
      <div class="between" style="align-items:flex-start"><div><div class="muted small">总花费</div><div class="big">${money(tot, t.cur)}</div></div>${planetSvg(p, { px: 64, cls: 'planet' })}</div>
      <div class="tr-hero-sub"><div><div class="muted small">人均</div><b class="num">${money(n ? Math.round(tot / n) : 0, t.cur)}</b></div>
        <div class="avs">${t.members.slice(0, 6).map((m) => avatar(t, m.id)).join('')}</div>
        <div class="right"><div class="muted small">账单</div><b class="num">${exps(t).length} 笔</b></div></div></div>
    ${pendingFor(t).length ? `<button class="card click req-banner" data-act="reqs"><span class="badge">${pendingFor(t).length}</span><span class="txt">人申请加入此账本，等待你审批</span><span class="go">›</span></button>` : ''}
    <button class="invite" data-act="share"><span class="ic">${svg(INVITE_ICON)}</span>
      <span class="txt"><b>邀请同行的人</b><small>已加入 ${t.members.filter((m) => m.uid).length}/${n} 人 · 发送链接，共同记账</small></span><span class="go">›</span></button>
    <button class="card click to-ledger" data-act="link">${planetSvg(PLANET_BRAND, { px: 30, spin: false })}<span class="txt"><b>同步到行星记账</b><small>将本人分摊的支出记入个人账本</small></span><span class="go">›</span></button>
    <div class="seg tseg">${tabs.map(([k, l]) => `<button class="${S.tab === k ? 'on' : ''}" data-act="tab" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="stack">${body}</div>
    <button class="fab" data-act="add" aria-label="记一笔">＋</button></div>`;
}

function billsView(t) {
  if (!t.items.length) return `<div class="card empty">${planetSvg(t.planet, { px: 60, mood: 0 })}<p class="muted">暂无账单。点击右下角 ＋ 记一笔。</p></div>`;
  const days = new Map();
  for (const x of [...t.items].sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts)) (days.get(x.date) ?? days.set(x.date, []).get(x.date)).push(x);
  return [...days].map(([d, xs]) => `<div class="card"><div class="dayhead"><span>${dayLabel(d)}</span><span class="num">${money(xs.filter((x) => x.kind !== 'pay').reduce((s, x) => s + x.cents, 0), t.cur)}</span></div>
    ${xs.map((x) => billRow(t, x)).join('')}</div>`).join('');
}
function billRow(t, x) {
  if (x.kind === 'pay') return `<div class="row click" data-act="edit" data-id="${x.id}"><div class="tile" style="background:${PAY.c}">${svg(PAY.i)}</div>
    <div class="main"><div class="title">${h(mname(t, x.payer))} → ${h(mname(t, x.to))}</div><div class="sub">还款</div></div><div class="num muted">${money(x.cents, t.cur)}</div></div>`;
  const c = catOf(x.cat), k = Object.values(shares(x)).filter((v) => v > 0).length;
  const who = k === t.members.length ? '全员' : `${k} 人`;
  return `<div class="row click" data-act="edit" data-id="${x.id}"><div class="tile" style="background:${c.c}">${svg(c.i)}</div>
    <div class="main"><div class="title">${h(x.title || c.n)}</div><div class="sub">${avatar(t, x.payer, 'sm')}${h(mname(t, x.payer))} 付 · ${who}${x.mode === 'amt' ? '按金额分' : '均分'}</div></div>
    <div class="amt"><span class="num">${money(x.cents, t.cur)}</span>${x.mode !== 'amt' && k > 1 ? `<span class="small muted">每人 ${money(Math.round(x.cents / k), t.cur)}</span>` : ''}</div></div>`;
}

function settleView(t) {
  const L = ledger(t), max = Math.max(1, ...t.members.map((m) => Math.abs(L[m.id].bal))), P = plan(t);
  const bals = t.members.map((m) => {
    const r = L[m.id], v = r.bal, cls = v > 0 ? 'in' : v < 0 ? 'out' : 'muted';
    return `<div class="bal"><div class="between"><div class="row" style="padding:0">${avatar(t, m.id)}<div><div class="title">${h(m.name)}${meTag(m)}</div>
      <div class="sub">已付 ${money(r.paid, t.cur)} · 应摊 ${money(r.owe, t.cur)}</div></div></div>
      <div class="right"><div class="num ${cls}">${money(v, t.cur, true)}</div><div class="small muted">${v > 0 ? '应收' : v < 0 ? '应付' : '已平'}</div></div></div>
      <div class="bar"><i style="width:${Math.abs(v) / max * 100}%;background:var(--${v >= 0 ? 'income' : 'expense'})"></i></div></div>`;
  }).join('');
  const xs = P.length ? P.map((x, i) => `<div class="xfer"><div class="names">${avatar(t, x.from, 'sm')}<span>${h(mname(t, x.from))}</span><span class="arr">→</span>${avatar(t, x.to, 'sm')}<span>${h(mname(t, x.to))}</span></div>
      <b class="num">${money(x.cents, t.cur)}</b><button class="btn sm" data-act="settle" data-v="${i}">已还</button></div>`).join('')
    : `<div class="empty" style="padding:12px">${planetSvg(t.planet, { px: 52 })}<p class="muted">${t.items.length ? '账已结清' : '记账后，将在此显示成员之间的应收应付。'}</p></div>`;
  return `<div class="card"><div class="hd"><span>建议转账</span>${P.length ? `<span class="small muted">共 ${P.length} 笔转账即可结清</span>` : ''}</div>${xs}
    ${P.length ? '<div class="acts" style="margin-top:10px"><button class="btn" data-act="settle-copy">复制结算单</button><button class="btn primary" data-act="settle-all">一键结清</button></div>' : ''}</div>
    <div class="card"><div class="hd">每人收支</div>${bals}</div>`;
}

function statsView(t) {
  const tot = total(t);
  if (!tot) return `<div class="card empty">${planetSvg(t.planet, { px: 60, mood: 0 })}<p class="muted">暂无支出</p></div>`;
  const byCat = CATS.map((c) => [c, exps(t).filter((x) => catOf(x.cat) === c).reduce((s, x) => s + x.cents, 0)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
  const L = ledger(t), byMem = t.members.map((m) => [m, L[m.id].owe]).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...byMem.map(([, v]) => v));
  const days = new Set(exps(t).map((x) => x.date)).size;
  return `<div class="card"><div class="hd"><span>按分类</span><span class="small muted">${days} 天 · 日均 ${money(Math.round(tot / days), t.cur)}</span></div>
    ${byCat.map(([c, v]) => `<div class="row"><div class="tile sm" style="background:${c.c}">${svg(c.i)}</div><div class="main"><div class="between"><span>${c.n}</span>
      <span><span class="small muted">${Math.round(v / tot * 100)}%</span> <span class="num">${money(v, t.cur)}</span></span></div>
      <div class="bar"><i style="width:${v / tot * 100}%;background:${c.c}"></i></div></div></div>`).join('')}</div>
    <div class="card"><div class="hd">成员支出</div>
    ${byMem.map(([m, v]) => `<div class="row">${avatar(t, m.id)}<div class="main"><div class="between"><span>${h(m.name)}</span><span class="num">${money(v, t.cur)}</span></div>
      <div class="bar"><i style="width:${v / mx * 100}%;background:${AV[t.members.indexOf(m) % AV.length]}"></i></div></div></div>`).join('')}</div>`;
}

const appLink = () => `<a class="card click app-link" href="../">${planetSvg(PLANET_BRAND, { px: 40, spin: false })}<div class="main"><div class="title">行星记账</div><div class="sub">个人日常记账 · 同一账号</div></div><span class="go">›</span></a>`;
const pendingFor = (t) => (t.cloud?.owner === C.session?.user ? C.reqs.filter((r) => r.trip_id === t.id && r.status === 'pending' && r.user_id !== C.session.user) : []);
function myPending() {
  const mine = C.reqs.filter((r) => r.user_id === C.session?.user && r.status === 'pending');
  if (!mine.length) return '';
  return `<div class="card"><div class="hd">等待审批</div>${mine.map((r) => `<div class="row">${planetSvg(r.planet || 'earth', { px: 30, spin: false })}<div class="main"><div class="title">${h(r.trip_name)}</div>
    <div class="sub">已申请加入，等待创建人同意</div></div><button class="btn sm" data-act="req-cancel" data-v="${h(r.trip_id)}">撤回</button></div>`).join('')}</div>`;
}
function joinNumForm(m) {
  return `${head('输入编号加入')}
    <p class="muted small" style="margin:0">请向账本创建人索取 8 位账本编号。提交申请后，须经创建人同意方可加入。</p>
    <label class="f">账本编号<input data-f="num" inputmode="numeric" maxlength="8" placeholder="8 位数字" value="${h(m.num ?? '')}"></label>
    <label class="f">账本内显示名称<input data-f="name" maxlength="12" placeholder="例如：小王" value="${h(m.name ?? '')}"></label>
    <div><span class="lbl">选择主题星球</span><div class="planet-pick">${PLANETS_NINE.map((q) => `<button class="${m.planet === q.key ? 'on' : ''}" data-act="g-planet" data-v="${q.key}" aria-label="${q.zh}">${planetSvg(q, { px: 34, spin: false })}</button>`).join('')}</div></div>
    <div class="err" id="err"></div>
    <div class="acts"><button class="btn" data-act="close">取消</button><button class="btn primary" data-act="join-req">申请加入</button></div>`;
}
function reqsForm() {
  const t = trip(), list = pendingFor(t);
  return `${head('加入申请')}
    ${list.length ? list.map((r) => `<div class="row">${planetSvg(r.planet || 'earth', { px: 34, spin: false })}<div class="main"><div class="title">${h(r.name)}</div>
      <div class="sub">${h(r.who || '未设置昵称')} · ${new Date(r.created_at).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div></div>
      <button class="btn sm" data-act="req-no" data-v="${h(r.user_id)}">拒绝</button><button class="btn sm primary" data-act="req-ok" data-v="${h(r.user_id)}">同意</button></div>`).join('')
    : '<p class="muted">暂无待审批的申请。</p>'}
    <p class="muted small" style="margin:0">同意后，对方以所填名称加入本账本，可查看与记录全部账单。</p>`;
}
const PLANE = 'M12 2c.8 0 1.3.9 1.3 2v5.2l7.7 4.6v2l-7.7-2.3v4.6l2.2 1.6V21L12 20.1 8.5 21v-1.3l2.2-1.6v-4.6L3 15.8v-2l7.7-4.6V4c0-1.1.5-2 1.3-2z';
const ORBIT = 'M-1.394,0.4 A1.45,0.37 -16 0,0 1.394,-0.4 A1.45,0.37 -16 0,0 -1.394,0.4';
function orbitPlane(front) {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plane = `<g transform="rotate(90) scale(.018) translate(-12 -12)"><path d="${PLANE}"/></g>`;
  if (still) return front ? `<g transform="translate(1.258 -.168) rotate(-40)">${plane}</g>` : '';
  return `<g opacity="${front ? 1 : 0}"><animate attributeName="opacity" values="${front ? '1;0' : '0;1'}" keyTimes="0;.5" calcMode="discrete" dur="7s" repeatCount="indefinite"/>
    <g><animateMotion path="${ORBIT}" dur="7s" rotate="auto" repeatCount="indefinite"/>${plane}</g></g>`;
}
const tripLogo = (px, cls = '') => `<span class="trip-logo ${cls}" style="--s:${px}px"><svg class="tl-orbit back" viewBox="-1.06 -1.06 2.12 2.12" aria-hidden="true">${orbitPlane(false)}</svg>${planetSvg(PLANET_BRAND, { px })}<svg class="tl-orbit front" viewBox="-1.06 -1.06 2.12 2.12" aria-hidden="true">${orbitPlane(true)}</svg></span>`;
const INVITE_ICON = '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"/>';
const CLOUD_ICON = '<path d="M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17.5 18z"/>';
const syncBtn = () => `<button class="round ico sync" data-s="${C.state}" data-act="account" title="${h(syncLabel())}" aria-label="账号与同步">${svg(CLOUD_ICON)}<i></i></button>`;

function modalView() {
  const m = S.m;
  if (!m) return '';
  const forms = { exp: expForm, pay: payForm, trip: tripForm, share: shareForm, account: accountForm, link: linkForm, joinnum: joinNumForm, reqs: reqsForm };
  const inner = forms[m.type](m);
  return `<div class="modal" data-act="bg"><div class="card sheet">${inner}</div></div>`;
}
const head = (title) => `<div class="between"><b style="font-size:17px">${title}</b><button class="x" data-act="close" aria-label="关闭">✕</button></div>`;

function expForm(m) {
  const t = trip();
  const split = m.mode === 'eq'
    ? `<div class="chips">${t.members.map((p) => `<button class="chip ${m.parts.includes(p.id) ? 'on' : ''}" data-act="part" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}
        <button class="chip plain" data-act="part-all">${m.parts.length === t.members.length ? '清空' : '全选'}</button></div>`
    : `<div class="split-rows">${t.members.map((p) => `<div class="sr">${avatar(t, p.id)}<span class="nm">${h(p.name)}</span><input data-f="amt" data-i="${p.id}" inputmode="decimal" placeholder="0.00" value="${h(m.amt[p.id] ?? '')}"></div>`).join('')}</div>`;
  return `${head(m.id ? '编辑账单' : '记一笔')}
    <div class="amt-in"><span>${h(sym(t.cur))}</span><input data-f="amount" inputmode="decimal" placeholder="0.00" value="${h(m.amount)}" ${m.id ? '' : 'autofocus'}></div>
    <input data-f="title" placeholder="备注（可空）" value="${h(m.title)}" maxlength="40">
    <div><span class="lbl">分类</span><div class="chips">${CATS.map((c) => `<button class="chip ${m.cat === c.k ? 'on' : ''}" data-act="cat" data-v="${c.k}"><span class="tile sm" style="background:${c.c}">${svg(c.i)}</span>${c.n}</button>`).join('')}</div></div>
    <div><span class="lbl">付款人</span><div class="chips">${t.members.map((p) => `<button class="chip ${m.payer === p.id ? 'on' : ''}" data-act="payer" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}</div></div>
    <div><div class="between" style="margin-bottom:6px"><span class="lbl" style="margin:0">分摊方式</span>
      <div class="seg mini"><button class="${m.mode === 'eq' ? 'on' : ''}" data-act="mode" data-v="eq">均分</button><button class="${m.mode === 'amt' ? 'on' : ''}" data-act="mode" data-v="amt">按金额</button></div></div>
      ${split}<div class="small" id="hint" style="margin-top:6px">${hint(m)}</div></div>
    <label class="f">日期<input type="date" data-f="date" value="${h(m.date)}"></label>
    <div class="err" id="err"></div>
    <div class="acts">${m.id ? '<button class="btn danger" data-act="del">删除</button>' : ''}<button class="btn" data-act="close">取消</button><button class="btn primary" data-act="save-exp">保存</button></div>`;
}
function hint(m) {
  const t = trip(), c = toCents(m.amount);
  if (m.mode === 'eq') return m.parts.length ? `<span class="muted">${m.parts.length} 人均分，每人 ${money(c ? Math.round(c / m.parts.length) : 0, t.cur)}</span>` : '<span class="amber">请至少选择一人</span>';
  const sum = Object.values(m.amt).reduce((s, v) => s + toCents(v), 0), left = c - sum;
  if (!c) return `<span class="muted">已分配 ${money(sum, t.cur)}；总金额留空时按合计保存</span>`;
  return left === 0 ? '<span class="in">✓ 合计与金额一致</span>' : left > 0 ? `<span class="amber">尚有 ${money(left, t.cur)} 未分配</span>` : `<span class="out">超出 ${money(-left, t.cur)}</span>`;
}

function payForm(m) {
  const t = trip();
  const pick = (f, v) => `<div class="chips">${t.members.map((p) => `<button class="chip ${v === p.id ? 'on' : ''}" data-act="${f}" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}</div>`;
  return `${head('还款')}
    <div class="amt-in"><span>${h(sym(t.cur))}</span><input data-f="amount" inputmode="decimal" value="${h(m.amount)}"></div>
    <div><span class="lbl">还款人</span>${pick('payer', m.payer)}</div>
    <div><span class="lbl">收款人</span>${pick('to', m.to)}</div>
    <label class="f">日期<input type="date" data-f="date" value="${h(m.date)}"></label>
    <div class="err" id="err"></div>
    <div class="acts"><button class="btn danger" data-act="del">删除</button><button class="btn" data-act="close">取消</button><button class="btn primary" data-act="save-pay">保存</button></div>`;
}

function tripForm(m) {
  const t = m.id && trip();
  return `${head(m.id ? '账本设置' : '新建账本')}
    ${t?.cloud?.num ? `<div class="num-line"><span class="muted small">账本编号</span><b class="num">${h(t.cloud.num)}</b></div>` : ''}
    <label class="f">旅行名称<input data-f="name" placeholder="例如：2026 冰岛环岛" value="${h(m.name)}" maxlength="30"></label>
    <div><span class="lbl">星球</span><div class="planet-pick">${PLANETS.map((p) => `<button class="${m.planet === p.key ? 'on' : ''}" data-act="planet" data-v="${p.key}" aria-label="${p.zh}">${planetSvg(p, { px: 34, spin: false })}</button>`).join('')}</div></div>
    <label class="f">币种<select data-f="cur">${CURS.map((c) => `<option ${m.cur === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <div><span class="lbl">成员</span><div class="stack" style="gap:8px">
      ${m.members.map((p, i) => `<div class="mrow"><span class="av" style="--c:${AV[i % AV.length]}">${h([...p.name][0] ?? '?')}</span><input data-f="mname" data-i="${i}" value="${h(p.name)}" maxlength="12">
        ${t && used(t, p.id) ? '<span class="x" title="已有相关账单，不可删除" style="display:grid;place-items:center;opacity:.35">✕</span>' : `<button class="x" data-act="mdel" data-v="${i}" aria-label="移除">✕</button>`}</div>`).join('')}
      <div class="mrow"><input data-f="newm" placeholder="成员名称，回车添加" value="${h(m.newm)}" maxlength="12"><button class="btn" data-act="madd">添加</button></div></div></div>
    <div class="err" id="err"></div>
    <div class="acts">${m.id ? '<button class="btn danger" data-act="del-trip">删除账本</button>' : ''}<button class="btn" data-act="close">取消</button><button class="btn primary" data-act="save-trip">${m.id ? '保存' : '创建'}</button></div>`;
}

const inviteUrl = (m) => `${m.base}&f=${encodeURIComponent(m.nick.trim())}`;
function inviteText(t, m) {
  return `${m.nick.trim() || '朋友'} 邀请你加入「${t.name}」旅行共同账本，以便分账。点击链接即可加入：\n${inviteUrl(m)}`;
}
function shareForm(m) {
  const t = trip();
  return `${head('邀请同行的人')}
    <p class="muted small" style="margin:0">将以下邀请发送给同行成员。对方点击链接并注册或登录后即可加入，账单自动同步。</p>
    ${t.cloud?.num ? `<div class="num-line"><span class="muted small">账本编号</span><b class="num">${h(t.cloud.num)}</b><button class="btn sm" data-act="copy-num">复制编号</button></div>
    <p class="muted small" style="margin:-6px 0 0">也可将编号告知对方，在「输入编号加入」中提交申请，经你同意后加入。</p>` : ''}
    <label class="f">邀请人名称<input data-f="nick" maxlength="20" placeholder="对方看到的名称" value="${h(m.nick)}"></label>
    <textarea class="invite-text" readonly rows="4">${h(m.base ? inviteText(t, m) : '正在生成邀请链接…')}</textarea>
    <div class="acts">${navigator.share || window.PlanetApp ? `<button class="btn" data-act="sys-share" ${m.base ? '' : 'disabled'}>发送</button>` : ''}<button class="btn primary" data-act="copy" ${m.base ? '' : 'disabled'}>复制邀请</button></div>`;
}
function accountForm() {
  const n = S.trips.filter((t) => t.cloud).length;
  return `${head('账号与同步')}
    <div class="row">${planetSvg(PLANET_BRAND, { px: 44 })}<div class="main"><div class="title">${h(myName())}</div>
      <div class="sub">${(C.session.email ?? '').startsWith('+') ? '手机号登录' : '邮箱登录'} · 与行星记账共用 · 云端 ${n} 个账本</div></div></div>
    <div class="mrow"><input data-f="nick" maxlength="20" placeholder="昵称（与行星记账同步）" value="${h(S.m.nick ?? shortName())}"><button class="btn" data-act="save-nick">保存昵称</button></div>
    <div class="sync-line" data-s="${C.state}"><i></i>${h(syncLabel())}${C.last ? `<span class="muted"> · ${new Date(C.last).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>` : ''}</div>
    <div class="acts"><button class="btn danger" data-act="sign-out">退出登录</button><button class="btn primary" data-act="sync-now">立即同步</button></div>`;
}
const newGate = () => ({ mode: ls.get('trip.seen', false) ? 'login' : 'signup', email: '', pass: '', pass2: '' });
const GOOGLE_G = '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z"/></svg>';
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function gateView() {
  const g = S.g ??= newGate(), inv = g.invite, p = inv?.info, logged = !!C.session;
  const names = p?.members ?? [];
  const joinFields = inv ? `
      <label class="f">账本内显示名称<input data-f="name" placeholder="例如：小王" maxlength="12" value="${h(g.name ?? '')}"></label>
      ${names.length ? `<div><span class="lbl">已有成员（点击认领）</span><div class="chips">${names.map((n) => `<button class="chip plain ${g.name === n ? 'on' : ''}" data-act="g-name" data-v="${h(n)}">${h(n)}</button>`).join('')}</div></div>` : ''}
      <div><span class="lbl">选择主题星球</span><div class="planet-pick">${PLANETS_NINE.map((q) => `<button class="${g.planet === q.key ? 'on' : ''}" data-act="g-planet" data-v="${q.key}" aria-label="${q.zh}">${planetSvg(q, { px: 34, spin: false })}</button>`).join('')}</div></div>` : '';
  const authFields = logged ? `<p class="muted small" style="margin:0">已登录：${h(myName())}</p>` : g.sent ? `
      <div class="gate-sent">${planetSvg(PLANET_BRAND, { px: 44, spin: false })}<b>账户激活邮件已发送</b>
        <p class="muted small">请前往 ${h(g.sent)} 点击邮件中的链接完成激活，激活后返回此页登录。</p></div>
      <label class="f">密码<input type="password" data-f="pass" autocomplete="current-password" value="${h(g.pass)}"></label>
      <div class="acts"><button class="btn link plain" data-act="g-unsent" style="margin-right:auto">更换邮箱</button><button class="btn" data-act="g-resend">重新发送</button></div>` : `
      <div class="seg"><button class="${g.mode === 'signup' ? 'on' : ''}" data-act="g-mode" data-v="signup">注册</button><button class="${g.mode === 'login' ? 'on' : ''}" data-act="g-mode" data-v="login">登录</button></div>
      <label class="f">邮箱<input data-f="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" maxlength="80" value="${h(g.email ?? '')}"></label>
      <label class="f">密码${g.mode === 'signup' ? '（至少 6 位）' : ''}<input type="password" data-f="pass" autocomplete="${g.mode === 'signup' ? 'new-password' : 'current-password'}" value="${h(g.pass)}"></label>
      ${g.mode === 'signup' ? `<label class="f">确认密码<input type="password" data-f="pass2" autocomplete="new-password" value="${h(g.pass2)}"></label>` : '<a class="btn link plain" href="../" style="justify-self:end">忘记密码</a>'}`;
  const go = g.sent && !logged ? (inv ? '已激活，登录并加入' : '已激活，登录')
    : inv ? (logged ? '加入账本' : g.mode === 'signup' ? '注册并加入' : '登录并加入') : g.mode === 'signup' ? '注册' : '登录';
  return `<div class="wrap tr gate">
    <div class="gate-brand">${tripLogo(80)}<h1>行星旅行记账</h1><p class="muted">多人共同记账，旅行结束一键结算</p></div>
    ${inv ? `<div class="card cc gate-inv" style="--cc:${(planetByKey(p?.planet) ?? PLANET_BRAND).shade}">${p ? `${planetSvg(p.planet, { px: 56 })}<div class="main">
      <div class="muted small">${h(inv.by || '朋友')} 邀请你加入</div><div class="title">${h(p.name)}</div><div class="muted small">${names.length} 人 · ${p.items} 笔账单</div></div>` : '<div class="muted">正在读取邀请信息…</div>'}</div>` : ''}
    <div class="card stack gate-form">${joinFields}${authFields}
      <div class="err" id="err"></div>
      <button class="btn primary gate-go" data-act="g-go">${go}</button>
      ${!logged && !g.sent && C.google ? `<button class="btn google-btn" data-act="g-google">${GOOGLE_G}${inv ? '使用 Google 账号登录并加入' : '使用 Google 账号登录'}</button>` : ''}</div>
    ${logged ? '' : '<p class="muted small" style="text-align:center">与行星记账使用同一账号，已注册可直接登录。<a class="muted" href="../privacy.html">隐私政策</a></p>'}
    ${inv ? '' : appLink()}
  </div>`;
}

function render() {
  const sc = app.querySelector('.modal .card')?.scrollTop ?? 0;
  const t = trip();
  if (!t) S.tid = null;
  if (!C.session || S.g?.invite) S.m = null;
  app.innerHTML = !C.session || S.g?.invite ? gateView() : (t ? tripView(t) : homeView()) + modalView();
  const mc = app.querySelector('.modal .card');
  if (mc) mc.scrollTop = sc;
  document.body.style.overflow = S.m ? 'hidden' : '';
}
function toast(s) {
  document.querySelector('.toast')?.remove();
  const el = Object.assign(document.createElement('div'), { className: 'toast', textContent: s });
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1800);
}
const err = (s) => { const e = document.getElementById('err'); if (e) e.textContent = s; };
const touch = (t, iid) => { t.updated = Date.now(); save(); if (iid) markItem(t, iid); else markMeta(t); };

function openExp(x) {
  const t = trip();
  if (x?.kind === 'pay') { S.m = { type: 'pay', id: x.id, amount: (x.cents / 100).toFixed(2), payer: x.payer, to: x.to, date: x.date }; return; }
  S.m = x
    ? { type: 'exp', id: x.id, amount: (x.cents / 100).toFixed(2), title: x.title, cat: x.cat, payer: x.payer, date: x.date, mode: x.mode,
      parts: x.mode === 'eq' ? [...x.parts] : t.members.map((p) => p.id),
      amt: x.mode === 'amt' ? Object.fromEntries(Object.entries(x.split).map(([k, v]) => [k, (v / 100).toFixed(2)])) : {} }
    : { type: 'exp', amount: '', title: '', cat: 'food', payer: t.lastPayer ?? t.members[0]?.id, date: today(), mode: 'eq', parts: t.members.map((p) => p.id), amt: {} };
}
function saveExp() {
  const t = trip(), m = S.m;
  let cents = toCents(m.amount);
  const x = { id: m.id ?? uid(), kind: 'exp', title: m.title.trim(), cat: m.cat, payer: m.payer, date: m.date || today(), mode: m.mode };
  if (m.mode === 'eq') {
    if (!m.parts.length) return err('请至少选择一位分摊成员。');
    x.parts = t.members.map((p) => p.id).filter((id) => m.parts.includes(id));
  } else {
    x.split = Object.fromEntries(Object.entries(m.amt).map(([k, v]) => [k, toCents(v)]).filter(([, v]) => v > 0));
    const sum = Object.values(x.split).reduce((s, v) => s + v, 0);
    if (!sum) return err('请至少为一位成员填写金额。');
    if (!cents) cents = sum;
    if (sum !== cents) return err('各成员金额合计须等于总金额。');
  }
  if (!cents) return err('请填写金额。');
  if (!m.payer) return err('请选择付款人。');
  x.cents = cents;
  const i = t.items.findIndex((o) => o.id === x.id);
  x.ts = t.items[i]?.ts ?? Date.now();
  if (i >= 0) t.items[i] = x; else t.items.push(x);
  t.lastPayer = m.payer;
  touch(t, x.id); S.m = null; render();
}

app.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act, v = el.dataset.v, t = trip(), m = S.m ?? S.g;
  if (a === 'bg') { if (e.target === el) { S.m = null; render(); } return; }
  switch (a) {
    case 'close': S.m = null; break;
    case 'home': S.tid = null; S.tab = 'bills'; history.replaceState(null, '', location.pathname); break;
    case 'open': S.tid = el.dataset.id; S.tab = 'bills'; scrollTo(0, 0); break;
    case 'tab': S.tab = v; break;
    case 'new-trip': S.m = { type: 'trip', name: '', cur: S.trips[0]?.cur ?? 'CNY', planet: PLANETS_NINE[Math.floor(Math.random() * 9)].key, members: [{ id: uid(), name: shortName() || '我', uid: C.session?.user }], newm: '' }; break;
    case 'edit-trip': S.m = { type: 'trip', id: t.id, name: t.name, cur: t.cur, planet: t.planet, members: t.members.map((p) => ({ ...p })), newm: '' }; break;
    case 'planet': m.planet = v; break;
    case 'madd': if (!m.newm.trim()) return; m.members.push({ id: uid(), name: m.newm.trim() }); m.newm = ''; render(); app.querySelector('[data-f="newm"]')?.focus(); return;
    case 'mdel': m.members.splice(+v, 1); break;
    case 'save-trip': {
      const name = m.name.trim(), members = m.members.map((p) => ({ ...p, name: p.name.trim() })).filter((p) => p.name);
      if (m.newm.trim()) members.push({ id: uid(), name: m.newm.trim() });
      if (!name) return err('请填写账本名称。');
      if (!members.length) return err('请至少添加一位成员。');
      if (new Set(members.map((p) => p.name)).size < members.length) return err('成员名称不可重复。');
      if (m.id) Object.assign(t, { name, cur: m.cur, planet: m.planet, members });
      else { const n = { id: newId(), name, cur: m.cur, planet: m.planet, members, items: [], created: Date.now() }; S.trips.push(n); S.tid = n.id; }
      touch(trip()); S.m = null; break;
    }
    case 'del-trip': {
      const leave = t.cloud && t.cloud.owner !== C.session?.user;
      if (!confirm(leave ? `退出「${t.name}」？退出后须由其他成员重新邀请方可加入。` : `删除「${t.name}」及其中 ${t.items.length} 笔账单？${t.cloud ? '所有成员的账本将一并删除，' : ''}删除后无法恢复。`)) return;
      try { await removeRemote(t); } catch (e) { return err(e.message); }
      drop(t); save(); persist(); S.m = null; break;
    }
    case 'add': if (!t.members.length) return; openExp(); break;
    case 'edit': openExp(t.items.find((x) => x.id === el.dataset.id)); break;
    case 'cat': m.cat = v; break;
    case 'payer': m.payer = v; break;
    case 'to': m.to = v; break;
    case 'mode': m.mode = v; break;
    case 'part': m.parts = m.parts.includes(v) ? m.parts.filter((x) => x !== v) : [...m.parts, v]; break;
    case 'part-all': m.parts = m.parts.length === t.members.length ? [] : t.members.map((p) => p.id); break;
    case 'save-exp': return saveExp();
    case 'save-pay': {
      const c = toCents(m.amount);
      if (!c) return err('请填写金额。');
      if (m.payer === m.to) return err('还款人与收款人不可相同。');
      Object.assign(t.items.find((x) => x.id === m.id), { cents: c, payer: m.payer, to: m.to, date: m.date || today() });
      touch(t, m.id); S.m = null; break;
    }
    case 'del': if (!confirm('删除这笔账单？')) return; t.items = t.items.filter((x) => x.id !== m.id); touch(t, m.id); S.m = null; break;
    case 'settle': {
      const x = plan(t)[+v];
      const pid = uid();
      t.items.push({ id: pid, kind: 'pay', payer: x.from, to: x.to, cents: x.cents, date: today(), ts: Date.now() });
      touch(t, pid); toast(`已记录：${mname(t, x.from)} 还款给 ${mname(t, x.to)} ${money(x.cents, t.cur)}`); break;
    }
    case 'settle-all': {
      const P = plan(t);
      if (!confirm(`将按建议记录 ${P.length} 笔还款，记录后全部成员结清。`)) return;
      for (const x of P) { const pid = uid(); t.items.push({ id: pid, kind: 'pay', payer: x.from, to: x.to, cents: x.cents, date: today(), ts: Date.now() }); touch(t, pid); }
      toast(`已结清，共记录 ${P.length} 笔还款`); break;
    }
    case 'settle-copy': {
      const tot = total(t), lines = plan(t).map((x) => `${mname(t, x.from)} → ${mname(t, x.to)}  ${money(x.cents, t.cur)}`);
      const text = `【${t.name}】结算单\n总花费 ${money(tot, t.cur)} · 人均 ${money(Math.round(tot / t.members.length), t.cur)}\n\n${lines.join('\n')}`;
      try { await navigator.clipboard.writeText(text); toast('结算单已复制'); } catch (_) { prompt('请复制以下结算单', text); }
      return;
    }
    case 'share': {
      S.m = { type: 'share', nick: shortName() }; render();
      if (!t.cloud) await sync();
      if (S.m?.type !== 'share') return;
      if (!t.cloud) { S.m = null; render(); return toast('账本尚未上传至云端，请联网后重试。'); }
      S.m.base = `${location.origin}${location.pathname}#j=${t.cloud.code}`; break;
    }
    case 'copy':
      setNick(m.nick).catch(() => {});
      try { await navigator.clipboard.writeText(inviteText(t, m)); toast('邀请已复制'); } catch (_) { app.querySelector('.invite-text')?.select(); }
      return;
    case 'sys-share':
      setNick(m.nick).catch(() => {});
      if (window.PlanetApp) { window.PlanetApp.share(inviteText(t, m)); return; }
      try { await navigator.share({ title: `行星旅行记账 · ${t.name}`, text: inviteText(t, m) }); } catch (_) {}
      return;
    case 'save-nick':
      if (!(m.nick ?? '').trim()) return toast('请填写昵称。');
      try { await setNick(m.nick); toast('昵称已保存'); } catch (x) { return toast(x.message); }
      break;
    case 'account': S.m = C.session ? { type: 'account' } : { type: 'login', user: '', pass: '', pass2: '' }; break;
    case 'link': return openLink(t);
    case 'link-me': m.mid = v; break;
    case 'link-go': return runLink(t, el);
    case 'join-num': S.m = { type: 'joinnum', num: '', name: shortName(), planet: PLANETS_NINE[Math.floor(Math.random() * 9)].key }; break;
    case 'join-req': {
      const n = (m.num ?? '').trim(), name = (m.name ?? '').trim();
      if (!/^\d{8}$/.test(n)) return err('请填写 8 位账本编号。');
      if (!name) return err('请填写账本内显示名称。');
      el.disabled = true;
      try {
        const r = await requestJoin(n, name, m.planet);
        S.m = null;
        if (r.member) { await sync(); S.tid = r.id; toast(`你已是「${r.name}」的成员。`); }
        else { await pullRequests(); toast(`已向「${r.name}」的创建人提交申请。`); }
      } catch (x) { el.disabled = false; return err(x.message); }
      break;
    }
    case 'req-cancel':
      try { await api('DELETE', `/rest/v1/trip_requests?trip_id=eq.${enc(v)}&user_id=eq.${enc(C.session.user)}`, null, { prefer: 'return=minimal' }); C.reqs = C.reqs.filter((r) => !(r.trip_id === v && r.user_id === C.session.user)); toast('申请已撤回。'); } catch (x) { return toast(x.message); }
      break;
    case 'reqs': S.m = { type: 'reqs' }; break;
    case 'req-ok': case 'req-no': {
      const r = pendingFor(t).find((x) => x.user_id === v);
      if (!r) return;
      el.disabled = true;
      try { await decideRequest(r, a === 'req-ok'); toast(a === 'req-ok' ? `已同意「${r.name}」加入。` : '已拒绝该申请。'); } catch (x) { el.disabled = false; return toast(x.message); }
      if (!pendingFor(t).length) S.m = null;
      break;
    }
    case 'copy-num': try { await navigator.clipboard.writeText(t.cloud.num); toast('编号已复制'); } catch (_) {} return;
    case 'g-mode': m.mode = v; break;
    case 'g-unsent': m.sent = null; break;
    case 'g-resend': try { await resendSignup(m.sent); toast('已重新发送。'); } catch (x) { err(x.message); } return;
    case 'g-google': {
      if (m.invite) {
        if (!m.invite.info) return err('正在读取邀请信息，请稍候。');
        if (!(m.name ?? '').trim()) return err('请填写账本内显示名称。');
        ls.set('trip.pendingInvite', { code: m.invite.code, name: m.name.trim(), planet: m.planet });
      }
      location.href = googleUrl();
      return;
    }
    case 'g-name': m.name = v; break;
    case 'g-planet': m.planet = v; break;
    case 'g-go': return gateGo(el);
    case 'sign-out': if (!confirm('确认退出登录？行星记账将同时退出；本机缓存的账本将被清除，重新登录后自动同步。')) return; signOut(); S.m = null; break;
    case 'sync-now': await sync(); break;
    default: return;
  }
  render();
});

app.addEventListener('input', (e) => {
  const f = e.target.dataset.f, m = S.m ?? S.g;
  if (!f || !m) return;
  if (f === 'amt') m.amt[e.target.dataset.i] = e.target.value;
  else if (f === 'mname') m.members[+e.target.dataset.i].name = e.target.value;
  else m[f] = e.target.value;
  if (m.type === 'exp' && (f === 'amount' || f === 'amt')) document.getElementById('hint').innerHTML = hint(m);
  if (m.type === 'share' && f === 'nick' && m.base) app.querySelector('.invite-text').value = inviteText(trip(), m);
  err('');
});
app.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !S.m && S.g && e.target.tagName === 'INPUT' && !e.isComposing) { e.preventDefault(); app.querySelector('[data-act="g-go"]')?.click(); }
  else if (e.key === 'Enter' && e.target.dataset.f === 'newm' && !e.isComposing) { e.preventDefault(); app.querySelector('[data-act="madd"]')?.click(); }
  else if (e.key === 'Enter' && S.m?.type === 'exp' && e.target.tagName === 'INPUT' && !e.isComposing) { e.preventDefault(); saveExp(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.m) { S.m = null; render(); } });

async function gateGo(el) {
  const g = S.g, inv = g.invite, name = (g.name ?? '').trim();
  if (inv) {
    if (!inv.info) return err('正在读取邀请信息，请稍候。');
    if (!name) return err('请填写账本内显示名称。');
    if (!g.planet) return err('请选择主题星球。');
  }
  const fresh = !C.session;
  if (fresh && g.sent) { if (!g.pass) return err('请填写密码。'); }
  else if (fresh) {
    if (!EMAIL_RE.test(g.email.trim())) return err('请填写正确的邮箱。');
    if (g.pass.length < 6) return err('密码至少 6 位。');
    if (g.mode === 'signup' && g.pass !== g.pass2) return err('两次输入的密码不一致。');
  }
  const label = el.textContent;
  el.disabled = true; el.textContent = '请稍候…';
  try {
    if (fresh) {
      if (g.sent) await signIn(g.sent, g.pass);
      else if (g.mode === 'signup') {
        if (inv) ls.set('trip.pendingInvite', { code: inv.code, name, planet: g.planet });
        if (await signUp(g.email, g.pass) === 'sent') { g.sent = g.email.trim(); render(); return; }
      } else await signIn(g.email, g.pass);
      if (inv) ls.set('trip.pendingInvite', null);
      await afterLogin();
    }
    if (inv) { const id = await joinCode(inv.code); claimMember(id, name, g.planet); S.tid = id; S.tab = 'bills'; if (!C.nick) setNick(name).catch(() => {}); }
  } catch (x) {
    el.disabled = false; el.textContent = label;
    if (C.session && fresh) { S.g = { ...g, pass: '', pass2: '', code: '' }; render(); }
    return err(x.message);
  }
  S.g = null; render();
  toast(inv ? `已加入「${trip()?.name ?? ''}」` : `已登录：${myName()}`);
}
async function resumeInvite() {
  const pi = ls.get('trip.pendingInvite', null);
  if (!pi || !C.session) return;
  ls.set('trip.pendingInvite', null);
  try { const id = await joinCode(pi.code); claimMember(id, pi.name, pi.planet); S.tid = id; S.tab = 'bills'; if (!C.nick) setNick(pi.name).catch(() => {}); toast(`已加入「${trip()?.name ?? ''}」`); }
  catch (e) { toast(e.message); }
}
function claimMember(tid, name, planet) {
  const t = S.trips.find((x) => x.id === tid), me = C.session.user;
  if (!t) return;
  for (const m of t.members) if (m.uid === me) delete m.uid;
  let m = t.members.find((x) => x.name === name);
  if (m?.uid) m = null;
  if (!m) {
    let n = name, i = 2;
    while (t.members.some((x) => x.name === n)) n = `${name}${i++}`;
    m = { id: uid(), name: n };
    t.members.push(m);
  }
  Object.assign(m, { uid: me, planet });
  touch(t);
}
async function fromHash() {
  const hit = location.hash.match(/^#j=([0-9a-f]{32})(?:&f=([^&]*))?/);
  if (!hit) return;
  history.replaceState(null, '', location.pathname);
  const [, code, by] = hit, mine = S.trips.find((t) => t.cloud?.code === code);
  if (C.session && mine?.members.some(isMe)) { S.tid = mine.id; S.tab = 'bills'; return render(); }
  S.g = { mode: 'signup', user: '', pass: '', pass2: '', ...(S.g ?? {}), planet: PLANETS_NINE[Math.floor(Math.random() * 9)].key, name: '', invite: { code, by: by ? decodeURIComponent(by) : '' } };
  render();
  try {
    const info = await peek(code);
    if (!info) { S.g.invite = null; toast('该账本不存在或已删除。'); }
    else S.g.invite.info = info;
  } catch (e) { toast(e.message); }
  render();
}
window.addEventListener('hashchange', fromHash);
(async () => {
  const linked = await adoptLinkSession();
  loadSession();
  if (!C.session && S.trips.length) forget();
  setState(C.session ? 'busy' : 'off');
  if (!C.session) await loadAuthSettings();
  render();
  await fromHash();
  if (C.session) await afterLogin();
  render();
  if (linked) toast(linked === 'signup' ? '邮箱已激活，已登录。' : `已登录：${myName()}`);
})();
