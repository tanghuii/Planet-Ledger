'use strict';

const KEY = 'trip.ledger.v1';
const CATS = [
  { k: 'food', n: '餐饮', c: '#FF8A5B', i: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2.2 2-2.2 6 0 8v10"/>', s: [
    { k: 'meal', n: '正餐', w: /正餐|晚餐|午餐|晚饭|午饭|大餐|饭店|餐厅|火锅|烧烤|restaurant|dinner|lunch/i },
    { k: 'snack', n: '快餐小吃', i: '<path d="M4 10h16l-1.5 9h-13zM8 10l1-5M16 10l-1-5"/>', w: /快餐|小吃|汉堡|麦当劳|肯德基|kebab|döner|披萨|pizza|面包|早餐/i },
    { k: 'coffee', n: '咖啡饮品', i: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/>', w: /咖啡|奶茶|饮料|果汁|coffee|café|starbucks|星巴克/i },
    { k: 'bar', n: '酒吧', i: '<path d="M6 4h12l-6 8zM12 12v7M8 20h8"/>', w: /酒吧|啤酒|红酒|鸡尾酒|\bbar\b|pub|beer|wine/i },
    { k: 'market', n: '超市', i: '<path d="M3 4h2l2.4 10.5h10L19 7H6"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>', w: /超市|便利店|采购|lidl|aldi|rewe|edeka|carrefour|albert heijn|spar/i },
  ], w: /餐|饭|吃|午|晚|早|菜|火锅|烧烤|restaurant|lunch|dinner|brunch/i },
  { k: 'move', n: '交通', c: '#4FA3FF', i: '<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M8 21l-1-4M16 21l1-4"/>', s: [
    { k: 'flight', n: '飞机', i: '<path d="M12 2.5c.8 0 1.3.9 1.3 2v4.7l7.2 4.3v1.9l-7.2-2.2v4.3l2 1.5v1.3L12 19.4l-3.3.9v-1.3l2-1.5v-4.3l-7.2 2.2v-1.9l7.2-4.3V4.5c0-1.1.5-2 1.3-2z"/>', w: /机票|航班|飞机|值机|行李托运|flight|airline|ryanair|easyjet|klm|lufthansa/i },
    { k: 'train', n: '火车', i: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 21l1.5-4M15 21l-1.5-4"/>', w: /火车|高铁|动车|铁路|列车|ICE|TGV|\bIC\b|eurostar|thalys|\bdb\b|\bns\b|sncf|train/i },
    { k: 'transit', n: '公交地铁', i: '<rect x="5" y="3" width="14" height="14" rx="4"/><path d="M5 10h14M9 21l1-4M15 21l-1-4"/>', w: /公交|地铁|巴士|大巴|轻轨|电车|U-?Bahn|S-?Bahn|metro|bus|tram|ov-chipkaart|交通卡/i },
    { k: 'taxi', n: '出租车', i: '<path d="M5 16v-4l2-5h10l2 5v4z"/><path d="M5 16v2M19 16v2M9.5 4h5"/>', w: /出租|打车|网约车|滴滴|uber|bolt|taxi|cab/i },
    { k: 'rental', n: '租车', i: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>', w: /租车|rental|hertz|sixt|europcar|avis/i },
    { k: 'fuel', n: '加油', i: '<path d="M5 20V5h9v15M4 20h11M5 10h9M14 8l3 2v7a1.5 1.5 0 0 0 3 0V9l-3-3"/>', w: /加油|油费|汽油|充电|fuel|gas|petrol|tank/i },
    { k: 'parking', n: '停车过路', i: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3"/>', w: /停车|过路|高速费|路费|vignette|toll|parking/i },
    { k: 'ferry', n: '轮渡', i: '<path d="M3 17c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M5 14l1-5h12l1 5M9 9V5h6v4"/>', w: /轮渡|渡轮|游船|ferry|boat/i },
  ] },
  { k: 'stay', n: '住宿', c: '#8C7BFF', i: '<path d="M3 19V6M3 14h18v5M21 14a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.6"/>', s: [
    { k: 'hotel', n: '酒店', w: /酒店|宾馆|hotel|booking|ibis|marriott|hilton/i },
    { k: 'bnb', n: '民宿', i: '<path d="M4 11l8-6 8 6M6 10v9h12v-9M10 19v-5h4v5"/>', w: /民宿|公寓|airbnb|apartment/i },
    { k: 'hostel', n: '青旅', i: '<path d="M5 4v16M19 4v16M5 9h14M5 15h14"/>', w: /青旅|青年旅舍|床位|hostel/i },
    { k: 'camp', n: '露营', i: '<path d="M3 19L12 5l9 14zM9 19l3-5 3 5"/>', w: /露营|营地|camping/i },
  ], w: /住宿|房费/ },
  { k: 'fun', n: '游玩', c: '#2BC48A', i: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 8v8" stroke-dasharray="2 2"/>', s: [
    { k: 'ticket', n: '景点门票', w: /门票|景点|城堡|塔|乐园|ticket|entry/i },
    { k: 'museum', n: '博物馆', i: '<path d="M3 9l9-5 9 5M5 9v9M9 9v9M15 9v9M19 9v9M3 20h18"/>', w: /博物馆|美术馆|展览|museum|gallery/i },
    { k: 'show', n: '演出', i: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>', w: /演出|音乐会|话剧|歌剧|球赛|concert|opera|show/i },
    { k: 'tour', n: '导游团费', i: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', w: /导游|跟团|团费|一日游|tour|guide/i },
    { k: 'activity', n: '活动体验', i: '<path d="M3 19l6-10 4 6 3-4 5 8z"/>', w: /体验|滑雪|潜水|温泉|骑行|徒步|spa|ski/i },
  ] },
  { k: 'shop', n: '购物', c: '#FF6FA8', i: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>', s: [
    { k: 'souvenir', n: '纪念品', w: /纪念品|明信片|冰箱贴|souvenir/i },
    { k: 'clothes', n: '服饰', i: '<path d="M8 4l-4 3 2 4 2-1v10h8V10l2 1 2-4-4-3c-1 1.5-2.5 2-4 2s-3-.5-4-2z"/>', w: /衣服|鞋|服饰|外套|帽子|zara|h&m|primark/i },
    { k: 'local', n: '特产', i: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-2-4-6-3-5-1s5 1 5 1 4 1 5-1-3-3-5 1"/>', w: /特产|巧克力|奶酪|手信|伴手礼/i },
    { k: 'daily', n: '药品日用', i: '<path d="M7.5 16.5l9-9a3.2 3.2 0 0 0-4.5-4.5l-9 9a3.2 3.2 0 0 0 4.5 4.5zM8 8l4.5 4.5"/>', w: /药|日用|洗漱|防晒|充电器|转换插头|pharmacy|\bdm\b|kruidvat/i },
  ] },
  { k: 'other', n: '其他', c: '#F5B83D', i: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>', s: [
    { k: 'visa', n: '签证证件', i: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/>', w: /签证|护照|证件|visa|passport/i },
    { k: 'insurance', n: '保险', i: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/>', w: /保险|insurance/i },
    { k: 'telecom', n: '通讯流量', i: '<path d="M5 9a10 10 0 0 1 14 0M8 12.5a5.5 5.5 0 0 1 8 0"/><circle cx="12" cy="16.5" r="1.2"/>', w: /电话卡|流量|sim|esim|wifi|话费/i },
    { k: 'tip', n: '小费', i: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5v1.5M12 16v1.5"/>', w: /小费|\btip\b|trinkgeld|fooi/i },
  ] },
];
const PAY = { c: '#9AA3C7', i: '<path d="M4 9h14l-3-3M20 15H6l3 3"/>' };
const CURS = ['EUR', 'USD', 'GBP', 'CHF', 'CNY', 'JPY', 'HKD', 'TWD', 'KRW', 'SGD', 'THB', 'AUD', 'CAD', 'NZD', 'SEK', 'NOK', 'DKK', 'ISK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'TRY', 'MXN', 'BRL', 'ZAR', 'INR', 'IDR', 'MYR', 'PHP', 'ILS'];
const AV = ['#6c5ce7', '#ff6f9f', '#2b9dff', '#22b07d', '#f09a1a', '#a06bff', '#ff6b5b', '#14a8a0'];
const WK = '日一二三四五六';

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
const S = { trips: load(), tid: null, tab: 'bills', m: null, g: null, sel: null };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S.trips)); } catch (e) {} };
const app = document.getElementById('app');

const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const newId = () => crypto.randomUUID?.() ?? uid() + uid();
const svg = (i) => `<svg viewBox="0 0 24 24">${i}</svg>`;
const catOf = (k) => CATS.find((c) => c.k === k) ?? CATS[5];
const subOf = (x) => catOf(x.cat).s.find((s) => s.k === x.sub) ?? null;
const labelOf = (x) => subOf(x)?.n ?? catOf(x.cat).n;
const iconOf = (x) => subOf(x)?.i ?? catOf(x.cat).i;
function shade(hex, i, n) {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let hh = 0, ss = 0;
  if (d) { ss = d / (1 - Math.abs(2 * l - 1)); hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; }
  const f = n > 1 ? i / (n - 1) - 0.5 : 0, H = (hh + f * 34 + 360) % 360, L = Math.min(0.7, Math.max(0.36, l - f * 0.2)), S2 = Math.min(1, ss * (1 - Math.abs(f) * 0.15));
  const C = (1 - Math.abs(2 * L - 1)) * S2, X = C * (1 - Math.abs((H / 60) % 2 - 1)), m = L - C / 2;
  const [r1, g1, b1] = H < 60 ? [C, X, 0] : H < 120 ? [X, C, 0] : H < 180 ? [0, C, X] : H < 240 ? [0, X, C] : H < 300 ? [X, 0, C] : [C, 0, X];
  return '#' + [r1, g1, b1].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}
const subColor = (c, sub) => (sub ? shade(c.c, c.s.indexOf(sub), c.s.length) : c.c);
const colorOf = (x) => subColor(catOf(x.cat), subOf(x));
function guessCat(text) {
  if (!text) return null;
  for (const c of CATS) for (const s of c.s) if (s.w?.test(text)) return { cat: c.k, sub: s.k };
  for (const c of CATS) if (c.w?.test(text)) return { cat: c.k, sub: null };
  return null;
}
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
const PY_B = '阿八嚓哒妸发旮哈讥咔垃妈拏噢妑七呥仨他屲夕丫帀', PY_L = 'ABCDEFGHJKLMNOPQRSTWXYZ';
const zhColl = (() => { try { return new Intl.Collator('zh-Hans-CN-u-co-pinyin'); } catch (e) { return null; } })();
function pyInitial(ch) {
  if (!zhColl) return '';
  let i = PY_L.length - 1;
  while (i >= 0 && zhColl.compare(ch, PY_B[i]) < 0) i--;
  return i >= 0 ? PY_L[i] : '';
}
function initial(name) {
  const s = String(name ?? '').trim(), cjk = [...s].filter((c) => /[\u3400-\u9fff]/.test(c));
  if (cjk.length) { const v = cjk.slice(0, 2).map(pyInitial).join(''); return v || cjk[0]; }
  const words = s.split(/[\s._-]+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?')[0]).toUpperCase();
}
const memberPlanet = (m, i) => m?.planet || PLANETS_NINE[Math.max(i, 0) % 9].key;
const planetAv = (planet, name, cls = '') => `<span class="av pl ${cls}">${planetSvg(planet, { px: 30, spin: false, face: false })}<b>${h(initial(name))}</b></span>`;
function avatar(t, id, cls = '') {
  const i = t.members.findIndex((m) => m.id === id);
  return planetAv(memberPlanet(t.members[i], i), mname(t, id), cls);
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
const curOf = (t, x) => x.cur || t.cur;
const foreign = (t, x) => curOf(t, x) !== t.cur;
const inBase = (t, x) => (foreign(t, x) ? Math.round(x.cents * (x.rateBase === t.cur ? x.rate || 0 : 0)) : x.cents);
function sharesBase(t, x) {
  const sh = shares(x);
  if (!foreign(t, x)) return sh;
  const B = inBase(t, x), ids = Object.keys(sh), raw = ids.map((id) => (x.cents ? B * sh[id] / x.cents : 0));
  const out = Object.fromEntries(ids.map((id, i) => [id, Math.floor(raw[i])]));
  let left = B - Object.values(out).reduce((a, v) => a + v, 0);
  for (const i of ids.map((_, i) => i).sort((a, b) => (raw[b] - Math.floor(raw[b])) - (raw[a] - Math.floor(raw[a])) || a - b)) { if (left <= 0) break; out[ids[i]]++; left--; }
  return out;
}
const total = (t) => exps(t).reduce((s, x) => s + inBase(t, x), 0);
const usedCurs = (t) => [...new Set([t.cur, ...t.items.map((x) => curOf(t, x))])];
const eachMode = (t) => t.settle === 'each' && usedCurs(t).length > 1;
const needRate = (t) => t.items.filter((x) => foreign(t, x) && !(x.rateBase === t.cur && x.rate > 0));
function ledger(t, cur) {
  const r = Object.fromEntries(t.members.map((m) => [m.id, { paid: 0, owe: 0, bal: 0 }]));
  const g = (id) => (r[id] ??= { paid: 0, owe: 0, bal: 0 });
  for (const x of t.items) {
    if (cur && curOf(t, x) !== cur) continue;
    const amt = cur ? x.cents : inBase(t, x);
    if (x.kind === 'pay') { g(x.payer).bal += amt; g(x.to).bal -= amt; continue; }
    g(x.payer).paid += amt; g(x.payer).bal += amt;
    for (const [id, c] of Object.entries(cur ? shares(x) : sharesBase(t, x))) { g(id).owe += c; g(id).bal -= c; }
  }
  return r;
}
async function ensureRates(t) {
  const todo = needRate(t);
  if (!todo.length || S.rating) return;
  S.rating = true;
  let changed = false;
  for (const x of todo) {
    try { const r = await rateOn(curOf(t, x), t.cur, x.date); if (r) { x.rate = r; x.rateBase = t.cur; touch(t, x.id); changed = true; } } catch (e) {}
  }
  S.rating = false;
  if (changed && !S.m) render();
}
async function rateOn(from, to, iso) {
  if (from === to) return 1;
  const r = await ratesOn(iso > today() ? today() : iso);
  return r[from] && r[to] ? +(r[to] / r[from]).toPrecision(8) : 0;
}
function plan(t, cur) {
  const L = ledger(t, cur), cr = [], db = [];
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
      <div class="main"><div class="title">${(t.dest ?? []).slice(0, 3).map(destFlag).join('')}${(t.dest ?? []).length ? ' ' : ''}${h(t.name)}${pendingFor(t).length ? ` <span class="badge">${pendingFor(t).length} 人申请加入</span>` : ''}</div><div class="sub">${t.members.length} 人 · ${exps(t).length} 笔${range}</div></div>
      <div class="num">${money(total(t), t.cur)}</div></div>`;
  }).join('');
  const all = S.trips.reduce((s, t) => s + exps(t).length, 0);
  return `<div class="wrap tr">
    <header class="tr-top"><a class="round ico" href="../" aria-label="行星记账">‹</a><h1>行星旅行记账</h1>
      ${syncBtn()}</header>
    <div class="stack">
      <div class="card cc tr-hero tr-hero-home">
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
  if (needRate(t).length) setTimeout(() => ensureRates(t), 0);
  const others = usedCurs(t).filter((c) => c !== t.cur);
  return `<div class="wrap tr">
    <header class="tr-top"><button class="round ico" data-act="home" aria-label="返回">‹</button><div class="tr-title"><h1>${h(t.name)}</h1>${t.cloud?.num ? `<button class="tr-num" data-act="copy-num" title="点击复制编号">编号 ${h(t.cloud.num)}</button>` : ''}</div>
      ${syncBtn()}
      <button class="round ico" data-act="edit-trip" aria-label="设置">${svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')}</button></header>
    <div class="card cc tr-hero" style="--cc:${p.shade}">
      <div class="between" style="align-items:flex-start"><div>${(t.dest ?? []).length ? `<div class="tr-dest">${t.dest.map((c) => `<span>${destFlag(c)} ${h(destName(c))}</span>`).join('')}</div>` : ''}<div class="muted small">总花费${others.length ? ` · 含 ${others.join('、')}，已折算` : ''}</div><div class="big">${money(tot, t.cur)}</div></div>${planetSvg(p, { px: 64, cls: 'planet' })}</div>
      <div class="tr-hero-sub"><div><div class="muted small">人均</div><b class="num">${money(n ? Math.round(tot / n) : 0, t.cur)}</b></div>
        <div class="avs">${t.members.slice(0, 4).map((m) => avatar(t, m.id)).join('')}${t.members.length > 4 ? `<span class="av more">+${t.members.length - 4}</span>` : ''}</div>
        <div class="right"><div class="muted small">账单</div><b class="num">${exps(t).length} 笔</b></div></div></div>
    ${pendingFor(t).length ? `<button class="card click req-banner" data-act="reqs"><span class="badge">${pendingFor(t).length}</span><span class="txt">人申请加入此账本，等待你审批</span><span class="go">›</span></button>` : ''}
    <button class="invite" data-act="share"><span class="ic">${svg(INVITE_ICON)}</span>
      <span class="txt"><b>邀请同行的人</b><small>已加入 ${t.members.filter((m) => m.uid).length}/${n} 人 · 发送链接，共同记账</small></span><span class="go">›</span></button>
    <button class="card click to-ledger" data-act="link">${planetSvg(PLANET_BRAND, { px: 30, spin: false })}<span class="txt"><b>同步到行星记账</b><small>将本人分摊的支出记入个人账本</small></span><span class="go">›</span></button>
    <div class="seg tseg">${tabs.map(([k, l]) => `<button class="${S.tab === k ? 'on' : ''}" data-act="tab" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="stack">${body}</div>
    ${S.sel ? selBar(t) : '<button class="fab" data-act="add" aria-label="记一笔">＋</button>'}</div>`;
}

function billsView(t) {
  if (!t.items.length) return `<div class="card empty">${planetSvg(t.planet, { px: 60, mood: 0 })}<p class="muted">暂无账单。点击右下角 ＋ 记一笔。</p></div>`;
  const days = new Map();
  for (const x of [...t.items].sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts)) (days.get(x.date) ?? days.set(x.date, []).get(x.date)).push(x);
  return [...days].map(([d, xs]) => `<div class="card"><div class="dayhead"><span>${dayLabel(d)}</span><span class="num">${money(xs.filter((x) => x.kind !== 'pay').reduce((s, x) => s + inBase(t, x), 0), t.cur)}</span></div>
    ${xs.map((x) => billRow(t, x)).join('')}</div>`).join('');
}
function billRow(t, x) {
  const ck = S.sel ? `<span class="ck ${S.sel.has(x.id) ? 'on' : ''}"></span>` : '';
  if (x.kind === 'pay') return `<div class="row click tx ${S.sel?.has(x.id) ? 'picked' : ''}" data-act="detail" data-id="${x.id}">${ck}<div class="tile" style="background:${PAY.c}">${svg(PAY.i)}</div>
    <div class="main"><div class="title">${h(mname(t, x.payer))} → ${h(mname(t, x.to))}</div><div class="sub">还款</div></div><div class="num muted">${money(x.cents, curOf(t, x))}</div></div>`;
  const c = catOf(x.cat), k = Object.values(shares(x)).filter((v) => v > 0).length, sub = subOf(x);
  const who = k === t.members.length ? '全员' : `${k} 人`;
  return `<div class="row click tx ${S.sel?.has(x.id) ? 'picked' : ''}" data-act="detail" data-id="${x.id}">${ck}<div class="tile" style="background:${colorOf(x)}">${svg(iconOf(x))}</div>
    <div class="main"><div class="title">${h(x.title || labelOf(x))}${x.title && sub ? ` <span class="badge gray">${h(sub.n)}</span>` : ''}</div><div class="sub">${avatar(t, x.payer, 'sm')}${h(mname(t, x.payer))} 付 · ${who}${x.mode === 'amt' ? '按金额分' : '均分'}</div></div>
    <div class="amt"><span class="num">${money(x.cents, curOf(t, x))}</span>${foreign(t, x) ? `<span class="small muted">≈ ${inBase(t, x) ? money(inBase(t, x), t.cur) : '汇率获取中'}</span>` : x.mode !== 'amt' && k > 1 ? `<span class="small muted">每人 ${money(Math.round(x.cents / k), t.cur)}</span>` : ''}</div></div>`;
}

function copiedForm(m) {
  const t = trip(), can = navigator.share || window.PlanetApp;
  if (!m.ok) return `${head('请手动复制')}
    <p class="muted small" style="margin:0">当前浏览器不支持自动复制。请长按下方文字，全选后复制，再发送给同行成员。</p>
    <textarea class="invite-text" readonly rows="4">${h(inviteText(t, m))}</textarea>
    <div class="acts">${can ? '<button class="btn" data-act="sys-share">去分享</button>' : ''}<button class="btn primary" data-act="close">完成</button></div>`;
  return `<div class="copied"><span class="ok-ring">${svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}</span>
      <b>邀请已复制</b>
      <p class="muted small">邀请文字和链接已复制到剪贴板。打开微信、WhatsApp 等聊天，粘贴后发送给同行成员即可。</p></div>
    <div class="acts copied-acts"><button class="btn" data-act="close">知道了</button>${can ? '<button class="btn primary" data-act="sys-share">去分享</button>' : '<button class="btn primary" data-act="back-share">返回邀请</button>'}</div>`;
}
function selBar(t) {
  const xs = t.items.filter((x) => S.sel.has(x.id)), sum = xs.filter((x) => x.kind !== 'pay').reduce((s, x) => s + inBase(t, x), 0);
  const all = t.items.length > 0 && t.items.every((x) => S.sel.has(x.id));
  return `<div class="selbar card"><button class="x" data-act="sel-exit" aria-label="退出多选">✕</button>
    <div class="main"><b>已选 ${xs.length} 笔</b><div class="small muted">支出合计 ${money(sum, t.cur)}</div></div>
    <button class="btn sm" data-act="sel-all">${all ? '全不选' : '全选'}</button><button class="btn sm danger" data-act="sel-del" ${xs.length ? '' : 'disabled'}>删除</button></div>`;
}
function detailForm(m) {
  const t = trip(), x = t.items.find((y) => y.id === m.id);
  if (!x) return `${head('账单详情')}<p class="muted">该账单已被删除。</p>`;
  const kv = (k, v) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`;
  if (x.kind === 'pay') return `${head('还款详情')}
    <div class="dt-hero"><div class="tile" style="background:${PAY.c}">${svg(PAY.i)}</div><div class="big num">${money(x.cents, curOf(t, x))}</div></div>
    ${kv('还款人', `${avatar(t, x.payer, 'sm')} ${h(mname(t, x.payer))}`)}${kv('收款人', `${avatar(t, x.to, 'sm')} ${h(mname(t, x.to))}`)}${kv('日期', dayLabel(x.date))}
    <div class="acts"><button class="btn danger" data-act="del-one" data-id="${x.id}">删除</button><button class="btn primary" data-act="edit" data-id="${x.id}">编辑</button></div>`;
  const c = catOf(x.cat), sub = subOf(x), sh = shares(x), mine = t.members.find(isMe);
  const rows = t.members.filter((p) => sh[p.id] > 0).map((p) => `<div class="share-row ${isMe(p) ? 'me' : ''}">${avatar(t, p.id, 'sm')}<span class="nm">${h(p.name)}${meTag(p)}</span><b class="num">${money(sh[p.id], curOf(t, x))}</b></div>`).join('');
  return `${head('账单详情')}
    <div class="dt-hero"><div class="tile" style="background:${colorOf(x)}">${svg(iconOf(x))}</div><div><div class="dt-title">${h(x.title || labelOf(x))}</div><div class="big num">${money(x.cents, curOf(t, x))}</div></div></div>
    ${foreign(t, x) ? kv('折合', x.rate ? `${money(inBase(t, x), t.cur)}<span class="muted small">（1 ${curOf(t, x)} = ${x.rate} ${t.cur}）</span>` : '汇率获取中') : ''}
    ${kv('分类', h(c.n + (sub ? ' · ' + sub.n : '')))}${kv('日期', dayLabel(x.date))}${kv('付款人', `${avatar(t, x.payer, 'sm')} ${h(mname(t, x.payer))}`)}
    ${kv('分摊方式', x.mode === 'amt' ? '按金额' : `均分 · ${Object.keys(sh).length} 人`)}
    ${mine && sh[mine.id] ? kv('本人分摊', `<b class="num">${money(sh[mine.id], curOf(t, x))}</b>`) : ''}
    <div><span class="lbl">每人分摊</span><div class="share-list">${rows}</div></div>
    <div class="acts"><button class="btn danger" data-act="del-one" data-id="${x.id}">删除</button><button class="btn" data-act="copy-one" data-id="${x.id}">复制</button><button class="btn primary" data-act="edit" data-id="${x.id}">编辑</button></div>`;
}
function delForm(m) {
  const t = trip(), xs = t.items.filter((x) => m.ids.includes(x.id));
  return `${head(xs.length > 1 ? `删除 ${xs.length} 笔账单` : '删除账单')}
    <div class="del-list">${xs.slice(0, 6).map((x) => billRow(t, x).replace('data-act="detail"', '').replace(/<span class="ck[^>]*><\/span>/, '')).join('')}${xs.length > 6 ? `<p class="muted small">另有 ${xs.length - 6} 笔</p>` : ''}</div>
    <p class="muted small" style="margin:0">删除后所有成员的账本将同步删除。</p>
    <div class="acts"><button class="btn" data-act="close">取消</button><button class="btn danger" data-act="del-go">删除</button></div>`;
}
function copyExp(t, x) {
  openExp(x);
  Object.assign(S.m, { id: undefined, date: today() });
  delete S.m.id;
}

function settleSection(t, cur) {
  const c = cur ?? t.cur, L = ledger(t, cur), max = Math.max(1, ...t.members.map((m) => Math.abs(L[m.id].bal))), P = plan(t, cur);
  const bals = t.members.map((m) => {
    const r = L[m.id], v = r.bal, cls = v > 0 ? 'in' : v < 0 ? 'out' : 'muted';
    return `<div class="bal"><div class="between"><div class="row" style="padding:0">${avatar(t, m.id)}<div><div class="title">${h(m.name)}${meTag(m)}</div>
      <div class="sub">已付 ${money(r.paid, c)} · 应摊 ${money(r.owe, c)}</div></div></div>
      <div class="right"><div class="num ${cls}">${money(v, c, true)}</div><div class="small muted">${v > 0 ? '应收' : v < 0 ? '应付' : '已平'}</div></div></div>
      <div class="bar"><i style="width:${Math.abs(v) / max * 100}%;background:var(--${v >= 0 ? 'income' : 'expense'})"></i></div></div>`;
  }).join('');
  const xs = P.length ? P.map((x, i) => `<div class="xfer"><div class="names">${avatar(t, x.from, 'sm')}<span>${h(mname(t, x.from))}</span><span class="arr">→</span>${avatar(t, x.to, 'sm')}<span>${h(mname(t, x.to))}</span></div>
      <b class="num">${money(x.cents, c)}</b><button class="btn sm" data-act="settle" data-v="${i}" ${cur ? `data-c="${cur}"` : ''}>已还</button></div>`).join('')
    : `<div class="empty" style="padding:12px">${planetSvg(t.planet, { px: 52 })}<p class="muted">${t.items.length ? '账已结清' : '记账后，将在此显示成员之间的应收应付。'}</p></div>`;
  const tag = cur ? ` <span class="badge gray">${cur}</span>` : '';
  return { P, html: `<div class="card"><div class="hd"><span>建议转账${tag}</span>${P.length ? `<span class="small muted">共 ${P.length} 笔</span>` : ''}</div>${xs}</div>
    <div class="card"><div class="hd"><span>每人收支${tag}</span></div>${bals}</div>` };
}
function settleView(t) {
  const each = eachMode(t), parts = each ? usedCurs(t).map((c) => settleSection(t, c)) : [settleSection(t)];
  const n = parts.reduce((a, p) => a + p.P.length, 0), multi = usedCurs(t).length > 1;
  const head1 = multi ? `<div class="card mode-card"><div class="between"><span class="small muted">${each ? '分币种结算：各币种分别结清' : `按主币种 ${t.cur} 结算：外币按当日汇率折算`}</span>
    <button class="btn sm" data-act="settle-mode">${each ? '改为按主币种' : '改为分币种'}</button></div></div>` : '';
  const acts = n ? `<div class="card acts-card"><div class="acts"><button class="btn" data-act="settle-copy">复制结算单</button><button class="btn primary" data-act="settle-all">一键结清（${n} 笔）</button></div></div>` : '';
  return head1 + parts.map((p) => p.html).join('') + acts;
}

function statsView(t) {
  const tot = total(t);
  if (!tot) return `<div class="card empty">${planetSvg(t.planet, { px: 60, mood: 0 })}<p class="muted">暂无支出</p></div>`;
  const byCat = CATS.map((c) => [c, exps(t).filter((x) => catOf(x.cat) === c).reduce((s, x) => s + inBase(t, x), 0)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
  const subs = (c) => { const m = new Map(); for (const x of exps(t).filter((y) => catOf(y.cat) === c)) { const sb = subOf(x); const key = sb?.k ?? ''; m.set(key, [sb, (m.get(key)?.[1] ?? 0) + inBase(t, x)]); } return [...m.values()].sort((a, b) => b[1] - a[1]); };
  const L = ledger(t), byMem = t.members.map((m) => [m, L[m.id].owe]).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...byMem.map(([, v]) => v));
  const days = new Set(exps(t).map((x) => x.date)).size;
  return `<div class="card"><div class="hd"><span>按分类</span><span class="small muted">${days} 天 · 日均 ${money(Math.round(tot / days), t.cur)}</span></div>
    ${byCat.map(([c, v]) => `<div class="row"><div class="tile sm" style="background:${c.c}">${svg(c.i)}</div><div class="main"><div class="between"><span>${c.n}</span>
      <span><span class="small muted">${Math.round(v / tot * 100)}%</span> <span class="num">${money(v, t.cur)}</span></span></div>
      <div class="bar"><i style="width:${v / tot * 100}%;background:${c.c}"></i></div>
      ${subs(c).some(([sb]) => sb) ? `<div class="subs">${subs(c).map(([sb, sv]) => `<span>${h(sb?.n ?? '未细分')} <b class="num">${money(sv, t.cur)}</b></span>`).join('')}</div>` : ''}</div></div>`).join('')}</div>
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
    <p class="muted small" style="margin:0">请向账本创建人索取 4 位账本编号。提交申请后，须经创建人同意方可加入。</p>
    <label class="f">账本编号<input data-f="num" inputmode="numeric" maxlength="4" placeholder="4 位数字" value="${h(m.num ?? '')}"></label>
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
  const forms = { exp: expForm, pay: payForm, trip: tripForm, share: shareForm, account: accountForm, link: linkForm, joinnum: joinNumForm, reqs: reqsForm, detail: detailForm, del: delForm, copied: copiedForm };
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
    <div class="amt-in"><button class="cur-btn" data-act="cur-open" aria-label="选择币种">${h(sym(m.cur))}<small>${m.cur}▾</small></button><input data-f="amount" inputmode="decimal" placeholder="0.00" value="${h(m.amount)}" ${m.id ? '' : 'autofocus'}></div>
    ${m.curOpen ? `<div class="chips cur-chips">${[...usedCurs(t), ...CURS.filter((c) => !usedCurs(t).includes(c))].map((c) => `<button class="chip plain ${m.cur === c ? 'on' : ''}" data-act="cur" data-v="${c}">${c} ${h(sym(c) !== c ? sym(c) : '')}</button>`).join('')}</div>` : ''}
    ${m.cur !== t.cur ? `<div class="rate-row"><span>1 ${m.cur} =</span><input data-f="rate" inputmode="decimal" placeholder="汇率" value="${h(m.rate ?? '')}"><span>${t.cur}</span><span class="muted small" id="rate-hint">${rateHint(m)}</span></div>` : ''}
    <input data-f="title" placeholder="备注（可空）" value="${h(m.title)}" maxlength="40">
    <div><span class="lbl">分类<span class="muted small">（点击分类展开细分）</span></span>${catGrid(m)}</div>
    <div><span class="lbl">付款人</span><div class="chips">${t.members.map((p) => `<button class="chip ${m.payer === p.id ? 'on' : ''}" data-act="payer" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}</div></div>
    <div><div class="between" style="margin-bottom:6px"><span class="lbl" style="margin:0">分摊方式</span>
      <div class="seg mini"><button class="${m.mode === 'eq' ? 'on' : ''}" data-act="mode" data-v="eq">均分</button><button class="${m.mode === 'amt' ? 'on' : ''}" data-act="mode" data-v="amt">按金额</button></div></div>
      ${split}<div class="small" id="hint" style="margin-top:6px">${hint(m)}</div></div>
    <label class="f">日期<input type="date" data-f="date" value="${h(m.date)}"></label>
    ${ownBox(t, m)}
    <div class="err" id="err"></div>
    <div class="acts">${m.id ? '<button class="btn danger" data-act="del">删除</button>' : ''}<button class="btn" data-act="close">取消</button><button class="btn primary" data-act="save-exp">保存</button></div>`;
}
function catGrid(m) {
  const cells = CATS.map((c) => {
    const on = m.cat === c.k, sb = on && m.sub ? c.s.find((x) => x.k === m.sub) : null;
    return `<button class="ed-cat ${on ? 'on' : ''}${sb ? ' sub' : ''}" data-act="cat" data-v="${c.k}"><span class="tile" style="background:${subColor(c, sb)}">${svg(sb?.i ?? c.i)}</span><span>${h(sb?.n ?? c.n)}</span></button>`;
  }).join('');
  return `<div class="ed-box"><div class="ed-cats" style="--cols:${CATS.length}">${cells}${catArc(m)}</div></div>`;
}
function arcToward(n, cx, cy, box) {
  const DEG = Math.PI / 180, GAP = 66, SPAN = 180;
  const fx = (cx - box.left) / (box.right - box.left), upper = cy < (box.top + box.bottom) / 2;
  const side = fx < 1 / 3 ? 'right' : fx > 2 / 3 ? 'left' : upper ? 'down' : 'up';
  const base = { right: 0, down: 90, left: 180, up: 270 }[side];
  const R = Math.max(84, n > 1 ? GAP * (n - 1) / (SPAN * DEG) : 84);
  const out = [];
  for (let i = 0; i < n; i++) {
    const f = n > 1 ? i / (n - 1) : 0.5;
    const t = (side === 'down' ? base + SPAN / 2 - f * SPAN : side === 'up' ? base - SPAN / 2 + f * SPAN : side === 'right' ? base - SPAN / 2 + f * SPAN : base + SPAN / 2 - f * SPAN) * DEG;
    out.push([Math.round(R * Math.cos(t)), Math.round(R * Math.sin(t))]);
  }
  return out;
}
function catArc(m) {
  if (!m.arc) return '';
  const c = catOf(m.arc), col = CATS.indexOf(c), cols = CATS.length;
  const gr = app.querySelector('.ed-cats')?.getBoundingClientRect(), gridW = gr?.width || Math.min(innerWidth, 520) - 54;
  const cxv = (gr?.left ?? 27) + (col + 0.5) * gridW / cols;
  const card = app.querySelector('.modal .card')?.getBoundingClientRect() ?? { left: 0, right: innerWidth, top: 0, bottom: innerHeight };
  const tile = app.querySelector(`.ed-cat[data-v="${c.k}"] .tile`)?.getBoundingClientRect();
  const cyv = tile ? tile.top + tile.height / 2 : (gr?.top ?? 300) + 22, cxc = tile ? tile.left + tile.width / 2 : cxv;
  const spots = arcToward(c.s.length, cxc, cyv, { left: Math.max(card.left, 0), right: Math.min(card.right, innerWidth), top: Math.max(card.top, 0), bottom: Math.min(card.bottom, innerHeight) });
  const bubbles = c.s.slice(0, spots.length).map((x, k) => {
    const [px, py] = spots[k];
    return `<button class="ed-arc-b${m.sub === x.k ? ' on' : ''}" data-act="sub" data-v="${x.k}" style="--x:${px}px;--y:${py}px;--d:${k * 28}ms"><span class="tile" style="background:${subColor(c, x)}">${svg(x.i ?? c.i)}</span><span>${h(x.n)}</span></button>`;
  }).join('');
  return `<div class="ed-arc" style="--cx:${((col + 0.5) / cols * 100).toFixed(2)}%;--row:0">
    <button class="ed-arc-bg" data-act="arc-x" aria-label="收起"></button>
    <span class="ed-arc-c"><span class="tile" style="background:${c.c}">${svg(c.i)}</span></span>${bubbles}</div>`;
}
function ownBox(t, m) {
  if (!C.session) return '';
  const me = t.members.find(isMe), o = m.own?.[C.session.user] ?? {}, d = C.ledgerInfo;
  const acc = d?.accounts.find((a) => a.id === o.acc);
  const accChip = me && m.payer === me.id ? `<button class="chip lead ${acc ? 'on' : ''}" data-act="own-acc">${acc ? accTile(acc) : tileOf('wallet')}<span>${acc ? h(acc.name) : '支付账户'}</span></button>` : '';
  return `<div><span class="lbl">本人记账信息<span class="muted small">（同步到行星记账时使用，可不填）</span></span>
    <div class="chips">${accChip}<button class="chip lead ${o.proj ? 'on' : ''}" data-act="own-proj">${tileOf('target')}<span>${o.proj ? '项目 · ' + h(o.proj) : '项目'}</span></button></div></div>`;
}
function setOwn(m, patch) {
  const me = C.session.user, cur = { ...(m.own?.[me] ?? {}), ...patch };
  for (const k of Object.keys(cur)) if (cur[k] === '' || cur[k] == null) delete cur[k];
  m.own = { ...(m.own ?? {}) };
  if (Object.keys(cur).length) m.own[me] = cur; else delete m.own[me];
  if (!Object.keys(m.own).length) m.own = undefined;
}
function rateHint(m) {
  const t = trip(), r = parseFloat(String(m.rate ?? '').replace(',', '.')), c = toCents(m.amount);
  if (!(r > 0)) return m.rateLoading ? '正在获取汇率…' : '请填写汇率';
  return `${m.rateManual ? '手动汇率' : `${md(m.date || today())}汇率`} · 折合 ${money(Math.round(c * r), t.cur)}`;
}
async function fetchRate(m) {
  const t = trip();
  if (!t || m.cur === t.cur || m.rateManual) return;
  m.rateLoading = true;
  try { const r = await rateOn(m.cur, t.cur, m.date || today()); if (S.m === m && !m.rateManual) m.rate = r ? String(r) : ''; } catch (e) {}
  m.rateLoading = false;
  if (S.m !== m) return;
  const inp = app.querySelector('[data-f="rate"]'); if (inp && document.activeElement !== inp) inp.value = m.rate ?? '';
  const hn = document.getElementById('rate-hint'); if (hn) hn.textContent = rateHint(m);
}
function hint(m) {
  const t = trip(), c = toCents(m.amount), cur = m.cur ?? t.cur;
  if (m.mode === 'eq') return m.parts.length ? `<span class="muted">${m.parts.length} 人均分，每人 ${money(c ? Math.round(c / m.parts.length) : 0, cur)}</span>` : '<span class="amber">请至少选择一人</span>';
  const sum = Object.values(m.amt).reduce((s, v) => s + toCents(v), 0), left = c - sum;
  if (!c) return `<span class="muted">已分配 ${money(sum, cur)}；总金额留空时按合计保存</span>`;
  return left === 0 ? '<span class="in">✓ 合计与金额一致</span>' : left > 0 ? `<span class="amber">尚有 ${money(left, cur)} 未分配</span>` : `<span class="out">超出 ${money(-left, cur)}</span>`;
}

function payForm(m) {
  const t = trip();
  const pick = (f, v) => `<div class="chips">${t.members.map((p) => `<button class="chip ${v === p.id ? 'on' : ''}" data-act="${f}" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}</div>`;
  return `${head('还款')}
    <div class="amt-in"><span>${h(sym(m.cur ?? t.cur))}</span><input data-f="amount" inputmode="decimal" value="${h(m.amount)}"></div>
    <div><span class="lbl">还款人</span>${pick('payer', m.payer)}</div>
    <div><span class="lbl">收款人</span>${pick('to', m.to)}</div>
    <label class="f">日期<input type="date" data-f="date" value="${h(m.date)}"></label>
    <div class="err" id="err"></div>
    <div class="acts"><button class="btn danger" data-act="del">删除</button><button class="btn" data-act="close">取消</button><button class="btn primary" data-act="save-pay">保存</button></div>`;
}

function destTiles(m) {
  const q = (m.destQ ?? '').trim().toLowerCase(), sel = m.dest ?? [];
  const list = [...sel, ...DESTS.map(([c]) => c).filter((c) => !sel.includes(c))].filter((c) => !q || destName(c).includes(q) || c.toLowerCase().includes(q));
  return list.map((c) => `<button class="dest-tile ${sel.includes(c) ? 'on' : ''}" data-act="dest" data-v="${c}">${destFlag(c)}<span>${h(destName(c))}</span></button>`).join('') || '<p class="muted small" style="grid-column:1/-1;margin:6px 0">没有匹配的国家或地区</p>';
}
function tripForm(m) {
  const t = m.id && trip();
  return `${head(m.id ? '账本设置' : '新建账本')}
    ${t?.cloud?.num ? `<div class="num-line"><span class="muted small">账本编号</span><b class="num">${h(t.cloud.num)}</b></div>` : ''}
    <label class="f">旅行名称<input data-f="name" placeholder="例如：2026 冰岛环岛" value="${h(m.name)}" maxlength="30"></label>
    <div><div class="between" style="margin-bottom:6px"><span class="lbl" style="margin:0">目的地<span class="muted small">（可多选）</span></span>${(m.dest ?? []).length ? `<span class="dest-picked">${m.dest.map(destFlag).join('')}</span>` : ''}</div>
      <input class="dest-q" data-f="destQ" placeholder="搜索国家或地区" value="${h(m.destQ ?? '')}" autocomplete="off">
      <div class="dest-grid">${destTiles(m)}</div></div>
    <div><span class="lbl">星球</span><div class="planet-pick">${PLANETS.map((p) => `<button class="${m.planet === p.key ? 'on' : ''}" data-act="planet" data-v="${p.key}" aria-label="${p.zh}">${planetSvg(p, { px: 34, spin: false })}</button>`).join('')}</div></div>
    <label class="f">主币种（统计与结算以此为准，记账时可另选币种）<select data-f="cur" data-touch="1">${CURS.map((c) => `<option ${m.cur === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <div><span class="lbl">多币种结算方式</span><div class="seg"><button class="${m.settle !== 'each' ? 'on' : ''}" data-act="tsettle" data-v="base">按主币种折算</button><button class="${m.settle === 'each' ? 'on' : ''}" data-act="tsettle" data-v="each">分币种结算</button></div></div>
    <div><span class="lbl">成员</span><div class="stack" style="gap:8px">
      ${m.members.map((p, i) => `<div class="mrow">${planetAv(memberPlanet(p, i), p.name)}<input data-f="mname" data-i="${i}" value="${h(p.name)}" maxlength="12">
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
      ${!logged && !g.sent && C.google ? `<div class="gsi-slot"><button class="btn google-btn" data-act="g-google">${GOOGLE_G}${inv ? '使用 Google 账号登录并加入' : '使用 Google 账号登录'}</button></div>` : ''}</div>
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
  if ((!C.session || S.g?.invite) && typeof gsiMount === 'function') gsiMount(gateGoogle, { text: S.g?.invite ? 'signin_with' : 'continue_with', dark: document.documentElement.dataset.theme === 'dark' });
  const mc = app.querySelector('.modal .card');
  if (mc) mc.scrollTop = sc;
  document.body.style.overflow = S.m ? 'hidden' : '';
}
function ask({ title, text = '', ok = '确定', cancel = '取消', danger = false }) {
  return new Promise((res) => {
    const box = document.createElement('div');
    box.className = 'modal ui-confirm';
    box.innerHTML = `<div class="card grid" role="alertdialog" aria-modal="true"><div class="ui-pl">${plNowPlanet(46, danger ? -1 : 1)}</div>
      <b style="font-size:17px">${h(title)}</b>${text ? `<div class="muted small ui-text">${h(text)}</div>` : ''}
      <div class="between">${cancel !== false ? `<button class="btn" data-v="0">${h(cancel)}</button>` : '<span></span>'}<button class="btn ${danger ? 'danger-fill' : 'primary'}" data-v="1">${h(ok)}</button></div></div>`;
    const close = (v) => { box.remove(); document.removeEventListener('keydown', key, true); res(v); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(false); } };
    box.addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (b) close(b.dataset.v === '1'); else if (e.target === box && cancel !== false) close(false); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(box);
    box.querySelector('button[data-v="1"]').focus();
  });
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
  if (x?.kind === 'pay') { S.m = { type: 'pay', id: x.id, amount: (x.cents / 100).toFixed(2), payer: x.payer, to: x.to, date: x.date, cur: curOf(t, x) }; return; }
  S.m = x
    ? { type: 'exp', id: x.id, amount: (x.cents / 100).toFixed(2), title: x.title, cat: x.cat, sub: x.sub ?? null, manualCat: true, cur: curOf(t, x), rate: x.rateBase === t.cur && x.rate ? String(x.rate) : '', rateManual: !!x.rateManual, own: x.own, payer: x.payer, date: x.date, mode: x.mode,
      parts: x.mode === 'eq' ? [...x.parts] : t.members.map((p) => p.id),
      amt: x.mode === 'amt' ? Object.fromEntries(Object.entries(x.split).map(([k, v]) => [k, (v / 100).toFixed(2)])) : {} }
    : { type: 'exp', amount: '', title: '', cat: 'food', sub: null, cur: usedCurs(t).includes(t.lastCur) ? t.lastCur : t.cur, rate: '', payer: t.members.find(isMe)?.id ?? t.members[0]?.id, date: today(), mode: 'eq', parts: t.members.map((p) => p.id), amt: {} };
  if (S.m.cur !== t.cur && !S.m.rate) fetchRate(S.m);
  if (C.session && !C.ledgerInfo) ledgerInfo().then(() => { if (S.m?.type === 'exp') render(); }).catch(() => {});
}
function saveExp() {
  const t = trip(), m = S.m;
  let cents = toCents(m.amount);
  const x = { id: m.id ?? uid(), kind: 'exp', title: m.title.trim(), cat: m.cat, ...(m.sub ? { sub: m.sub } : {}), payer: m.payer, date: m.date || today(), mode: m.mode };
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
  if (m.cur && m.cur !== t.cur) {
    const r = parseFloat(String(m.rate ?? '').replace(',', '.'));
    if (!(r > 0)) return err(m.rateLoading ? '正在获取汇率，请稍候。' : '请填写汇率。');
    Object.assign(x, { cur: m.cur, rate: r, rateBase: t.cur, ...(m.rateManual ? { rateManual: true } : {}) });
  }
  if (m.own) x.own = m.own;
  t.lastCur = m.cur;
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
    case 'home': S.tid = null; S.tab = 'bills'; S.sel = null; history.replaceState(null, '', location.pathname); break;
    case 'open': S.tid = el.dataset.id; S.tab = 'bills'; scrollTo(0, 0); break;
    case 'tab': S.tab = v; S.sel = null; break;
    case 'new-trip': S.m = { type: 'trip', name: '', cur: S.trips[0]?.cur ?? 'EUR', settle: 'base', dest: [], planet: PLANETS_NINE[Math.floor(Math.random() * 9)].key, members: [{ id: uid(), name: shortName() || '我', uid: C.session?.user }], newm: '' }; break;
    case 'edit-trip': S.m = { type: 'trip', id: t.id, name: t.name, cur: t.cur, settle: t.settle ?? 'base', dest: [...(t.dest ?? [])], planet: t.planet, members: t.members.map((p) => ({ ...p })), newm: '' }; break;
    case 'planet': m.planet = v; break;
    case 'madd': if (!m.newm.trim()) return; m.members.push({ id: uid(), name: m.newm.trim() }); m.newm = ''; render(); app.querySelector('[data-f="newm"]')?.focus(); return;
    case 'mdel': m.members.splice(+v, 1); break;
    case 'save-trip': {
      const name = m.name.trim(), members = m.members.map((p) => ({ ...p, name: p.name.trim() })).filter((p) => p.name);
      if (m.newm.trim()) members.push({ id: uid(), name: m.newm.trim() });
      if (!name) return err('请填写账本名称。');
      if (!members.length) return err('请至少添加一位成员。');
      if (new Set(members.map((p) => p.name)).size < members.length) return err('成员名称不可重复。');
      if (m.id) Object.assign(t, { name, cur: m.cur, settle: m.settle, dest: m.dest ?? [], planet: m.planet, members });
      else { const n = { id: newId(), name, cur: m.cur, settle: m.settle, dest: m.dest ?? [], planet: m.planet, members, items: [], created: Date.now() }; S.trips.push(n); S.tid = n.id; }
      touch(trip()); S.m = null; break;
    }
    case 'del-trip': {
      const leave = t.cloud && t.cloud.owner !== C.session?.user;
      if (!await ask(leave ? { title: `退出「${t.name}」？`, text: '退出后须由其他成员重新邀请方可加入。', ok: '退出账本', danger: true }
        : { title: `删除「${t.name}」？`, text: `其中 ${t.items.length} 笔账单将一并删除${t.cloud ? '，所有成员的账本同步删除' : ''}，删除后无法恢复。`, ok: '删除账本', danger: true })) return;
      try { await removeRemote(t); } catch (e) { return err(e.message); }
      drop(t); save(); persist(); S.m = null; break;
    }
    case 'add': if (!t.members.length) return; openExp(); break;
    case 'edit': openExp(t.items.find((x) => x.id === el.dataset.id)); break;
    case 'detail': S.m = { type: 'detail', id: el.dataset.id }; break;
    case 'del-one': S.m = { type: 'del', ids: [el.dataset.id] }; break;
    case 'copy-one': copyExp(t, t.items.find((x) => x.id === el.dataset.id)); break;
    case 'del-go': {
      const ids = new Set(m.ids);
      t.items = t.items.filter((x) => !ids.has(x.id));
      for (const id of ids) touch(t, id);
      S.m = null; S.sel = null; toast(`已删除 ${ids.size} 笔账单`); break;
    }
    case 'sel-exit': S.sel = null; break;
    case 'sel-all': S.sel = t.items.every((x) => S.sel.has(x.id)) ? new Set() : new Set(t.items.map((x) => x.id)); break;
    case 'sel-del': if (!S.sel.size) return; S.m = { type: 'del', ids: [...S.sel] }; break;
    case 'cur-open': m.curOpen = !m.curOpen; break;
    case 'tsettle': m.settle = v; break;
    case 'dest': {
      const d = m.dest ?? [];
      m.dest = d.includes(v) ? d.filter((x) => x !== v) : [...d, v];
      const cur = DESTS.find(([c]) => c === m.dest[0])?.[2];
      if (!m.id && !m.curTouched && cur && CURS.includes(cur)) m.cur = cur;
      break;
    }
    case 'cur': m.cur = v; m.curOpen = false; m.rateManual = false; m.rate = ''; fetchRate(m); break;
    case 'cat': if (m.cat !== v) { m.sub = null; m.cat = v; m.arc = v; } else m.arc = m.arc ? null : v; m.manualCat = true; break;
    case 'sub': m.sub = m.sub === v ? null : v; m.arc = null; m.manualCat = true; break;
    case 'arc-x': m.arc = null; break;
    case 'own-acc': case 'own-proj': {
      let d;
      try { d = await ledgerInfo(); } catch (x) { return toast(x.message); }
      const o = m.own?.[C.session.user] ?? {};
      if (a === 'own-acc') {
        const v = await pick({ title: '支付账户', grid: true, cur: o.acc, items: d.accounts.map((x) => ({ v: x.id, label: h(x.name) + (x.currency ? ` <small class="muted">${h(x.currency)}</small>` : ''), lead: accTile(x) })) });
        if (v === undefined || S.m !== m) return;
        setOwn(m, { acc: v === '' ? null : Number(v) });
      } else {
        const v = await pick({ title: '项目', cur: o.proj, allowNew: true, items: d.projects.map((n) => ({ v: n, label: h(n) })) });
        if (v === undefined || S.m !== m) return;
        if (v?.added) { setOwn(m, { proj: v.added }); addProject(v.added).catch(() => {}); } else setOwn(m, { proj: v || null });
      }
      break;
    }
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
    case 'del': if (!await ask({ title: '删除这笔账单？', text: '所有成员的账本将同步删除。', ok: '删除', danger: true })) return; t.items = t.items.filter((x) => x.id !== m.id); touch(t, m.id); S.m = null; break;
    case 'settle': {
      const c = el.dataset.c || undefined, x = plan(t, c)[+v];
      const pid = uid();
      t.items.push({ id: pid, kind: 'pay', payer: x.from, to: x.to, cents: x.cents, date: today(), ts: Date.now(), ...(c && c !== t.cur ? { cur: c } : {}) });
      touch(t, pid); toast(`已记录：${mname(t, x.from)} 还款给 ${mname(t, x.to)} ${money(x.cents, c ?? t.cur)}`); break;
    }
    case 'settle-mode': t.settle = eachMode(t) ? 'base' : 'each'; touch(t); break;
    case 'settle-all': {
      const plans = eachMode(t) ? usedCurs(t).map((c) => [c, plan(t, c)]) : [[undefined, plan(t)]], n = plans.reduce((a, [, P]) => a + P.length, 0);
      if (!await ask({ title: '一键结清', text: `将按建议记录 ${n} 笔还款，记录后全部成员结清。`, ok: '记录还款' })) return;
      for (const [c, P] of plans) for (const x of P) { const pid = uid(); t.items.push({ id: pid, kind: 'pay', payer: x.from, to: x.to, cents: x.cents, date: today(), ts: Date.now(), ...(c && c !== t.cur ? { cur: c } : {}) }); touch(t, pid); }
      toast(`已结清，共记录 ${n} 笔还款`); break;
    }
    case 'settle-copy': {
      const tot = total(t), sec = eachMode(t) ? usedCurs(t).map((c) => [c, plan(t, c)]).filter(([, P]) => P.length) : [[t.cur, plan(t)]];
      const lines = sec.map(([c, P]) => (sec.length > 1 ? `〔${c}〕\n` : '') + P.map((x) => `${mname(t, x.from)} → ${mname(t, x.to)}  ${money(x.cents, c)}`).join('\n')).join('\n\n');
      const text = `【${t.name}】结算单\n总花费 ${money(tot, t.cur)} · 人均 ${money(Math.round(tot / t.members.length), t.cur)}\n\n${lines}`;
      try { await navigator.clipboard.writeText(text); toast('结算单已复制'); } catch (_) { await ask({ title: '请复制以下结算单', text, ok: '完成', cancel: false }); }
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
      try { await navigator.clipboard.writeText(inviteText(t, m)); S.m = { ...m, type: 'copied', ok: true }; } catch (_) { S.m = { ...m, type: 'copied', ok: false }; }
      break;
    case 'back-share': S.m = { ...m, type: 'share' }; break;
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
      if (!/^\d{4}$/.test(n)) return err('请填写 4 位账本编号。');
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
    case 'sign-out': if (!await ask({ title: '退出登录？', text: '行星记账将同时退出；本机缓存的账本将被清除，重新登录后自动同步。', ok: '退出登录' })) return; signOut(); S.m = null; break;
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
  else if (f === 'cur' && m.type === 'trip') { m.cur = e.target.value; m.curTouched = true; }
  if (f === 'destQ' && m.type === 'trip') { const g = app.querySelector('.dest-grid'); if (g) g.innerHTML = destTiles(m); }
  else m[f] = e.target.value;
  if (m.type === 'exp' && (f === 'amount' || f === 'amt')) document.getElementById('hint').innerHTML = hint(m);
  if (m.type === 'exp' && f === 'rate') m.rateManual = true;
  if (m.type === 'exp' && f === 'date' && !m.rateManual) fetchRate(m);
  if (m.type === 'exp' && (f === 'rate' || f === 'amount')) { const hn = document.getElementById('rate-hint'); if (hn) hn.textContent = rateHint(m); }
  if (m.type === 'exp' && f === 'title' && !m.manualCat) {
    const g = guessCat(m.title);
    if (g && (g.cat !== m.cat || g.sub !== m.sub)) { Object.assign(m, g); const pos = e.target.selectionStart; render(); const inp = app.querySelector('[data-f="title"]'); inp?.focus(); inp?.setSelectionRange(pos, pos); }
  }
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
// Google 按钮拿到凭证后：被邀请时先核对名称，然后换登录状态并加入（和 gateGo 的密码登录一样）
async function gateGoogle(idToken, nonce) {
  const g = S.g ?? {}, inv = g.invite, name = (g.name ?? '').trim();
  if (inv) {
    if (!inv.info) return err('正在读取邀请信息，请稍候。');
    if (!name) return err('请先填写账本内显示名称，再使用 Google 登录。');
    if (!g.planet) return err('请先选择主题星球，再使用 Google 登录。');
  }
  try {
    saveSession(await gsiExchange(CLOUD.url, CLOUD.key, idToken, nonce));
    await afterLogin();
    if (inv) { const id = await joinCode(inv.code); claimMember(id, name, g.planet); S.tid = id; S.tab = 'bills'; if (!C.nick) setNick(name).catch(() => {}); }
  } catch (x) { if (C.session) { S.g = null; render(); toast(x.message); return; } return err(x.message); }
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
const SW = { row: null, x0: 0, y0: 0, dx: 0, mode: '', armed: false, lp: 0, swallow: 0, strip: null };
const rowAt = (el) => { const r = el?.closest?.('.row.tx'); return r && !r.closest('.modal') ? r : null; };
const swOff = (d) => { const a = Math.abs(d); return Math.sign(d) * (a <= 64 ? a : 64 + (a - 64) * 0.32); };
function selToggle(id) { if (!S.sel) S.sel = new Set(); if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id); render(); }
function swPaint(row, d) {
  const x = swOff(d), left = d < 0, armed = Math.abs(d) >= row.offsetWidth * 0.55;
  row.style.transition = 'none'; row.style.transform = `translateX(${x}px)`;
  let s = SW.strip;
  if (!s || s.parentElement !== row) { s = SW.strip = document.createElement('div'); s.innerHTML = '<span></span>'; row.appendChild(s); row.closest('.card')?.classList.add('sw-clip'); }
  s.className = `swstrip ${left ? 'del' : 'copy'}${armed ? ' armed' : ''}`;
  s.style.width = Math.abs(x) + 'px';
  s.querySelector('span').textContent = armed ? (left ? '松手删除' : '松手复制') : '继续拉';
  SW.armed = armed;
}
function swRelease(row) {
  row.style.transition = 'transform .45s cubic-bezier(.34, 1.56, .64, 1)'; row.style.transform = '';
  const strip = SW.strip; SW.strip = null;
  if (strip) { strip.style.transition = 'width .45s cubic-bezier(.34, 1.56, .64, 1), opacity .3s'; strip.style.width = '0px'; strip.style.opacity = '0'; }
  setTimeout(() => { strip?.remove(); row.closest('.card')?.classList.remove('sw-clip'); }, 460);
}
app.addEventListener('touchstart', (ev) => {
  if (ev.touches.length !== 1 || S.m) { SW.row = null; return; }
  const row = rowAt(ev.target); SW.row = row;
  if (!row) return;
  const p = ev.touches[0]; Object.assign(SW, { x0: p.clientX, y0: p.clientY, dx: 0, mode: '', armed: false });
  clearTimeout(SW.lp);
  SW.lp = setTimeout(() => {
    if (SW.row !== row || SW.mode) return;
    SW.mode = 'lp'; SW.swallow = Date.now() + 900;
    try { navigator.vibrate?.(12); } catch (e) {}
    selToggle(row.dataset.id);
  }, 500);
}, { passive: true });
app.addEventListener('touchmove', (ev) => {
  const row = SW.row;
  if (!row || SW.mode === 'v' || SW.mode === 'lp') return;
  const p = ev.touches[0], dx = p.clientX - SW.x0, dy = p.clientY - SW.y0;
  if (!SW.mode) {
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    clearTimeout(SW.lp);
    SW.mode = !S.sel && Math.abs(dx) >= 14 && Math.abs(dx) > Math.abs(dy) * 1.6 ? 'h' : Math.abs(dy) >= 10 ? 'v' : '';
    if (SW.mode !== 'h') return;
    SW.x0 = p.clientX - Math.sign(dx) * 2;
  }
  ev.preventDefault();
  SW.dx = p.clientX - SW.x0; swPaint(row, SW.dx);
}, { passive: false });
function swEnd() {
  clearTimeout(SW.lp);
  const row = SW.row, mode = SW.mode, armed = SW.armed, d = SW.dx;
  SW.row = null; SW.mode = ''; SW.armed = false;
  if (!row || mode !== 'h') return;
  SW.swallow = Date.now() + 450;
  swRelease(row);
  if (!armed) return;
  const t = trip(), x = t?.items.find((y) => y.id === row.dataset.id);
  if (!x) return;
  if (d < 0) S.m = { type: 'del', ids: [x.id] };
  else if (x.kind === 'pay') return toast('还款记录不支持复制。');
  else copyExp(t, x);
  render();
}
app.addEventListener('touchend', swEnd);
app.addEventListener('touchcancel', swEnd);
app.addEventListener('contextmenu', (ev) => {
  const row = rowAt(ev.target);
  if (!row) return;
  ev.preventDefault();
  if (SW.mode === 'lp' || SW.row) return;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) selToggle(row.dataset.id);
});
{
  let tm = 0, px = 0, py = 0;
  app.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
    const row = rowAt(ev.target); if (!row) return;
    px = ev.clientX; py = ev.clientY; clearTimeout(tm);
    tm = setTimeout(() => { tm = 0; if (!row.isConnected) return; SW.swallow = Date.now() + 1500; selToggle(row.dataset.id); }, 500);
  });
  app.addEventListener('pointermove', (ev) => { if (tm && Math.hypot(ev.clientX - px, ev.clientY - py) > 6) { clearTimeout(tm); tm = 0; } });
  for (const n of ['pointerup', 'pointercancel']) app.addEventListener(n, () => { clearTimeout(tm); tm = 0; });
}
app.addEventListener('click', (ev) => {
  const row = rowAt(ev.target);
  if (!row) return;
  if (Date.now() < SW.swallow) { ev.stopPropagation(); ev.preventDefault(); SW.swallow = 0; return; }
  if (S.sel) { ev.stopPropagation(); ev.preventDefault(); selToggle(row.dataset.id); }
}, true);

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
