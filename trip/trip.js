'use strict';

const KEY = 'trip.ledger.v1';
const CATS = [
  { k: 'food', n: '餐饮', e: 'Food', c: '#FF8A5B', i: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2.2 2-2.2 6 0 8v10"/>', s: [
    { k: 'meal', n: '正餐', e: 'Meals', w: /正餐|晚餐|午餐|晚饭|午饭|大餐|饭店|餐厅|火锅|烧烤|restaurant|dinner|lunch/i },
    { k: 'snack', n: '快餐小吃', e: 'Snacks', i: '<path d="M4 10h16l-1.5 9h-13zM8 10l1-5M16 10l-1-5"/>', w: /快餐|小吃|汉堡|麦当劳|肯德基|kebab|döner|披萨|pizza|面包|早餐/i },
    { k: 'coffee', n: '咖啡饮品', e: 'Coffee', i: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/>', w: /咖啡|奶茶|饮料|果汁|coffee|café|starbucks|星巴克/i },
    { k: 'bar', n: '酒吧', e: 'Bars', i: '<path d="M6 4h12l-6 8zM12 12v7M8 20h8"/>', w: /酒吧|啤酒|红酒|鸡尾酒|\bbar\b|pub|beer|wine/i },
    { k: 'market', n: '超市', e: 'Groceries', i: '<path d="M3 4h2l2.4 10.5h10L19 7H6"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>', w: /超市|便利店|采购|lidl|aldi|rewe|edeka|carrefour|albert heijn|spar/i },
  ], w: /餐|饭|吃|午|晚|早|菜|火锅|烧烤|restaurant|lunch|dinner|brunch/i },
  { k: 'move', n: '交通', e: 'Transport', c: '#4FA3FF', i: '<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M8 21l-1-4M16 21l1-4"/>', s: [
    { k: 'flight', n: '飞机', e: 'Flights', i: '<path d="M12 2.5c.8 0 1.3.9 1.3 2v4.7l7.2 4.3v1.9l-7.2-2.2v4.3l2 1.5v1.3L12 19.4l-3.3.9v-1.3l2-1.5v-4.3l-7.2 2.2v-1.9l7.2-4.3V4.5c0-1.1.5-2 1.3-2z"/>', w: /机票|航班|飞机|值机|行李托运|flight|airline|ryanair|easyjet|klm|lufthansa/i },
    { k: 'train', n: '火车', e: 'Trains', i: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 21l1.5-4M15 21l-1.5-4"/>', w: /火车|高铁|动车|铁路|列车|ICE|TGV|\bIC\b|eurostar|thalys|\bdb\b|\bns\b|sncf|train/i },
    { k: 'transit', n: '公交地铁', e: 'Transit', i: '<rect x="5" y="3" width="14" height="14" rx="4"/><path d="M5 10h14M9 21l1-4M15 21l-1-4"/>', w: /公交|地铁|巴士|大巴|轻轨|电车|U-?Bahn|S-?Bahn|metro|bus|tram|ov-chipkaart|交通卡/i },
    { k: 'taxi', n: '出租车', e: 'Taxis', i: '<path d="M5 16v-4l2-5h10l2 5v4z"/><path d="M5 16v2M19 16v2M9.5 4h5"/>', w: /出租|打车|网约车|滴滴|uber|bolt|taxi|cab/i },
    { k: 'rental', n: '租车', e: 'Car hire', i: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>', w: /租车|rental|hertz|sixt|europcar|avis/i },
    { k: 'fuel', n: '加油', e: 'Fuel', i: '<path d="M5 20V5h9v15M4 20h11M5 10h9M14 8l3 2v7a1.5 1.5 0 0 0 3 0V9l-3-3"/>', w: /加油|油费|汽油|充电|fuel|gas|petrol|tank/i },
    { k: 'parking', n: '停车过路', e: 'Parking', i: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3"/>', w: /停车|过路|高速费|路费|vignette|toll|parking/i },
    { k: 'ferry', n: '轮渡', e: 'Ferries', i: '<path d="M3 17c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M5 14l1-5h12l1 5M9 9V5h6v4"/>', w: /轮渡|渡轮|游船|ferry|boat/i },
  ] },
  { k: 'stay', n: '住宿', e: 'Lodging', c: '#8C7BFF', i: '<path d="M3 19V6M3 14h18v5M21 14a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.6"/>', s: [
    { k: 'hotel', n: '酒店', e: 'Hotels', w: /酒店|宾馆|hotel|booking|ibis|marriott|hilton/i },
    { k: 'bnb', n: '民宿', e: 'B&B', i: '<path d="M4 11l8-6 8 6M6 10v9h12v-9M10 19v-5h4v5"/>', w: /民宿|公寓|airbnb|apartment/i },
    { k: 'hostel', n: '青旅', e: 'Hostels', i: '<path d="M5 4v16M19 4v16M5 9h14M5 15h14"/>', w: /青旅|青年旅舍|床位|hostel/i },
    { k: 'camp', n: '露营', e: 'Camping', i: '<path d="M3 19L12 5l9 14zM9 19l3-5 3 5"/>', w: /露营|营地|camping/i },
  ], w: /住宿|房费/ },
  { k: 'fun', n: '游玩', e: 'Sights', c: '#2BC48A', i: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 8v8" stroke-dasharray="2 2"/>', s: [
    { k: 'ticket', n: '景点门票', e: 'Tickets', w: /门票|景点|城堡|塔|乐园|ticket|entry/i },
    { k: 'museum', n: '博物馆', e: 'Museums', i: '<path d="M3 9l9-5 9 5M5 9v9M9 9v9M15 9v9M19 9v9M3 20h18"/>', w: /博物馆|美术馆|展览|museum|gallery/i },
    { k: 'show', n: '演出', e: 'Shows', i: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>', w: /演出|音乐会|话剧|歌剧|球赛|concert|opera|show/i },
    { k: 'tour', n: '导游团费', e: 'Tours', i: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', w: /导游|跟团|团费|一日游|tour|guide/i },
    { k: 'activity', n: '活动体验', e: 'Experiences', i: '<path d="M3 19l6-10 4 6 3-4 5 8z"/>', w: /体验|滑雪|潜水|温泉|骑行|徒步|spa|ski/i },
  ] },
  { k: 'shop', n: '购物', e: 'Shopping', c: '#FF6FA8', i: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>', s: [
    { k: 'souvenir', n: '纪念品', e: 'Souvenirs', w: /纪念品|明信片|冰箱贴|souvenir/i },
    { k: 'clothes', n: '服饰', e: 'Clothing', i: '<path d="M8 4l-4 3 2 4 2-1v10h8V10l2 1 2-4-4-3c-1 1.5-2.5 2-4 2s-3-.5-4-2z"/>', w: /衣服|鞋|服饰|外套|帽子|zara|h&m|primark/i },
    { k: 'local', n: '特产', e: 'Local goods', i: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-2-4-6-3-5-1s5 1 5 1 4 1 5-1-3-3-5 1"/>', w: /特产|巧克力|奶酪|手信|伴手礼/i },
    { k: 'daily', n: '药品日用', e: 'Essentials', i: '<path d="M7.5 16.5l9-9a3.2 3.2 0 0 0-4.5-4.5l-9 9a3.2 3.2 0 0 0 4.5 4.5zM8 8l4.5 4.5"/>', w: /药|日用|洗漱|防晒|充电器|转换插头|pharmacy|\bdm\b|kruidvat/i },
  ] },
  { k: 'other', n: '其他', e: 'Other', c: '#F5B83D', i: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>', s: [
    { k: 'visa', n: '签证证件', e: 'Visas & IDs', i: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/>', w: /签证|护照|证件|visa|passport/i },
    { k: 'insurance', n: '保险', e: 'Insurance', i: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/>', w: /保险|insurance/i },
    { k: 'telecom', n: '通讯流量', e: 'Phone & data', i: '<path d="M5 9a10 10 0 0 1 14 0M8 12.5a5.5 5.5 0 0 1 8 0"/><circle cx="12" cy="16.5" r="1.2"/>', w: /电话卡|流量|sim|esim|wifi|话费/i },
    { k: 'tip', n: '小费', e: 'Tips', i: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5v1.5M12 16v1.5"/>', w: /小费|\btip\b|trinkgeld|fooi/i },
  ] },
];
// 分类名按当前语言显示（n 是中文、e 是英文；存的只是 k，不受影响）
for (const c of CATS) for (const o of [c, ...c.s]) { const zh = o.n; Object.defineProperty(o, 'n', { get: () => tr(zh, o.e) }); }
const PAY = { c: '#9AA3C7', i: '<path d="M4 9h14l-3-3M20 15H6l3 3"/>' };
const CURS = ['EUR', 'USD', 'GBP', 'CHF', 'CNY', 'JPY', 'HKD', 'TWD', 'KRW', 'SGD', 'THB', 'AUD', 'CAD', 'NZD', 'SEK', 'NOK', 'DKK', 'ISK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'TRY', 'MXN', 'BRL', 'ZAR', 'INR', 'IDR', 'MYR', 'PHP', 'ILS'];
const AV = ['#6c5ce7', '#ff6f9f', '#2b9dff', '#22b07d', '#f09a1a', '#a06bff', '#ff6b5b', '#14a8a0'];
const WK = '日一二三四五六';

/** 英文计数：1 person / 3 people。 */
const nEn = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
const S = { trips: load(), tid: null, tab: 'bills', m: null, g: null, w: null, sel: null };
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
const isOwner = (t) => !t?.cloud || t.cloud.owner === C.session?.user;
/** 谁能从名单里移除：自己不行（用「退出账本」）；已加入的人只有创建人能移除；没加入的谁都能移除。有账单的点了会提示先改账单。 */
const canDrop = (t, p) => !isMe(p) && (!p.uid || !t || isOwner(t));
const meTag = (m) => (isMe(m) ? ` <span class="badge gray">${tr('我', 'You')}</span>` : '');
function dayLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const diff = Math.round((Date.parse(today()) - Date.parse(iso)) / 864e5);
  const dt = new Date(y, m - 1, d), rel = diff === 0 ? tr('今天 · ', 'Today · ') : diff === 1 ? tr('昨天 · ', 'Yesterday · ') : '';
  return rel + tr(`${m}月${d}日 星期${WK[dt.getDay()]}`, dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
}
const md = (iso) => { const [y, m, d] = iso.split('-').map(Number); return tr(`${m}月${d}日`, new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })); };

/** 旅行日期：12月16日–12月24日；不是今年的带上年份。只填了开始就写「12月16日起」。没填是空串。 */
const dateSpan = (a, b) => {
  const y = (iso) => (iso.slice(0, 4) === today().slice(0, 4) ? md(iso) : tr(`${+iso.slice(0, 4)}年${md(iso)}`, `${md(iso)}, ${iso.slice(0, 4)}`));
  return !b || a === b ? y(a) : `${y(a)}–${a.slice(0, 4) === b.slice(0, 4) ? md(b) : y(b)}`;
};
const spanDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1;
const tripDates = (t) => (!t.start ? '' : t.end ? `${dateSpan(t.start, t.end)} · ${tr(`${spanDays(t.start, t.end)} 天`, nEn(spanDays(t.start, t.end), 'day'))}` : tr(`${dateSpan(t.start)}起`, `From ${dateSpan(t.start)}`));
/** 每天的旅行地点（本人自己填的），没填是空串。 */
const placeOf = (t, iso) => t.places?.[iso] ?? '';
const PLACE_DAYS = 120;
/** 从开始到结束的每一天；日期没填全、填反了或太长（多半是年份还没输完）是空的。 */
function tripDays(a, b) {
  const n = a && b ? spanDays(a, b) : 0, from = Date.parse(a);
  return n > 0 && n <= PLACE_DAYS ? Array.from({ length: n }, (_, i) => new Date(from + i * 864e5).toISOString().slice(0, 10)) : [];
}
/** 账本设置里逐日填地点的那几行。 */
function placeRows(m) {
  const ds = tripDays(m.start, m.end);
  return ds.length ? `<span class="lbl">${tr('每日地点', 'Places by day')}<span class="muted small">${tr('（选填）', ' (optional)')}</span></span><div class="pl-list">${ds.map((d, i) => `<label class="pl-row"><span><b>${md(d)}</b><small class="muted">${tr(`第 ${i + 1} 天`, `Day ${i + 1}`)}</small></span><input data-f="place" data-i="${d}" value="${h(m.places?.[d] ?? '')}" maxlength="30" placeholder="${tr('输入地点', 'Enter a place')}"></label>`).join('')}</div>` : '';
}
/** 算日均用的天数：填了旅行日期按旅行天数（还在路上就算到今天），没填按有账单的天数。 */
function statDays(t) {
  const now = today();
  if (t.start && t.end && now >= t.start) return spanDays(t.start, now < t.end ? now : t.end);
  return new Set(exps(t).map((x) => x.date)).size;
}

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
  const r = Object.fromEntries(t.members.map((m) => [m.id, { paid: 0, owe: 0, bal: 0, sent: 0, recv: 0 }]));
  const g = (id) => (r[id] ??= { paid: 0, owe: 0, bal: 0, sent: 0, recv: 0 });
  for (const x of t.items) {
    if (cur && curOf(t, x) !== cur) continue;
    const amt = cur ? x.cents : inBase(t, x);
    if (x.kind === 'pay') { g(x.payer).bal += amt; g(x.payer).sent += amt; g(x.to).bal -= amt; g(x.to).recv += amt; continue; }
    g(x.payer).paid += amt; g(x.payer).bal += amt;
    for (const [id, c] of Object.entries(cur ? shares(x) : sharesBase(t, x))) { g(id).owe += c; g(id).bal -= c; }
  }
  return r;
}
/** 还款实际付的币种和金额（got）；没另外填就是抵销的那个数。 */
const gotOf = (t, x) => x.got ?? { cur: curOf(t, x), cents: x.cents };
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
    const range = t.start ? ` · ${dateSpan(t.start, t.end)}` : ds.length ? ` · ${md(ds[0])}${ds[0] !== ds.at(-1) ? '–' + md(ds.at(-1)) : ''}` : '';
    return `<div class="card click trip-item" data-act="open" data-id="${t.id}">
      ${planetSvg(t.planet, { px: 52 })}
      <div class="main"><div class="title">${(t.dest ?? []).slice(0, 3).map(destFlag).join('')}${(t.dest ?? []).length ? ' ' : ''}${h(t.name)}${pendingFor(t).length ? ` <span class="badge">${tr(`${pendingFor(t).length} 人申请加入`, nEn(pendingFor(t).length, 'join request'))}</span>` : ''}</div><div class="sub">${tr(`${t.members.length} 人 · ${exps(t).length} 笔`, `${nEn(t.members.length, 'person', 'people')} · ${nEn(exps(t).length, 'expense')}`)}${range}</div></div>
      <div class="num">${money(total(t), t.cur)}</div></div>`;
  }).join('');
  const all = S.trips.reduce((s, t) => s + exps(t).length, 0);
  return `<div class="wrap tr">
    <header class="tr-top"><a class="round ico" href="../" aria-label="${tr('行星记账', 'Planet Ledger')}">‹</a><h1>${tr('行星旅行记账', 'Planet Trip Split')}</h1>
      ${syncBtn()}</header>
    <div class="stack">
      <div class="card cc tr-hero tr-hero-home">
        <div class="between"><div><div class="muted small">${tr('旅行共同账本', 'Shared trip ledgers')}</div><div class="big">${tr(`${S.trips.length} 个账本`, nEn(S.trips.length, 'trip'))}</div>
          <div class="muted small" style="margin-top:6px">${tr(`共 ${all} 笔账单`, `${nEn(all, 'expense')} in total`)}</div></div>${tripLogo(72, 'planet')}</div></div>
      <div class="home-acts"><button class="btn primary" data-act="new-trip">${tr('＋ 新建账本', '＋ New trip')}</button><button class="btn" data-act="join-num">${tr('输入编号加入', 'Join with code')}</button></div>
      ${myPending()}
      ${list || `<div class="card empty">${planetSvg('earth', { px: 64, mood: 0 })}<p class="muted">${tr('暂无旅行账本。新建账本后，可邀请同行成员共同记账。', 'No trips yet. Create one, then invite your travel companions to add expenses together.')}</p>
        <button class="btn primary" data-act="new-trip">${tr('新建账本', 'New trip')}</button></div>`}
      ${appLink()}
    </div></div>`;
}

function tripView(t) {
  const tot = total(t), n = t.members.length, p = planetByKey(t.planet) ?? PLANET_BRAND;
  const tabs = [['bills', tr('账单', 'Expenses')], ['settle', tr('结算', 'Settle up')], ['stats', tr('统计', 'Stats')]];
  const body = S.tab === 'settle' ? settleView(t) : S.tab === 'stats' ? statsView(t) : billsView(t);
  if (needRate(t).length) setTimeout(() => ensureRates(t), 0);
  const others = usedCurs(t).filter((c) => c !== t.cur);
  return `<div class="wrap tr">
    <header class="tr-top"><button class="round ico" data-act="home" aria-label="${tr('返回', 'Back')}">‹</button><div class="tr-title"><h1>${h(t.name)}</h1>${t.cloud?.num ? `<button class="tr-num" data-act="copy-num" title="${tr('点击复制编号', 'Click to copy the code')}">${tr('编号', 'Code')} ${h(t.cloud.num)}</button>` : ''}</div>
      ${syncBtn()}
      <button class="round ico" data-act="edit-trip" aria-label="${tr('设置', 'Settings')}">${svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')}</button></header>
    <div class="card cc tr-hero" style="--cc:${p.shade}">
      <div class="between" style="align-items:flex-start"><div>${(t.dest ?? []).length ? `<div class="tr-dest">${t.dest.map((c) => `<span>${destFlag(c)} ${h(destName(c))}</span>`).join('')}</div>` : ''}<div class="muted small">${tr('总花费', 'Total spent')}${others.length ? tr(` · 含 ${others.join('、')}，已折算`, ` · incl. ${others.join(', ')}, converted`) : ''}</div><div class="big">${money(tot, t.cur)}</div>${t.start ? `<div class="muted small tr-dates">${tripDates(t)}</div>` : ''}</div>${planetSvg(p, { px: 64, cls: 'planet' })}</div>
      <div class="tr-hero-sub"><div><div class="muted small">${tr('人均', 'Per person')}</div><b class="num">${money(n ? Math.round(tot / n) : 0, t.cur)}</b></div>
        <div class="avs">${t.members.slice(0, 4).map((m) => avatar(t, m.id)).join('')}${t.members.length > 4 ? `<span class="av more">+${t.members.length - 4}</span>` : ''}</div>
        <div class="right"><div class="muted small">${tr('账单', 'Expenses')}</div><b class="num">${tr(`${exps(t).length} 笔`, exps(t).length)}</b></div></div></div>
    ${pendingFor(t).length ? `<button class="card click req-banner" data-act="reqs"><span class="badge">${pendingFor(t).length}</span><span class="txt">${tr('人申请加入此账本，等待你审批', pendingFor(t).length === 1 ? 'request to join is waiting for your approval' : 'requests to join are waiting for your approval')}</span><span class="go">›</span></button>` : ''}
    <button class="invite" data-act="share"><span class="ic">${svg(INVITE_ICON)}</span>
      <span class="txt"><b>${tr('邀请同行的人', 'Invite travel companions')}</b><small>${tr(`已加入 ${joined(t).length}/${n} 人 · 发送链接，共同记账`, `${joined(t).length}/${n} joined · Send a link to split expenses together`)}</small></span>${joined(t).length ? `<span class="avs inv-avs">${joined(t).slice(0, 3).map((m) => avatar(t, m.id)).join('')}</span>` : ''}<span class="go">›</span></button>
    <button class="card click to-ledger" data-act="link">${planetSvg(PLANET_BRAND, { px: 30, spin: false })}<span class="txt"><b>${tr('同步到行星记账', 'Sync to Planet Ledger')}</b><small>${tr('付款、退还与分摊一并记入个人账本', 'Payments, paybacks and your share')}</small></span><span class="go">›</span></button>
    ${S.tab === 'settle' ? '' : dupBanner(t)}
    <div class="seg tseg">${tabs.map(([k, l]) => `<button class="${S.tab === k ? 'on' : ''}" data-act="tab" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="stack">${body}</div>
    ${S.sel ? selBar(t) : `<button class="fab" data-act="add" aria-label="${tr('记一笔', 'Add expense')}">＋</button>`}</div>`;
}

function billsView(t) {
  if (!t.items.length) return `<div class="card empty">${planetSvg(t.planet, { px: 60, mood: 0 })}<p class="muted">${tr('暂无账单。点击右下角 ＋ 记一笔。', 'No expenses yet. Tap ＋ at the bottom right to add one.')}</p></div>`;
  const days = new Map();
  for (const x of [...t.items].sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts)) (days.get(x.date) ?? days.set(x.date, []).get(x.date)).push(x);
  return [...days].map(([d, xs]) => `<div class="card"><div class="dayhead"><span>${dayLabel(d)}${placeOf(t, d) ? ` · <span class="dh-place">${h(placeOf(t, d))}</span>` : ''}</span><span class="num">${money(xs.filter((x) => x.kind !== 'pay').reduce((s, x) => s + inBase(t, x), 0), t.cur)}</span></div>
    ${xs.map((x) => billRow(t, x)).join('')}</div>`).join('');
}
function billRow(t, x) {
  const ck = S.sel ? `<span class="ck ${S.sel.has(x.id) ? 'on' : ''}"></span>` : '';
  if (x.kind === 'pay') return `<div class="row click tx ${S.sel?.has(x.id) ? 'picked' : ''}" data-act="detail" data-id="${x.id}">${ck}<div class="tile" style="background:${PAY.c}">${svg(PAY.i)}</div>
    <div class="main"><div class="title">${h(mname(t, x.payer))} → ${h(mname(t, x.to))}</div><div class="sub">${tr('还款', 'Repayment')}${x.got ? tr(` · 实付 ${money(x.got.cents, x.got.cur)}`, ` · paid ${money(x.got.cents, x.got.cur)}`) : ''}</div></div><div class="num muted">${money(x.cents, curOf(t, x))}</div></div>`;
  const c = catOf(x.cat), k = Object.values(shares(x)).filter((v) => v > 0).length, sub = subOf(x);
  const who = k === t.members.length ? tr('全员', 'everyone') : tr(`${k} 人`, nEn(k, 'person', 'people'));
  return `<div class="row click tx ${S.sel?.has(x.id) ? 'picked' : ''}" data-act="detail" data-id="${x.id}">${ck}<div class="tile" style="background:${colorOf(x)}">${svg(iconOf(x))}</div>
    <div class="main"><div class="title">${h(x.title || labelOf(x))}${x.title && sub ? ` <span class="badge gray">${h(sub.n)}</span>` : ''}</div><div class="sub">${avatar(t, x.payer, 'sm')}${h(mname(t, x.payer))}${tr(` 付 · ${who}${x.mode === 'amt' ? '按金额分' : '均分'}`, ` paid · ${who} · ${x.mode === 'amt' ? 'by amount' : 'equally'}`)}</div></div>
    <div class="amt"><span class="num">${money(x.cents, curOf(t, x))}</span>${foreign(t, x) ? `<span class="small muted">≈ ${inBase(t, x) ? money(inBase(t, x), t.cur) : tr('汇率获取中', 'Fetching rate…')}</span>` : x.mode !== 'amt' && k > 1 ? `<span class="small muted">${tr(`每人 ${money(Math.round(x.cents / k), t.cur)}`, `${money(Math.round(x.cents / k), t.cur)} each`)}</span>` : ''}</div></div>`;
}

function copiedForm(m) {
  const t = trip(), can = navigator.share || window.PlanetApp;
  if (!m.ok) return `${head(tr('请手动复制', 'Copy it yourself'))}
    <p class="muted small" style="margin:0">${tr('当前浏览器不支持自动复制。请长按下方文字，全选后复制，再发送给同行成员。', 'This browser cannot copy automatically. Long-press the text below, select all, copy it and send it to your companions.')}</p>
    <textarea class="invite-text" readonly rows="4">${h(inviteText(t, m))}</textarea>
    <div class="acts">${can ? `<button class="btn" data-act="sys-share">${tr('去分享', 'Share')}</button>` : ''}<button class="btn primary" data-act="close">${tr('完成', 'Done')}</button></div>`;
  return `<div class="copied"><span class="ok-ring">${svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}</span>
      <b>${tr('邀请已复制', 'Invite copied')}</b>
      <p class="muted small">${tr('邀请文字和链接已复制到剪贴板。打开微信、WhatsApp 等聊天，粘贴后发送给同行成员即可。', 'The invite text and link are on your clipboard. Paste them into WhatsApp, WeChat or any chat and send them to your companions.')}</p></div>
    <div class="acts copied-acts"><button class="btn" data-act="close">${tr('知道了', 'Got it')}</button>${can ? `<button class="btn primary" data-act="sys-share">${tr('去分享', 'Share')}</button>` : `<button class="btn primary" data-act="back-share">${tr('返回邀请', 'Back to invite')}</button>`}</div>`;
}
function selBar(t) {
  const xs = t.items.filter((x) => S.sel.has(x.id)), sum = xs.filter((x) => x.kind !== 'pay').reduce((s, x) => s + inBase(t, x), 0);
  const all = t.items.length > 0 && t.items.every((x) => S.sel.has(x.id));
  return `<div class="selbar card"><button class="x" data-act="sel-exit" aria-label="${tr('退出多选', 'Exit selection')}">✕</button>
    <div class="main"><b>${tr(`已选 ${xs.length} 笔`, `${xs.length} selected`)}</b><div class="small muted">${tr(`支出合计 ${money(sum, t.cur)}`, `Total ${money(sum, t.cur)}`)}</div></div>
    <button class="btn sm" data-act="sel-all">${all ? tr('全不选', 'Select none') : tr('全选', 'Select all')}</button><button class="btn sm danger" data-act="sel-del" ${xs.length ? '' : 'disabled'}>${tr('删除', 'Delete')}</button></div>`;
}
function detailForm(m) {
  const t = trip(), x = t.items.find((y) => y.id === m.id);
  if (!x) return `${head(tr('账单详情', 'Expense details'))}<p class="muted">${tr('该账单已被删除。', 'This expense has been deleted.')}</p>`;
  const kv = (k, v) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`;
  if (x.kind === 'pay') return `${head(tr('还款详情', 'Repayment details'))}
    <div class="dt-hero"><div class="tile" style="background:${PAY.c}">${svg(PAY.i)}</div><div class="big num">${money(x.cents, curOf(t, x))}</div></div>
    ${x.got ? kv(tr('实际支付', 'Actually paid'), `<b class="num">${money(x.got.cents, x.got.cur)}</b>`) : ''}${payAcc(x) ? kv(tr('账户', 'Account'), h(payAcc(x))) : ''}
    ${kv(tr('还款人', 'From'), `${avatar(t, x.payer, 'sm')} ${h(mname(t, x.payer))}`)}${kv(tr('收款人', 'To'), `${avatar(t, x.to, 'sm')} ${h(mname(t, x.to))}`)}${kv(tr('日期', 'Date'), dayLabel(x.date))}
    <div class="acts"><button class="btn danger" data-act="del-one" data-id="${x.id}">${tr('删除', 'Delete')}</button><button class="btn primary" data-act="edit" data-id="${x.id}">${tr('编辑', 'Edit')}</button></div>`;
  const c = catOf(x.cat), sub = subOf(x), sh = shares(x), mine = t.members.find(isMe);
  const rows = t.members.filter((p) => sh[p.id] > 0).map((p) => `<div class="share-row ${isMe(p) ? 'me' : ''}">${avatar(t, p.id, 'sm')}<span class="nm">${h(p.name)}${meTag(p)}</span><b class="num">${money(sh[p.id], curOf(t, x))}</b></div>`).join('');
  return `${head(tr('账单详情', 'Expense details'))}
    <div class="dt-hero"><div class="tile" style="background:${colorOf(x)}">${svg(iconOf(x))}</div><div><div class="dt-title">${h(x.title || labelOf(x))}</div><div class="big num">${money(x.cents, curOf(t, x))}</div></div></div>
    ${foreign(t, x) ? kv(tr('折合', 'Converted'), x.rate ? `${money(inBase(t, x), t.cur)}<span class="muted small">${tr('（', ' (')}1 ${curOf(t, x)} = ${x.rate} ${t.cur}${tr('）', ')')}</span>` : tr('汇率获取中', 'Fetching rate…')) : ''}
    ${kv(tr('分类', 'Category'), h(c.n + (sub ? ' · ' + sub.n : '')))}${kv(tr('日期', 'Date'), dayLabel(x.date))}${kv(tr('付款人', 'Paid by'), `${avatar(t, x.payer, 'sm')} ${h(mname(t, x.payer))}`)}
    ${kv(tr('分摊方式', 'Split'), x.mode === 'amt' ? tr('按金额', 'By amount') : tr(`均分 · ${Object.keys(sh).length} 人`, `Equally · ${nEn(Object.keys(sh).length, 'person', 'people')}`))}
    ${mine && sh[mine.id] ? kv(tr('本人分摊', 'Your share'), `<b class="num">${money(sh[mine.id], curOf(t, x))}</b>`) : ''}
    <div><span class="lbl">${tr('每人分摊', 'Shares')}</span><div class="share-list">${rows}</div></div>
    <div class="acts"><button class="btn danger" data-act="del-one" data-id="${x.id}">${tr('删除', 'Delete')}</button><button class="btn" data-act="copy-one" data-id="${x.id}">${tr('复制', 'Duplicate')}</button><button class="btn primary" data-act="edit" data-id="${x.id}">${tr('编辑', 'Edit')}</button></div>`;
}
function delForm(m) {
  const t = trip(), xs = t.items.filter((x) => m.ids.includes(x.id));
  return `${head(xs.length > 1 ? tr(`删除 ${xs.length} 笔账单`, `Delete ${xs.length} expenses`) : tr('删除账单', 'Delete expense'))}
    <div class="del-list">${xs.slice(0, 6).map((x) => billRow(t, x).replace('data-act="detail"', '').replace(/<span class="ck[^>]*><\/span>/, '')).join('')}${xs.length > 6 ? `<p class="muted small">${tr(`另有 ${xs.length - 6} 笔`, `and ${xs.length - 6} more`)}</p>` : ''}</div>
    <p class="muted small" style="margin:0">${tr('删除后所有成员的账本将同步删除。', 'They are deleted for all members as well.')}</p>
    <div class="acts"><button class="btn" data-act="close">${tr('取消', 'Cancel')}</button><button class="btn danger" data-act="del-go">${tr('删除', 'Delete')}</button></div>`;
}
function copyExp(t, x) {
  openExp(x);
  Object.assign(S.m, { id: undefined, date: today() });
  delete S.m.id;
  // 关联的行星记账账单只属于原来那一笔，别的成员关联的也不带过来
  S.m.own = Object.fromEntries(Object.entries(S.m.own ?? {}).map(([u, { tx, part, not, ...o }]) => [u, o]).filter(([, o]) => Object.keys(o).length));
}

function settleSection(t, cur) {
  const c = cur ?? t.cur, L = ledger(t, cur), max = Math.max(1, ...t.members.map((m) => Math.abs(L[m.id].bal))), P = plan(t, cur);
  const bals = t.members.map((m) => {
    const r = L[m.id], v = r.bal, cls = v > 0 ? 'in' : v < 0 ? 'out' : 'muted';
    return `<div class="bal"><div class="between"><div class="row" style="padding:0">${avatar(t, m.id)}<div><div class="title">${h(m.name)}${meTag(m)}</div>
      <div class="sub">${tr(`已付 ${money(r.paid, c)} · 应摊 ${money(r.owe, c)}`, `Paid ${money(r.paid, c)} · Share ${money(r.owe, c)}`)}${r.sent ? tr(` · 已还 ${money(r.sent, c)}`, ` · Repaid ${money(r.sent, c)}`) : ''}${r.recv ? tr(` · 已收 ${money(r.recv, c)}`, ` · Received ${money(r.recv, c)}`) : ''}</div></div></div>
      <div class="right"><div class="num ${cls}">${money(v, c, true)}</div><div class="small muted">${v > 0 ? tr('应收', 'Gets back') : v < 0 ? tr('应付', 'Owes') : tr('已平', 'Settled')}</div></div></div>
      <div class="bar"><i style="width:${Math.abs(v) / max * 100}%;background:var(--${v >= 0 ? 'income' : 'expense'})"></i></div></div>`;
  }).join('');
  const xs = P.length ? P.map((x, i) => `<div class="xfer"><div class="names">${avatar(t, x.from, 'sm')}<span>${h(mname(t, x.from))}</span><span class="arr">→</span>${avatar(t, x.to, 'sm')}<span>${h(mname(t, x.to))}</span></div>
      <b class="num">${money(x.cents, c)}</b><button class="btn sm" data-act="settle" data-v="${i}" ${cur ? `data-c="${cur}"` : ''}>${tr('已还', 'Mark paid')}</button></div>`).join('')
    : `<div class="empty" style="padding:12px">${planetSvg(t.planet, { px: 52 })}<p class="muted">${t.items.length ? tr('账已结清', 'All settled up') : tr('记账后，将在此显示成员之间的应收应付。', 'Once expenses are added, who owes whom appears here.')}</p></div>`;
  const tag = cur ? ` <span class="badge gray">${cur}</span>` : '';
  return { P, html: `<div class="card"><div class="hd"><span>${tr('建议转账', 'Suggested transfers')}${tag}</span>${P.length ? `<span class="small muted">${tr(`共 ${P.length} 笔`, nEn(P.length, 'transfer'))}</span>` : ''}</div>${xs}</div>
    <div class="card"><div class="hd"><span>${tr('每人收支', 'Balances')}${tag}</span></div>${bals}</div>` };
}
/** 本人给这笔还款选的账户名（行星记账里的）。 */
const payAcc = (x) => { const id = x.own?.[C.session?.user]?.acc; return (id && C.ledgerInfo?.accounts.find((a) => a.id === id)?.name) || ''; };
/** 还款记录：点开可以改币种、金额、账户，或者删除。 */
function payList(t) {
  const xs = t.items.filter((x) => x.kind === 'pay').sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
  if (!xs.length) return '';
  if (C.session && !C.ledgerInfo && xs.some((x) => x.own?.[C.session.user]?.acc)) ledgerInfo().then(() => { if (!S.m && S.tab === 'settle') render(); }).catch(() => {});
  return `<div class="card"><div class="hd"><span>${tr('还款记录', 'Repayments')}</span></div>${xs.map((x) => `<div class="row click pay-row" role="button" data-act="edit" data-id="${x.id}">
    <div class="main"><div class="names">${avatar(t, x.payer, 'sm')}<span>${h(mname(t, x.payer))}</span><span class="arr">→</span>${avatar(t, x.to, 'sm')}<span>${h(mname(t, x.to))}</span></div>
      <div class="sub">${[md(x.date), x.got ? tr(`实付 ${money(x.got.cents, x.got.cur)}`, `paid ${money(x.got.cents, x.got.cur)}`) : '', h(payAcc(x))].filter(Boolean).join(' · ')}</div></div>
    <b class="num">${money(x.cents, curOf(t, x))}</b><span class="st-go">›</span></div>`).join('')}</div>`;
}
function settleView(t) {
  const each = eachMode(t), parts = each ? usedCurs(t).map((c) => settleSection(t, c)) : [settleSection(t)];
  const n = parts.reduce((a, p) => a + p.P.length, 0), multi = usedCurs(t).length > 1;
  const head1 = multi ? `<div class="card mode-card"><div class="between"><span class="small muted">${each ? tr('分币种结算：各币种分别结清', 'By currency: each currency is settled separately') : tr(`按主币种 ${t.cur} 结算：外币按当日汇率折算`, `In ${t.cur}: other currencies converted at the day's rate`)}</span>
    <button class="btn sm" data-act="settle-mode">${each ? tr('改为按主币种', 'Use main currency') : tr('改为分币种', 'Settle by currency')}</button></div></div>` : '';
  const acts = n ? `<div class="home-acts"><button class="btn" data-act="settle-copy">${tr('复制结算单', 'Copy summary')}</button><button class="btn primary" data-act="settle-all">${tr(`一键结清（${n} 笔）`, `Settle all (${n})`)}</button></div>` : '';
  const dup = C.session && exps(t).length ? `<button class="card click dup-bar" data-act="dup"><span class="tile sm" style="background:var(--primary)">${svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>')}</span><span class="txt">${tr('关联账单', 'Link entries')}</span>${dupWatch(t) ? `<small>${tr(`${dupWatch(t)} 笔可关联`, `${dupWatch(t)} to link`)}</small>` : ''}<span class="go">›</span></button>` : '';
  return head1 + parts.map((p) => p.html).join('') + acts + payList(t) + dup;
}

/** 统计页展开后的一笔：日期、付款人、金额，点开看详情。 */
function statRow(t, x) {
  return `<div class="row click st-tx" role="button" data-act="detail" data-id="${x.id}"><div class="tile sm" style="background:${colorOf(x)}">${svg(iconOf(x))}</div>
    <div class="main"><div class="title">${h(x.title || labelOf(x))}</div><div class="sub">${md(x.date)} · ${h(mname(t, x.payer))}${tr(' 付', ' paid')}</div></div>
    <div class="amt"><span class="num">${money(x.cents, curOf(t, x))}</span>${foreign(t, x) ? `<span class="small muted">≈ ${inBase(t, x) ? money(inBase(t, x), t.cur) : tr('汇率获取中', 'Fetching rate…')}</span>` : ''}</div></div>`;
}
function statsView(t) {
  const tot = total(t);
  if (!tot) return `<div class="card empty">${planetSvg(t.planet, { px: 60, mood: 0 })}<p class="muted">${tr('暂无支出', 'No expenses yet')}</p></div>`;
  const byCat = CATS.map((c) => [c, exps(t).filter((x) => catOf(x.cat) === c).reduce((s, x) => s + inBase(t, x), 0)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
  // 点开的是哪个分类、哪个子分类（s 是 null 看全部，'' 是未细分）
  const open = S.stat?.t === t.id ? S.stat : null;
  const of = (c) => exps(t).filter((x) => catOf(x.cat) === c).sort((x, y) => y.date.localeCompare(x.date) || y.ts - x.ts);
  const subs = (c) => { const m = new Map(); for (const x of of(c)) { const sb = subOf(x), key = sb?.k ?? ''; m.set(key, [sb, (m.get(key)?.[1] ?? 0) + inBase(t, x)]); } return [...m.values()].sort((x, y) => y[1] - x[1]); };
  const chips = (c) => { const l = subs(c); return l.some(([sb]) => sb) ? `<div class="subs">${l.map(([sb, v]) => { const on = open?.c === c.k && open.s === (sb?.k ?? ''); return `<button class="st-sub ${on ? 'on' : ''}" data-act="stat-sub" data-c="${c.k}" data-v="${sb?.k ?? ''}" aria-pressed="${on}">${h(sb?.n ?? tr('未细分', 'General'))} <b class="num">${money(v, t.cur)}</b></button>`; }).join('')}</div>` : ''; };
  const list = (c) => (open?.c === c.k ? `<div class="st-list">${of(c).filter((x) => open.s == null || (subOf(x)?.k ?? '') === open.s).map((x) => statRow(t, x)).join('')}</div>` : '');
  const L = ledger(t), byMem = t.members.map((m) => [m, L[m.id].owe]).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...byMem.map(([, v]) => v));
  const days = statDays(t);
  return `<div class="card"><div class="hd"><span>${tr('按分类', 'By category')}</span><span class="small muted">${tr(`${days} 天 · 日均 ${money(Math.round(tot / days), t.cur)}`, `${nEn(days, 'day')} · ${money(Math.round(tot / days), t.cur)}/day`)}</span></div>
    ${byCat.map(([c, v]) => `<div class="row click st-cat" role="button" data-act="stat-cat" data-v="${c.k}" aria-expanded="${open?.c === c.k}"><div class="tile sm" style="background:${c.c}">${svg(c.i)}</div><div class="main"><div class="between"><span>${c.n}<small class="muted"> · ${tr(`${of(c).length} 笔`, of(c).length)}</small></span>
      <span><span class="small muted">${Math.round(v / tot * 100)}%</span> <span class="num">${money(v, t.cur)}</span><span class="st-go ${open?.c === c.k ? 'open' : ''}">›</span></span></div>
      <div class="bar"><i style="width:${v / tot * 100}%;background:${c.c}"></i></div></div></div>${chips(c)}${list(c)}`).join('')}</div>
    <div class="card"><div class="hd">${tr('成员支出', 'By member')}</div>
    ${byMem.map(([m, v]) => `<div class="row">${avatar(t, m.id)}<div class="main"><div class="between"><span>${h(m.name)}</span><span class="num">${money(v, t.cur)}</span></div>
      <div class="bar"><i style="width:${v / mx * 100}%;background:${AV[t.members.indexOf(m) % AV.length]}"></i></div></div></div>`).join('')}</div>`;
}

const appLink = () => `<a class="card click app-link" href="../">${planetSvg(PLANET_BRAND, { px: 40, spin: false })}<div class="main"><div class="title">${tr('行星记账', 'Planet Ledger')}</div><div class="sub">${tr('个人日常记账 · 同一账号', 'Personal finances · same account')}</div></div><span class="go">›</span></a>`;
const pendingFor = (t) => (t.cloud?.owner === C.session?.user ? C.reqs.filter((r) => r.trip_id === t.id && r.status === 'pending' && r.user_id !== C.session.user) : []);
function myPending() {
  const mine = C.reqs.filter((r) => r.user_id === C.session?.user && r.status === 'pending');
  if (!mine.length) return '';
  return `<div class="card"><div class="hd">${tr('等待审批', 'Awaiting approval')}</div>${mine.map((r) => `<div class="row">${planetSvg(r.planet || 'earth', { px: 30, spin: false })}<div class="main"><div class="title">${h(r.trip_name)}</div>
    <div class="sub">${tr('已申请加入，等待创建人同意', 'Request sent, waiting for the owner to approve')}</div></div><button class="btn sm" data-act="req-cancel" data-v="${h(r.trip_id)}">${tr('撤回', 'Withdraw')}</button></div>`).join('')}</div>`;
}
function joinNumForm(m) {
  return `${head(tr('输入编号加入', 'Join with code'))}
    <p class="muted small" style="margin:0">${tr('请向账本创建人索取 4 位账本编号。提交申请后，须经创建人同意方可加入。', 'Ask the trip owner for the 4-digit trip code. The owner must approve your request before you can join.')}</p>
    <label class="f">${tr('账本编号', 'Trip code')}<input data-f="num" inputmode="numeric" maxlength="4" placeholder="${tr('4 位数字', '4 digits')}" value="${h(m.num ?? '')}"></label>
    <label class="f">${tr('账本内显示名称', 'Your name in this trip')}<input data-f="name" maxlength="12" placeholder="${tr('例如：小王', 'e.g. Alex')}" value="${h(m.name ?? '')}"></label>
    <div><span class="lbl">${tr('选择主题星球', 'Choose your planet')}</span><div class="planet-pick">${PLANETS_NINE.map((q) => `<button class="${m.planet === q.key ? 'on' : ''}" data-act="g-planet" data-v="${q.key}" aria-label="${h(planetName(q))}">${planetSvg(q, { px: 34, spin: false })}</button>`).join('')}</div></div>
    <div class="err" id="err"></div>
    <div class="acts"><button class="btn" data-act="close">${tr('取消', 'Cancel')}</button><button class="btn primary" data-act="join-req">${tr('申请加入', 'Request to join')}</button></div>`;
}
function reqsForm() {
  const t = trip(), list = pendingFor(t);
  return `${head(tr('加入申请', 'Join requests'))}
    ${list.length ? list.map((r) => `<div class="row">${planetSvg(r.planet || 'earth', { px: 34, spin: false })}<div class="main"><div class="title">${h(r.name)}</div>
      <div class="sub">${h(r.who || tr('未设置昵称', 'No nickname'))} · ${new Date(r.created_at).toLocaleString(tr('zh-CN', 'en-US'), { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div></div>
      <button class="btn sm" data-act="req-no" data-v="${h(r.user_id)}">${tr('拒绝', 'Decline')}</button><button class="btn sm primary" data-act="req-ok" data-v="${h(r.user_id)}">${tr('同意', 'Approve')}</button></div>`).join('')
    : `<p class="muted">${tr('暂无待审批的申请。', 'No pending requests.')}</p>`}
    <p class="muted small" style="margin:0">${tr('同意后，对方以所填名称加入本账本，可查看与记录全部账单。', 'Once approved, they join under the name they entered and can view and add all expenses.')}</p>`;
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
const syncBtn = () => `<button class="round ico sync" data-s="${C.state}" data-act="account" title="${h(syncLabel())}" aria-label="${tr('账号与同步', 'Account & sync')}">${svg(CLOUD_ICON)}<i></i></button>`;

function modalView() {
  const m = S.m;
  if (!m) return '';
  const forms = { exp: expForm, pay: payForm, trip: tripForm, share: shareForm, account: accountForm, link: linkForm, joinnum: joinNumForm, push: pushForm, dup: dupForm, reqs: reqsForm, detail: detailForm, del: delForm, copied: copiedForm };
  const inner = forms[m.type](m);
  return `<div class="modal" data-act="bg"><div class="card sheet">${inner}</div></div>`;
}
const head = (title) => `<div class="between"><b style="font-size:17px">${title}</b><button class="x" data-act="close" aria-label="${tr('关闭', 'Close')}">✕</button></div>`;

function expForm(m) {
  const t = trip();
  const split = m.mode === 'eq'
    ? `<div class="chips">${t.members.map((p) => `<button class="chip ${m.parts.includes(p.id) ? 'on' : ''}" data-act="part" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}
        <button class="chip plain" data-act="part-all">${m.parts.length === t.members.length ? tr('清空', 'Clear') : tr('全选', 'Select all')}</button></div>`
    : `<div class="split-rows">${t.members.map((p) => `<div class="sr">${avatar(t, p.id)}<span class="nm">${h(p.name)}</span><input data-f="amt" data-i="${p.id}" inputmode="decimal" placeholder="0.00" value="${h(m.amt[p.id] ?? '')}"></div>`).join('')}</div>`;
  return `${head(m.id ? tr('编辑账单', 'Edit expense') : tr('记一笔', 'Add expense'))}
    <div class="amt-in"><button class="cur-btn" data-act="cur-open" aria-label="${tr('选择币种', 'Choose currency')}">${h(sym(m.cur))}<small>${m.cur}▾</small></button><input data-f="amount" inputmode="decimal" placeholder="0.00" value="${h(m.amount)}" ${m.id ? '' : 'autofocus'}></div>
    ${m.curOpen ? `<div class="chips cur-chips">${[...usedCurs(t), ...CURS.filter((c) => !usedCurs(t).includes(c))].map((c) => `<button class="chip plain ${m.cur === c ? 'on' : ''}" data-act="cur" data-v="${c}">${c} ${h(sym(c) !== c ? sym(c) : '')}</button>`).join('')}</div>` : ''}
    ${m.cur !== t.cur ? `<div class="rate-row"><span>1 ${m.cur} =</span><input data-f="rate" inputmode="decimal" placeholder="${tr('汇率', 'Rate')}" value="${h(m.rate ?? '')}"><span>${t.cur}</span><span class="muted small" id="rate-hint">${rateHint(m)}</span></div>` : ''}
    <input data-f="title" placeholder="${tr('备注（可空）', 'Note (optional)')}" value="${h(m.title)}" maxlength="40">
    <div><span class="lbl">${tr('分类', 'Category')}<span class="muted small">${tr('（点击分类展开细分）', ' (tap a category for more)')}</span></span>${catGrid(m)}</div>
    <div><span class="lbl">${tr('付款人', 'Paid by')}</span><div class="chips">${t.members.map((p) => `<button class="chip ${m.payer === p.id ? 'on' : ''}" data-act="payer" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}</div></div>
    <div><div class="between" style="margin-bottom:6px"><span class="lbl" style="margin:0">${tr('分摊方式', 'Split')}</span>
      <div class="seg mini"><button class="${m.mode === 'eq' ? 'on' : ''}" data-act="mode" data-v="eq">${tr('均分', 'Equally')}</button><button class="${m.mode === 'amt' ? 'on' : ''}" data-act="mode" data-v="amt">${tr('按金额', 'By amount')}</button></div></div>
      ${split}<div class="small" id="hint" style="margin-top:6px">${hint(m)}</div></div>
    <label class="f">${tr('日期', 'Date')}<input type="date" data-f="date" value="${h(m.date)}"></label>
    ${ownBox(t, m)}
    <div class="err" id="err"></div>
    <div class="acts">${m.id ? `<button class="btn danger" data-act="del">${tr('删除', 'Delete')}</button>` : ''}<button class="btn" data-act="close">${tr('取消', 'Cancel')}</button><button class="btn primary" data-act="save-exp">${tr('保存', 'Save')}</button></div>`;
}
function catGrid(m) {
  const cells = CATS.map((c) => {
    const on = m.cat === c.k, sb = on && m.sub ? c.s.find((x) => x.k === m.sub) : null;
    return `<button class="ed-cat ${on ? 'on' : ''}${sb ? ' sub' : ''}" data-act="cat" data-v="${c.k}"><span class="tile" style="background:${subColor(c, sb)}">${svg(sb?.i ?? c.i)}</span><span>${h(sb?.n ?? c.n)}</span></button>`;
  }).join('');
  return `<div class="ed-box"><div class="ed-cats" style="--cols:${CATS.length}">${cells}${catArc(m)}</div></div>`;
}
/**
 * 细分在大分类图标旁边排成竖着的半圆：左半边的图标往右开「)」、右半边的往左开「(」（竖屏上下的地方多）。
 * 放得下就排一段弧：半径按个数定（相邻约 66，至少 84），交通的 8 个也是一段。
 * 上下的地方不够一段弧时，才改成里外两段同心弧——先排小弧（半径 84），再排大弧（大 66，放不下再往外挪），
 * 两段怎么分取两边间距最接近的分法。每段都从上到下、两端各一个、中间等分。
 * room：图标上下能伸多远（取较小的一边）；弧伸出去了就两端对称收窄，收窄后放不下就把那段弧再往外挪。
 * 返回相对图标中心的 [x, y]（y 朝下），先里弧、后外弧。
 */
function arcSpots(n, right, room = 260) {
  const PI = Math.PI, GAP = 66, R1 = 84;
  const spanOf = (R) => (R <= room ? PI : 2 * Math.asin(Math.max(0, Math.min(1, room / R))));
  const cap = (R) => Math.floor(spanOf(R) * R / GAP + 1e-6) + 1;
  const fit = (m, from) => { let R = from; while (cap(R) < m && R < 320) R += 2; return R; };
  // 一段弧放得下就一段（半径按个数定，相邻约 66）；上下的地方不够了才改成里外两段
  const single = Math.max(R1, n > 1 ? GAP * (n - 1) / PI : R1);
  let rings;
  if (n <= 2 || single <= room) rings = [[n, single]];
  else {
    let best = null;
    for (let k = 2; k <= Math.min(5, n - 2); k++) {
      const ri = fit(k, R1), ro = fit(n - k, ri + GAP);
      const gi = spanOf(ri) * ri / (k - 1), go = spanOf(ro) * ro / (n - k - 1), diff = Math.abs(gi - go);
      if (gi < GAP - 1 || go < GAP - 1) continue;
      if (!best || ro < best.ro - 8 || (Math.abs(ro - best.ro) <= 8 && diff < best.diff)) best = { k, ri, ro, diff };
    }
    best ??= { k: Math.min(5, n - 2), ri: R1, ro: fit(n - Math.min(5, n - 2), R1 + GAP) };
    rings = [[best.k, best.ri], [n - best.k, best.ro]];
  }
  const out = [];
  for (const [m, R] of rings) {
    const span = spanOf(R);
    for (let i = 0; i < m; i++) {
      const a = m > 1 ? -span / 2 + (i / (m - 1)) * span : 0;   // 从上（-90°）到下（+90°）
      out.push([Math.round((right ? 1 : -1) * R * Math.cos(a)), Math.round(R * Math.sin(a))]);
    }
  }
  return out;
}
/** 图标上下各有多少地方（减去细分按钮的上半 21、下半连字 38），取较小的一边。量不到时按 260 算。 */
function arcRoom(tile, card) {
  if (!tile || !tile.height || !card || !card.height) return 260;
  const cy = tile.top + tile.height / 2, top = Math.max(card.top, 0), bottom = Math.min(card.bottom, innerHeight);
  return Math.max(120, Math.min(cy - top - 21, bottom - cy - 38));
}
/**
 * 画完以后按实际位置再排一遍（地方不够时弧要收窄）。小程序里刚画的节点要等页面量完（window.__measure，异步）。
 */
function arcPlace() {
  const arc = app.querySelector('.ed-arc'), m = S.m;
  if (!arc || !m?.arc) return;
  const c = catOf(m.arc), tile = app.querySelector(`.ed-cat[data-v="${c.k}"] .tile`), card = app.querySelector('.modal .card');
  if (!tile || !card) return;
  const place = () => {
    if (!arc.isConnected) return;
    const room = arcRoom(tile.getBoundingClientRect(), card.getBoundingClientRect());
    const bs = arc.querySelectorAll('.ed-arc-b'), spots = arcSpots(bs.length, CATS.indexOf(c) < CATS.length / 2, room);
    bs.forEach((b, k) => {
      const x = spots[k][0] + 'px', y = spots[k][1] + 'px';
      if (b.style.getPropertyValue('--x') !== x) b.style.setProperty('--x', x);
      if (b.style.getPropertyValue('--y') !== y) b.style.setProperty('--y', y);
    });
  };
  if (typeof window.__measure === 'function') setTimeout(() => { if (arc.isConnected) window.__measure([tile, card]).then(place); }, 0); else place();
}
function catArc(m) {
  if (!m.arc) return '';
  const c = catOf(m.arc), col = CATS.indexOf(c), cols = CATS.length;
  // 先按上次画的位置估地方（画完 arcPlace 再按实际位置量一次）
  const room = arcRoom(app.querySelector(`.ed-cat[data-v="${c.k}"] .tile`)?.getBoundingClientRect(), app.querySelector('.modal .card')?.getBoundingClientRect());
  const spots = arcSpots(c.s.length, col < cols / 2, room);
  const bubbles = c.s.slice(0, spots.length).map((x, k) => {
    const [px, py] = spots[k];
    return `<button class="ed-arc-b${m.sub === x.k ? ' on' : ''}" data-act="sub" data-v="${x.k}" style="--x:${px}px;--y:${py}px;--d:${k * 28}ms"><span class="tile" style="background:${subColor(c, x)}">${svg(x.i ?? c.i)}</span><span>${h(x.n)}</span></button>`;
  }).join('');
  return `<div class="ed-arc" style="--cx:${((col + 0.5) / cols * 100).toFixed(2)}%;--row:0">
    <button class="ed-arc-bg" data-act="arc-x" aria-label="${tr('收起', 'Collapse')}"></button>
    <span class="ed-arc-c"><span class="tile" style="background:${c.c}">${svg(c.i)}</span></span>${bubbles}</div>`;
}
function ownBox(t, m) {
  if (!C.session) return '';
  const me = t.members.find(isMe), o = m.own?.[C.session.user] ?? {}, d = C.ledgerInfo;
  const acc = d?.accounts.find((a) => a.id === o.acc);
  const linked = me && o.tx && (m.payer === me.id) === !o.part;
  const accChip = linked ? `<button class="chip lead on" data-act="own-tx" aria-label="${tr('取消关联', 'Unlink')}">${tileOf('wallet')}<span>${tr('已关联行星记账账单', 'Linked to Planet Ledger')}</span> ✕</button>` : me && m.payer === me.id ? `<button class="chip lead ${acc ? 'on' : ''}" data-act="own-acc">${acc ? accTile(acc) : tileOf('wallet')}<span>${acc ? h(acc.name) : tr('支付账户', 'Payment account')}</span></button>` : '';
  return `<div><span class="lbl">${tr('本人记账信息', 'Your ledger details')}<span class="muted small">${tr('（同步到行星记账时使用，可不填）', ' (used when syncing to Planet Ledger, optional)')}</span></span>
    <div class="chips">${accChip}<button class="chip lead ${o.proj ? 'on' : ''}" data-act="own-proj">${tileOf('target')}<span>${o.proj ? tr('项目 · ', 'Project · ') + h(o.proj) : tr('项目', 'Project')}</span></button></div></div>`;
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
  if (!(r > 0)) return m.rateLoading ? tr('正在获取汇率…', 'Fetching rate…') : tr('请填写汇率', 'Enter a rate');
  return `${m.rateManual ? tr('手动汇率', 'Manual rate') : tr(`${md(m.date || today())}汇率`, `Rate on ${md(m.date || today())}`)} · ${tr('折合', '≈')} ${money(Math.round(c * r), t.cur)}`;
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
  if (m.mode === 'eq') return m.parts.length ? `<span class="muted">${tr(`${m.parts.length} 人均分，每人 ${money(c ? Math.round(c / m.parts.length) : 0, cur)}`, `Split among ${nEn(m.parts.length, 'person', 'people')}, ${money(c ? Math.round(c / m.parts.length) : 0, cur)} each`)}</span>` : `<span class="amber">${tr('请至少选择一人', 'Select at least one person')}</span>`;
  const sum = Object.values(m.amt).reduce((s, v) => s + toCents(v), 0), left = c - sum;
  if (!c) return `<span class="muted">${tr(`已分配 ${money(sum, cur)}；总金额留空时按合计保存`, `${money(sum, cur)} assigned; leave the amount empty to use the sum`)}</span>`;
  return left === 0 ? `<span class="in">${tr('✓ 合计与金额一致', '✓ Matches the amount')}</span>` : left > 0 ? `<span class="amber">${tr(`尚有 ${money(left, cur)} 未分配`, `${money(left, cur)} left to assign`)}</span>` : `<span class="out">${tr(`超出 ${money(-left, cur)}`, `${money(-left, cur)} over`)}</span>`;
}

function payForm(m) {
  const t = trip(), me = t.members.find(isMe)?.id, inn = m.to === me, d = C.ledgerInfo, acc = d?.accounts.find((a) => a.id === m.own?.[C.session?.user]?.acc);
  const pick = (f, v) => `<div class="chips">${t.members.map((p) => `<button class="chip ${v === p.id ? 'on' : ''}" data-act="${f}" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}</div>`;
  const curs = [...new Set([m.sc, ...(d?.accounts ?? []).map((a) => a.currency || d.home), ...usedCurs(t), ...CURS])];
  return `${head(m.id ? tr('编辑还款', 'Edit repayment') : tr('记录还款', 'Record repayment'))}
    ${m.id ? '' : `<div class="xfer"><div class="names">${avatar(t, m.payer, 'sm')}<span>${h(mname(t, m.payer))}</span><span class="arr">→</span>${avatar(t, m.to, 'sm')}<span>${h(mname(t, m.to))}</span></div></div>`}
    <div><span class="lbl">${tr('实际支付', 'Actually paid')}</span><div class="amt-in"><button class="cur-btn" data-act="cur-open" aria-label="${tr('选择币种', 'Choose currency')}">${h(sym(m.cur))}<small>${m.cur}▾</small></button><input data-f="amount" inputmode="decimal" placeholder="0.00" value="${h(m.amount)}"></div></div>
    ${m.curOpen ? `<div class="chips cur-chips">${curs.map((c) => `<button class="chip plain ${m.cur === c ? 'on' : ''}" data-act="cur" data-v="${c}">${c} ${h(sym(c) !== c ? sym(c) : '')}</button>`).join('')}</div>` : ''}
    ${m.cur !== m.sc ? `<div class="rate-row"><span>${tr('抵销', 'Settles')}</span><input data-f="clear" inputmode="decimal" value="${h(m.clear)}"><span>${m.sc}</span><span class="muted small" id="rate-hint">${payHint(m)}</span></div>` : ''}
    ${m.id ? `<div><span class="lbl">${tr('还款人', 'From')}</span>${pick('payer', m.payer)}</div>
    <div><span class="lbl">${tr('收款人', 'To')}</span>${pick('to', m.to)}</div>` : ''}
    ${C.session && me && (inn || m.payer === me) ? `<div><span class="lbl">${inn ? tr('收款账户', 'Received in') : tr('付款账户', 'Paid from')}</span><div class="chips"><button class="chip lead ${acc ? 'on' : ''}" data-act="pay-acc">${acc ? accTile(acc) : tileOf('wallet')}<span>${acc ? h(acc.name) : tr('选择账户', 'Choose account')}</span></button></div></div>` : ''}
    <label class="f">${tr('日期', 'Date')}<input type="date" data-f="date" value="${h(m.date)}"></label>
    <div class="err" id="err"></div>
    <div class="acts">${m.id ? `<button class="btn danger" data-act="del">${tr('删除', 'Delete')}</button>` : ''}<button class="btn" data-act="close">${tr('取消', 'Cancel')}</button><button class="btn primary" data-act="save-pay">${tr('保存', 'Save')}</button></div>`;
}

function destTiles(m) {
  const q = (m.destQ ?? '').trim().toLowerCase(), sel = m.dest ?? [];
  const list = [...sel, ...DESTS.map(([c]) => c).filter((c) => !sel.includes(c))].filter((c) => destMatch(c, q));
  return list.map((c) => `<button class="dest-tile ${sel.includes(c) ? 'on' : ''}" data-act="dest" data-v="${c}">${destFlag(c)}<span>${h(destName(c))}</span></button>`).join('') || `<p class="muted small" style="grid-column:1/-1;margin:6px 0">${tr('没有匹配的国家或地区', 'No matching country or region')}</p>`;
}
function tripForm(m) {
  const t = m.id && trip();
  return `${head(m.id ? tr('账本设置', 'Trip settings') : tr('新建账本', 'New trip'))}
    ${t?.cloud?.num ? `<div class="num-line"><span class="muted small">${tr('账本编号', 'Trip code')}</span><b class="num">${h(t.cloud.num)}</b></div>` : ''}
    <label class="f">${tr('旅行名称', 'Trip name')}<input data-f="name" placeholder="${tr('例如：2026 冰岛环岛', 'e.g. Iceland Ring Road 2026')}" value="${h(m.name)}" maxlength="30"></label>
    <div><div class="between" style="margin-bottom:6px"><span class="lbl" style="margin:0">${tr('旅行日期', 'Trip dates')}<span class="muted small">${tr('（选填）', ' (optional)')}</span></span><button class="btn sm" data-act="dates-clear" style="${m.start || m.end ? '' : 'visibility:hidden'}">${tr('清除', 'Clear')}</button></div>
      <div class="two trip-dates"><label class="f">${tr('开始', 'Start')}<input type="date" data-f="start" value="${h(m.start ?? '')}" placeholder="${tr('未设定', 'Not set')}"></label><label class="f">${tr('结束', 'End')}<input type="date" data-f="end" value="${h(m.end ?? '')}" placeholder="${tr('未设定', 'Not set')}"></label></div></div>
    <div class="pl-box">${placeRows(m)}</div>
    <div><div class="between" style="margin-bottom:6px"><span class="lbl" style="margin:0">${tr('目的地', 'Destinations')}<span class="muted small">${tr('（可多选）', ' (pick any)')}</span></span>${(m.dest ?? []).length ? `<span class="dest-picked">${m.dest.map(destFlag).join('')}</span>` : ''}</div>
      <input class="dest-q" data-f="destQ" placeholder="${tr('搜索国家或地区', 'Search countries or regions')}" value="${h(m.destQ ?? '')}" autocomplete="off">
      <div class="dest-grid">${destTiles(m)}</div></div>
    <div><span class="lbl">${tr('星球', 'Planet')}</span><div class="planet-pick">${PLANETS.map((p) => `<button class="${m.planet === p.key ? 'on' : ''}" data-act="planet" data-v="${p.key}" aria-label="${h(planetName(p))}">${planetSvg(p, { px: 34, spin: false })}</button>`).join('')}</div></div>
    <label class="f">${tr('主币种（统计与结算以此为准，记账时可另选币种）', 'Main currency (used for stats and settling; each expense can use another)')}<select data-f="cur" data-touch="1">${CURS.map((c) => `<option ${m.cur === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <div><span class="lbl">${tr('多币种结算方式', 'Settling multiple currencies')}</span><div class="seg"><button class="${m.settle !== 'each' ? 'on' : ''}" data-act="tsettle" data-v="base">${tr('按主币种折算', 'Convert to main')}</button><button class="${m.settle === 'each' ? 'on' : ''}" data-act="tsettle" data-v="each">${tr('分币种结算', 'By currency')}</button></div></div>
    <div><span class="lbl">${tr('成员', 'Members')}</span><div class="stack" style="gap:8px">
      ${m.members.map((p, i) => `<div class="mrow">${planetAv(memberPlanet(p, i), p.name)}<input data-f="mname" data-i="${i}" value="${h(p.name)}" maxlength="12">
        ${p.uid ? `<span class="badge ${isMe(p) ? 'gray' : 'ok'} mtag">${isMe(p) ? tr('我', 'You') : tr('已加入', 'Joined')}</span>` : ''}
        ${canDrop(t, p) ? `<button class="x" data-act="mdel" data-v="${i}" aria-label="${tr('移除', 'Remove')}">✕</button>` : '<span class="x" style="visibility:hidden"></span>'}</div>`).join('')}
      ${t?.cloud && isOwner(t) ? `<p class="muted small" style="margin:0">${tr('你是创建人：可以修改任何人的名字，也可以移除已加入的人（移除后对方就看不到这个账本了）。', 'You own this trip: you can rename anyone and remove people who joined (they lose access to the trip).')}</p>` : ''}
      <div class="mrow"><input data-f="newm" placeholder="${tr('成员名称，回车添加', 'Member name, Enter to add')}" value="${h(m.newm)}" maxlength="12"><button class="btn" data-act="madd">${tr('添加', 'Add')}</button></div></div></div>
    <div class="err" id="err"></div>
    <div class="acts">${m.id ? `<button class="btn danger" data-act="del-trip">${tr('删除账本', 'Delete trip')}</button>` : ''}<button class="btn" data-act="close">${tr('取消', 'Cancel')}</button><button class="btn primary" data-act="save-trip">${m.id ? tr('保存', 'Save') : tr('创建', 'Create')}</button></div>`;
}

const inviteUrl = (m) => `${m.base}&f=${encodeURIComponent(m.nick.trim())}`;
function inviteText(t, m) {
  return tr(`${m.nick.trim() || '朋友'} 邀请你加入「${t.name}」旅行共同账本，以便分账。点击链接即可加入：\n${inviteUrl(m)}`,
    `${m.nick.trim() || 'A friend'} invited you to "${t.name}", a shared trip ledger for splitting expenses. Join with this link:\n${inviteUrl(m)}`);
}
const joined = (t) => t.members.filter((m) => m.uid);
/** 邀请窗口里的成员名单：谁已经加入（用账号登录过这个账本），谁还没有。 */
function joinedView(t) {
  const list = [...joined(t), ...t.members.filter((m) => !m.uid)], k = joined(t).length;
  return `<div class="jl"><div class="jl-head"><b>${tr('谁已加入', 'Who has joined')}</b><span class="muted small">${tr(`${k}/${t.members.length} 人`, `${k} of ${t.members.length}`)}</span></div>
    ${list.map((m) => `<div class="jl-row ${m.uid ? 'on' : ''}">${avatar(t, m.id)}<span class="jl-name">${h(m.name)}${meTag(m)}</span><span class="jl-st">${m.uid ? tr('已加入', 'Joined') : tr('未加入', 'Not yet')}</span></div>`).join('')}
    ${k < t.members.length ? `<p class="muted small jl-tip">${tr('对方加入时填写同样的名字，就会对上名单里的这一位。', 'When they join with the same name, they take that place in the list.')}</p>` : ''}</div>`;
}
function shareForm(m) {
  const t = trip();
  return `${head(tr('邀请同行的人', 'Invite travel companions'))}
    ${joinedView(t)}
    <p class="muted small" style="margin:0">${tr('将以下邀请发送给同行成员。对方点击链接并注册或登录后即可加入，账单自动同步。', 'Send this invite to your companions. Once they open the link and sign up or sign in, they join and expenses sync automatically.')}</p>
    ${t.cloud?.num ? `<div class="num-line"><span class="muted small">${tr('账本编号', 'Trip code')}</span><b class="num">${h(t.cloud.num)}</b><button class="btn sm" data-act="copy-num">${tr('复制编号', 'Copy code')}</button></div>
    <p class="muted small" style="margin:-6px 0 0">${tr('也可将编号告知对方，在「输入编号加入」中提交申请，经你同意后加入。', 'Or share the code: they request to join under "Join with code" and join once you approve.')}</p>` : ''}
    <label class="f">${tr('邀请人名称', 'Your name')}<input data-f="nick" maxlength="20" placeholder="${tr('对方看到的名称', 'The name they will see')}" value="${h(m.nick)}"></label>
    <textarea class="invite-text" readonly rows="4">${h(m.base ? inviteText(t, m) : tr('正在生成邀请链接…', 'Creating invite link…'))}</textarea>
    <div class="acts">${navigator.share || window.PlanetApp ? `<button class="btn" data-act="sys-share" ${m.base ? '' : 'disabled'}>${tr('发送', 'Send')}</button>` : ''}<button class="btn primary" data-act="copy" ${m.base ? '' : 'disabled'}>${tr('复制邀请', 'Copy invite')}</button></div>`;
}
function accountForm() {
  const n = S.trips.filter((t) => t.cloud).length;
  return `${head(tr('账号与同步', 'Account & sync'))}
    <div class="row">${planetSvg(PLANET_BRAND, { px: 44 })}<div class="main"><div class="title">${h(myName())}</div>
      <div class="sub">${(C.session.email ?? '').startsWith('+') ? tr('手机号登录', 'Phone sign-in') : tr('邮箱登录', 'Email sign-in')} · ${tr(`与行星记账共用 · 云端 ${n} 个账本`, `Shared with Planet Ledger · ${nEn(n, 'trip')} in the cloud`)}</div></div></div>
    <div class="mrow"><input data-f="nick" maxlength="20" placeholder="${tr('昵称（与行星记账同步）', 'Nickname (shared with Planet Ledger)')}" value="${h(S.m.nick ?? shortName())}"><button class="btn" data-act="save-nick">${tr('保存昵称', 'Save nickname')}</button></div>
    <div class="sync-line" data-s="${C.state}"><i></i>${h(syncLabel())}${C.last ? `<span class="muted"> · ${new Date(C.last).toLocaleTimeString(tr('zh-CN', 'en-US'), { hour: '2-digit', minute: '2-digit' })}</span>` : ''}</div>
    <div class="between lang-line"><span>${tr('语言', 'Language')}</span>${langSwitch()}</div>
    <div class="acts"><button class="btn danger" data-act="sign-out">${tr('退出登录', 'Sign out')}</button><button class="btn primary" data-act="sync-now">${tr('立即同步', 'Sync now')}</button></div>`;
}
// 和行星记账一样：默认是登录，没有账号再点「注册」
const newGate = () => ({ mode: 'login', email: '', pass: '', pass2: '' });
const GOOGLE_G = '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z"/></svg>';
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** 登录页的密码框，旁边一个「显示 / 隐藏」（和行星记账一样）。显示与否记在 S.g.show 里，重画也不变。 */
function pwBox(label, f, autocomplete, g) {
  return `<label class="f pw">${label}<input type="${g.show ? 'text' : 'password'}" data-f="${f}" autocomplete="${autocomplete}" autocapitalize="off" spellcheck="false" value="${h(g[f] ?? '')}"><button type="button" class="eye" data-pw-eye="1" aria-pressed="${!!g.show}">${g.show ? tr('隐藏', 'Hide') : tr('显示', 'Show')}</button></label>`;
}
// 点「显示」：拦下默认动作（小程序里点标签会把焦点送进输入框，聚焦时切换明文在真机上常常不生效），只换输入框的类型，不重画
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest ? e.target.closest('[data-pw-eye]') : null;
  if (!b || !S.g) return;
  e.preventDefault(); e.stopPropagation();
  S.g.show = !S.g.show;
  for (const i of app.querySelectorAll('.gate input[data-f="pass"], .gate input[data-f="pass2"]')) i.type = S.g.show ? 'text' : 'password';
  for (const x of app.querySelectorAll('[data-pw-eye]')) { x.textContent = S.g.show ? tr('隐藏', 'Hide') : tr('显示', 'Show'); x.setAttribute('aria-pressed', String(S.g.show)); }
}, true);

function gateView() {
  const g = S.g ??= newGate(), inv = g.invite, p = inv?.info, logged = !!C.session;
  const names = p?.members ?? [];
  const joinFields = inv ? `
      <label class="f">${tr('账本内显示名称', 'Your name in this trip')}<input data-f="name" placeholder="${tr('例如：小王', 'e.g. Alex')}" maxlength="12" value="${h(g.name ?? '')}"></label>
      ${names.length ? `<div><span class="lbl">${tr('已有成员（点击认领）', 'Existing members (tap to claim)')}</span><div class="chips">${names.map((n) => `<button class="chip plain ${g.name === n ? 'on' : ''}" data-act="g-name" data-v="${h(n)}">${h(n)}</button>`).join('')}</div></div>` : ''}
      <div><span class="lbl">${tr('选择主题星球', 'Choose your planet')}</span><div class="planet-pick">${PLANETS_NINE.map((q) => `<button class="${g.planet === q.key ? 'on' : ''}" data-act="g-planet" data-v="${q.key}" aria-label="${h(planetName(q))}">${planetSvg(q, { px: 34, spin: false })}</button>`).join('')}</div></div>` : '';
  const authFields = logged ? `<p class="muted small" style="margin:0">${tr('已登录：', 'Signed in as ')}${h(myName())}</p>` : g.sent ? `
      <div class="gate-sent">${planetSvg(PLANET_BRAND, { px: 44, spin: false })}<b>${tr('账户激活邮件已发送', 'Activation email sent')}</b>
        <p class="muted small">${tr(`请前往 ${h(g.sent)} 点击邮件中的链接完成激活，激活后返回此页登录。`, `Open the link sent to ${h(g.sent)} to activate your account, then come back here to sign in.`)}</p></div>
      ${pwBox(tr('密码', 'Password'), 'pass', 'current-password', g)}
      <div class="acts"><button class="btn link plain" data-act="g-unsent" style="margin-right:auto">${tr('更换邮箱', 'Change email')}</button><button class="btn" data-act="g-resend">${tr('重新发送', 'Resend')}</button></div>` : `
      <label class="f">${tr('邮箱', 'Email')}<input data-f="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" maxlength="80" value="${h(g.email ?? '')}"></label>
      ${pwBox(tr('密码', 'Password') + (g.mode === 'signup' ? tr('（至少 6 位）', ' (6+ characters)') : ''), 'pass', g.mode === 'signup' ? 'new-password' : 'current-password', g)}
      ${g.mode === 'signup' ? pwBox(tr('确认密码', 'Confirm password'), 'pass2', 'new-password', g) : ''}`;
  // 登录 / 注册切换和忘记密码：放在按钮下面一行小字（和行星记账一样）
  const authLinks = logged || g.sent ? '' : `<div class="gate-links">${g.mode === 'signup'
    ? `<button class="btn link plain" data-act="g-mode" data-v="login">${tr('已有账号？登录', 'Have an account? Sign in')}</button>`
    : `<button class="btn link plain" data-act="g-mode" data-v="signup">${tr('没有账号？注册', 'No account? Sign up')}</button><a class="btn link plain" href="../">${tr('忘记密码', 'Forgot password')}</a>`}</div>`;
  const go = g.sent && !logged ? (inv ? tr('已激活，登录并加入', 'Activated: sign in and join') : tr('已激活，登录', 'Activated: sign in'))
    : inv ? (logged ? tr('加入账本', 'Join trip') : g.mode === 'signup' ? tr('注册并加入', 'Sign up and join') : tr('登录并加入', 'Sign in and join')) : g.mode === 'signup' ? tr('注册', 'Sign up') : tr('登录', 'Sign in');
  return `<div class="wrap tr gate">
    ${langSwitch()}
    <div class="gate-brand">${tripLogo(80)}<h1>${tr('行星旅行记账', 'Planet Trip Split')}</h1><p class="muted">${tr('多人共同记账，旅行结束一键结算', 'Shared trip expenses, settled in one tap')}</p></div>
    ${inv ? `<div class="card cc gate-inv" style="--cc:${(planetByKey(p?.planet) ?? PLANET_BRAND).shade}">${p ? `${planetSvg(p.planet, { px: 56 })}<div class="main">
      <div class="muted small">${tr(`${h(inv.by || '朋友')} 邀请你加入`, `${h(inv.by || 'A friend')} invited you to join`)}</div><div class="title">${h(p.name)}</div><div class="muted small">${tr(`${names.length} 人 · ${p.items} 笔账单`, `${nEn(names.length, 'person', 'people')} · ${nEn(p.items, 'expense')}`)}</div></div>` : `<div class="muted">${tr('正在读取邀请信息…', 'Loading invite…')}</div>`}</div>` : ''}
    <div class="card stack gate-form">${joinFields}${authFields}
      <div class="err" id="err"></div>
      <button class="btn primary gate-go" data-act="g-go">${go}</button>
      ${!logged && !g.sent && C.google ? `<div class="gsi-slot"><button class="btn google-btn" data-act="g-google">${GOOGLE_G}${inv ? tr('使用 Google 账号登录并加入', 'Continue with Google and join') : tr('使用 Google 账号登录', 'Continue with Google')}</button></div>` : ''}
      ${authLinks}</div>
    ${logged ? '' : `<p class="muted small" style="text-align:center">${tr('与行星记账使用同一账号，已注册可直接登录。', 'Uses your Planet Ledger account. Already registered? Just sign in. ')}<a class="muted" href="../privacy.html">${tr('隐私政策', 'Privacy policy')}</a></p>`}
    ${inv ? '' : appLink()}
  </div>`;
}

// ---------------------------------------------------------------- 新手向导：第一次用旅行记账时只问两件事，名字和自己的星球
// 名字就是昵称（id 14），星球是「我的星球」（id 12），都和行星记账同一项设置。已经有账本、两样都设过、
// 或者正在通过邀请链接加入（加入页自己会问名字和星球）的不弹；走完或跳过都记在本机，不再弹。
function maybeWelcome() {
  if (!C.session || !C.nickLoaded || S.w || ls.get('trip.welcomed', false)) return;
  if (S.trips.length || (C.nick && C.planet) || S.g?.invite || ls.get('trip.pendingInvite', null)) { ls.set('trip.welcomed', true); return; }
  S.w = { name: C.nick, planet: PLANETS_NINE.some((q) => q.key === C.planet) ? C.planet : 'earth' };
  render();
}
function welcomeView() {
  const w = S.w, p = PLANETS_NINE.find((q) => q.key === w.planet) ?? PLANETS_NINE[2];
  const mp = typeof IS_MP !== 'undefined' && IS_MP;
  return `<div class="wel">
    <button class="btn link plain wel-skip" data-act="w-skip">${tr('跳过', 'Skip')}</button>
    <div class="wel-hero">${planetSvg(p, { px: 72 })}</div>
    <h1 class="wel-title">${tr('欢迎来到行星旅行记账', 'Welcome to Planet Trip Split')}</h1>
    <p class="muted wel-lead">${tr('和同伴一起记账，旅行结束一键算清', 'Log trip expenses together and settle up in one tap')}</p>
    <label class="f">${tr('你在账本里的名字', 'Your name in trips')}<input data-f="name" type="${mp ? 'nickname' : 'text'}" maxlength="12" placeholder="${tr('例如：小王', 'e.g. Alex')}" value="${h(w.name ?? '')}" autocomplete="nickname" enterkeyhint="done"></label>
    ${mp ? `<p class="muted small wel-hint">${tr('点输入框，可以直接选用微信昵称', 'Tap the box to use your WeChat nickname')}</p>` : ''}
    <div><span class="lbl">${tr('选择你的星球', 'Choose your planet')}</span>
      <div class="wel-grid">${PLANETS_NINE.map((q) => `<button class="${q.key === w.planet ? 'on' : ''}" data-act="w-planet" data-v="${q.key}" aria-pressed="${q.key === w.planet}">${planetSvg(q, { px: 30, spin: false })}<span>${h(planetName(q))}</span></button>`).join('')}</div></div>
    <div class="err" id="err"></div>
    <button class="btn primary wel-go" data-act="w-go">${tr('开始', 'Start')}</button>
  </div>`;
}

function render() {
  const sc = app.querySelector('.modal .card')?.scrollTop ?? 0;
  const t = trip();
  if (!t) S.tid = null;
  if (!C.session || S.g?.invite) S.m = null;
  if (!C.session || S.g?.invite) S.w = null;
  app.innerHTML = !C.session || S.g?.invite ? gateView() : S.w ? welcomeView() : (t ? tripView(t) : homeView()) + modalView();
  if ((!C.session || S.g?.invite) && typeof gsiMount === 'function') gsiMount(gateGoogle, { text: S.g?.invite ? 'signin_with' : 'continue_with', locale: tr('zh_CN', 'en'), dark: document.documentElement.dataset.theme === 'dark' });
  const mc = app.querySelector('.modal .card');
  if (mc) mc.scrollTop = sc;
  document.body.style.overflow = S.m || S.w ? 'hidden' : '';
  arcPlace();
  noteForLedger();
}
/**
 * 留给行星记账看的两样（同一个网站的两页共用本机存储）：
 *   trip.attn     有没有要本人处理的事：作为创建人有待审批的加入申请，或在尚未结清的账本里还欠着别人钱（首页顶栏飞机按钮上的小红点）
 *   trip.summary  最近的一个账本：名称、目的地、人数、本人应付 / 应收（小程序首页的旅行卡片、网页版首页输入条的第二页）
 * 未登录时两样都清掉。只在变了的时候才写。
 */
function noteForLedger() {
  let attn = false, sum = null;
  if (C.session) {
    const meOf = (t) => t.members.find(isMe);
    const owes = (t) => { const m = meOf(t); if (!m) return false; return eachMode(t) ? usedCurs(t).some((c) => (ledger(t, c)[m.id]?.bal ?? 0) < 0) : (ledger(t)[m.id]?.bal ?? 0) < 0; };
    attn = S.trips.some((t) => pendingFor(t).length > 0 || owes(t));
    const t = [...S.trips].sort((a, b) => (b.updated ?? 0) - (a.updated ?? 0))[0];
    if (t) {
      const m = meOf(t), bal = m ? ledger(t)[m.id]?.bal ?? 0 : 0;
      sum = { id: t.id, name: t.name, dest: (t.dest ?? []).slice(0, 3), planet: t.planet, members: t.members.length, cur: t.cur, due: bal < 0 ? -bal : 0, get: bal > 0 ? bal : 0, amt: money(Math.abs(bal), t.cur) };
    }
  }
  for (const [k, v] of [['trip.attn', attn], ['trip.summary', sum]]) if (JSON.stringify(ls.get(k, null)) !== JSON.stringify(v)) ls.set(k, v);
}
function ask({ title, text = '', ok = tr('确定', 'OK'), cancel = tr('取消', 'Cancel'), danger = false }) {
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

function newTrip() {
  S.m = { type: 'trip', name: '', cur: S.trips[0]?.cur ?? 'EUR', settle: 'base', dest: [], planet: PLANETS_NINE[Math.floor(Math.random() * 9)].key, members: [{ id: uid(), name: shortName() || tr('我', 'Me'), uid: C.session?.user, ...(C.planet ? { planet: C.planet } : {}) }], newm: '' };
}
function openExp(x) {
  const t = trip();
  if (x?.kind === 'pay') return openPay(t, x);
  S.m = x
    ? { type: 'exp', id: x.id, amount: (x.cents / 100).toFixed(2), title: x.title, cat: x.cat, sub: x.sub ?? null, manualCat: true, cur: curOf(t, x), rate: x.rateBase === t.cur && x.rate ? String(x.rate) : '', rateManual: !!x.rateManual, own: x.own, payer: x.payer, date: x.date, mode: x.mode,
      parts: x.mode === 'eq' ? [...x.parts] : t.members.map((p) => p.id),
      amt: x.mode === 'amt' ? Object.fromEntries(Object.entries(x.split).map(([k, v]) => [k, (v / 100).toFixed(2)])) : {} }
    : { type: 'exp', amount: '', title: '', cat: 'food', sub: null, cur: usedCurs(t).includes(t.lastCur) ? t.lastCur : t.cur, rate: '', payer: t.members.find(isMe)?.id ?? t.members[0]?.id, date: today(), mode: 'eq', parts: t.members.map((p) => p.id), amt: {} };
  if (S.m.cur !== t.cur && !S.m.rate) fetchRate(S.m);
  if (C.session && !C.ledgerInfo) ledgerInfo().then(() => { if (S.m?.type === 'exp') render(); }).catch(() => {});
}
/** 记一笔还款（x 没有编号 = 新的）。sc、clear：抵销哪个币种的多少；cur、amount：实际付的。 */
function openPay(t, x) {
  const g = gotOf(t, x), two = (c) => (c / 100).toFixed(2);
  const m = S.m = { type: 'pay', id: x.id, sc: curOf(t, x), clear: two(x.cents), cur: g.cur, amount: two(g.cents), typed: !!x.got, payer: x.payer, to: x.to, date: x.date, own: x.own };
  if (C.session && !C.ledgerInfo) ledgerInfo().then(() => { if (S.m === m) render(); }).catch(() => {});
}
/** 换了币种、日期：按当天汇率重算实际支付（自己填过的不动）。 */
async function payConvert(m) {
  if (m.cur === m.sc) { if (!m.typed) m.amount = m.clear; m.rate = 0; return; }
  const cur = m.cur, date = m.date || today();
  let r = 0;
  try { r = await rateOn(m.sc, cur, date); } catch (e) {}
  if (S.m !== m || m.cur !== cur || (m.date || today()) !== date) return;
  m.rate = r;
  if (!m.typed) m.amount = r ? (Math.round(toCents(m.clear) * r) / 100).toFixed(2) : '';
  const inp = app.querySelector('[data-f="amount"]'); if (inp && inp.value !== m.amount) inp.value = m.amount;
  const hn = document.getElementById('rate-hint'); if (hn) hn.textContent = payHint(m);
}
const payHint = (m) => (m.rate ? `1 ${m.sc} ≈ ${+m.rate.toPrecision(5)} ${m.cur}` : '');
function savePay() {
  const t = trip(), m = S.m, got = toCents(m.amount), same = m.cur === m.sc, cents = same ? got : toCents(m.clear), me = t.members.find(isMe)?.id;
  if (!got || !cents) return err(tr('请填写金额。', 'Please enter an amount.'));
  if (m.payer === m.to) return err(tr('还款人与收款人不可相同。', 'From and To must be different people.'));
  if (C.session && m.payer !== me && m.to !== me && m.own?.[C.session.user]?.acc) setOwn(m, { acc: null });
  const old = t.items.find((x) => x.id === m.id), x = old ?? { id: uid(), kind: 'pay', ts: Date.now(), ...(m.sc !== t.cur ? { cur: m.sc } : {}) };
  Object.assign(x, { cents, payer: m.payer, to: m.to, date: m.date || today() });
  if (same) delete x.got; else x.got = { cur: m.cur, cents: got };
  if (m.own) x.own = m.own; else delete x.own;
  if (!old) t.items.push(x);
  touch(t, x.id); S.m = null;
  toast(tr(`已记录：${mname(t, x.payer)} 还款给 ${mname(t, x.to)} ${money(got, m.cur)}`, `Recorded: ${mname(t, x.payer)} paid ${mname(t, x.to)} ${money(got, m.cur)}`));
  render(); offerLink(t, x);
}
function saveExp() {
  const t = trip(), m = S.m;
  let cents = toCents(m.amount);
  const x = { id: m.id ?? uid(), kind: 'exp', title: m.title.trim(), cat: m.cat, ...(m.sub ? { sub: m.sub } : {}), payer: m.payer, date: m.date || today(), mode: m.mode };
  if (m.mode === 'eq') {
    if (!m.parts.length) return err(tr('请至少选择一位分摊成员。', 'Select at least one person to split with.'));
    x.parts = t.members.map((p) => p.id).filter((id) => m.parts.includes(id));
  } else {
    x.split = Object.fromEntries(Object.entries(m.amt).map(([k, v]) => [k, toCents(v)]).filter(([, v]) => v > 0));
    const sum = Object.values(x.split).reduce((s, v) => s + v, 0);
    if (!sum) return err(tr('请至少为一位成员填写金额。', 'Enter an amount for at least one member.'));
    if (!cents) cents = sum;
    if (sum !== cents) return err(tr('各成员金额合计须等于总金额。', 'Member amounts must add up to the total.'));
  }
  if (!cents) return err(tr('请填写金额。', 'Please enter an amount.'));
  if (!m.payer) return err(tr('请选择付款人。', 'Please choose who paid.'));
  if (m.cur && m.cur !== t.cur) {
    const r = parseFloat(String(m.rate ?? '').replace(',', '.'));
    if (!(r > 0)) return err(m.rateLoading ? tr('正在获取汇率，请稍候。', 'Fetching the rate. One moment.') : tr('请填写汇率。', 'Please enter a rate.'));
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
  if (m.push) { toast(tr(`已记入「${t.name}」`, `Added to "${t.name}"`)); tagTx(m.push, t).catch(() => {}); }
}

app.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act, v = el.dataset.v, t = trip(), m = S.m ?? S.g;
  if (a === 'bg') { if (e.target === el) { S.m = null; S.push = null; render(); } return; }
  switch (a) {
    case 'close': S.m = null; S.push = null; break;
    case 'w-planet': S.w.planet = v; break;
    case 'w-skip': ls.set('trip.welcomed', true); S.w = null; break;
    case 'w-go': {
      const name = (S.w.name ?? '').trim().slice(0, 12), planet = S.w.planet;
      if (!name) { err(tr('起一个名字吧', 'Pick a name')); app.querySelector('.wel [data-f="name"]')?.focus(); return; }
      ls.set('trip.welcomed', true); S.w = null; render();
      try { await setNick(name); await setPlanet(planet); } catch (e2) { toast(e2.message); }
      render(); return;
    }
    case 'home': S.tid = null; S.tab = 'bills'; S.sel = null; history.replaceState(null, '', location.pathname); break;
    case 'open': S.tid = el.dataset.id; S.tab = 'bills'; scrollTo(0, 0); break;
    case 'tab': S.tab = v; S.sel = null; break;
    case 'stat-cat': S.stat = S.stat?.t === t.id && S.stat.c === v ? null : { t: t.id, c: v, s: null }; break;
    case 'stat-sub': { const o = S.stat, c = el.dataset.c, same = o?.t === t.id && o.c === c && o.s === (v ?? ''); S.stat = { t: t.id, c, s: same ? null : v ?? '' }; break; }
    case 'new-trip': newTrip(); break;
    case 'edit-trip': S.m = { type: 'trip', id: t.id, name: t.name, cur: t.cur, settle: t.settle ?? 'base', dest: [...(t.dest ?? [])], start: t.start ?? '', end: t.end ?? '', places: { ...(t.places ?? {}) }, planet: t.planet, members: t.members.map((p) => ({ ...p })), newm: '' }; break;
    case 'dates-clear': m.start = m.end = ''; break;
    case 'planet': m.planet = v; break;
    case 'madd': if (!m.newm.trim()) return; m.members.push({ id: uid(), name: m.newm.trim() }); m.newm = ''; render(); app.querySelector('[data-f="newm"]')?.focus(); return;
    case 'mdel': {
      const p = m.members[+v], n = m.id && t && p ? t.items.filter((x) => used({ items: [x] }, p.id)).length : 0;
      if (n) return err(tr(`「${p.name}」有 ${n} 笔相关账单，先修改或删除这些账单，才能移除。`, `${p.name} is in ${nEn(n, 'expense')}. Edit or delete those first, then remove them.`));
      m.members.splice(+v, 1); break;
    }
    case 'save-trip': {
      const name = m.name.trim(), members = m.members.map((p) => ({ ...p, name: p.name.trim() })).filter((p) => p.name);
      if (m.newm.trim()) members.push({ id: uid(), name: m.newm.trim() });
      if (!name) return err(tr('请填写账本名称。', 'Please enter a trip name.'));
      if (!members.length) return err(tr('请至少添加一位成员。', 'Add at least one member.'));
      if (new Set(members.map((p) => p.name)).size < members.length) return err(tr('成员名称不可重复。', 'Member names must be unique.'));
      if (m.end && !m.start) return err(tr('请填写开始日期。', 'Please enter a start date.'));
      if (m.end && m.end < m.start) return err(tr('结束日期不可早于开始日期。', 'The end date cannot be before the start date.'));
      // 清除过的也要写成空串：别的设备才知道是清掉了
      const dates = m.start || (m.id && t.start != null) ? { start: m.start || '', end: m.end || '' } : {};
      const places = Object.fromEntries(tripDays(m.start, m.end).map((d) => [d, (m.places?.[d] ?? '').trim()]).filter(([, v]) => v));
      if (Object.keys(places).length || (m.id && t.places)) dates.places = places;
      if (m.id) {
        const gone = t.members.filter((p) => p.uid && !isMe(p) && !members.some((x) => x.id === p.id));
        Object.assign(t, { name, cur: m.cur, settle: m.settle, dest: m.dest ?? [], planet: m.planet, members, ...dates });
        if (gone.length) kick(t, gone);
      }
      else { const n = { id: newId(), name, cur: m.cur, settle: m.settle, dest: m.dest ?? [], ...dates, planet: m.planet, members, items: [], created: Date.now() }; S.trips.push(n); S.tid = n.id; }
      touch(trip()); S.m = null;
      if (S.push?.txs) pickPush(trip(), S.push);
      else if (S.push) startPush(trip(), S.push.tx, S.push.data);
      break;
    }
    case 'del-trip': {
      const leave = t.cloud && t.cloud.owner !== C.session?.user;
      if (!await ask(leave ? { title: tr(`退出「${t.name}」？`, `Leave "${t.name}"?`), text: tr('退出后须由其他成员重新邀请方可加入。', 'To rejoin, another member has to invite you again.'), ok: tr('退出账本', 'Leave trip'), danger: true }
        : { title: tr(`删除「${t.name}」？`, `Delete "${t.name}"?`), text: tr(`其中 ${t.items.length} 笔账单将一并删除${t.cloud ? '，所有成员的账本同步删除' : ''}，删除后无法恢复。`, `Its ${nEn(t.items.length, 'entry', 'entries')} will be deleted${t.cloud ? ' for all members' : ''}. This cannot be undone.`), ok: tr('删除账本', 'Delete trip'), danger: true })) return;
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
      S.m = null; S.sel = null; toast(tr(`已删除 ${ids.size} 笔账单`, `Deleted ${nEn(ids.size, 'entry', 'entries')}`)); break;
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
    case 'cur': if (m.type === 'pay' && m.cur === m.sc && toCents(m.amount)) m.clear = m.amount; m.cur = v; m.curOpen = false; if (m.type === 'pay') { m.typed = false; m.amount = ''; payConvert(m); break; } m.rateManual = false; m.rate = ''; fetchRate(m); break;
    case 'cat': if (m.cat !== v) { m.sub = null; m.cat = v; m.arc = v; } else m.arc = m.arc ? null : v; m.manualCat = true; break;
    case 'sub': m.sub = m.sub === v ? null : v; m.arc = null; m.manualCat = true; break;
    case 'arc-x': m.arc = null; break;
    case 'own-acc': case 'own-proj': {
      let d;
      try { d = await ledgerInfo(); } catch (x) { return toast(x.message); }
      const o = m.own?.[C.session.user] ?? {};
      if (a === 'own-acc') {
        const v = await pick({ title: tr('支付账户', 'Payment account'), grid: true, cur: o.acc, items: d.accounts.map((x) => ({ v: x.id, label: h(x.name) + (x.currency ? ` <small class="muted">${h(x.currency)}</small>` : ''), lead: accTile(x) })) });
        if (v === undefined || S.m !== m) return;
        setOwn(m, { acc: v === '' ? null : Number(v) });
      } else {
        const v = await pick({ title: tr('项目', 'Project'), cur: o.proj, allowNew: true, items: d.projects.map((n) => ({ v: n, label: h(n) })) });
        if (v === undefined || S.m !== m) return;
        if (v?.added) { setOwn(m, { proj: v.added }); addProject(v.added).catch(() => {}); } else setOwn(m, { proj: v || null });
      }
      break;
    }
    case 'pay-acc': {
      let d;
      try { d = await ledgerInfo(); } catch (x) { return toast(x.message); }
      const v = await pick({ title: m.to === t.members.find(isMe)?.id ? tr('收款账户', 'Received in') : tr('付款账户', 'Paid from'), grid: true, cur: m.own?.[C.session.user]?.acc, items: d.accounts.map((x) => ({ v: x.id, label: h(x.name) + (x.currency ? ` <small class="muted">${h(x.currency)}</small>` : ''), lead: accTile(x) })) });
      if (v === undefined || S.m !== m) return;
      setOwn(m, { acc: v === '' ? null : Number(v) });
      // 账户是别的币种：实际支付跟着换成那个币种
      const c = v === '' ? '' : d.accounts.find((x) => x.id === Number(v))?.currency || d.home;
      if (c && c !== m.cur && !m.typed) { m.cur = c; m.amount = ''; payConvert(m); }
      break;
    }
    case 'payer': m.payer = v; break;
    case 'to': m.to = v; break;
    case 'mode': m.mode = v; break;
    case 'part': m.parts = m.parts.includes(v) ? m.parts.filter((x) => x !== v) : [...m.parts, v]; break;
    case 'part-all': m.parts = m.parts.length === t.members.length ? [] : t.members.map((p) => p.id); break;
    case 'save-exp': return saveExp();
    case 'save-pay': return savePay();
    case 'del': if (!await ask({ title: tr('删除这笔账单？', 'Delete this entry?'), text: tr('所有成员的账本将同步删除。', 'It is deleted for all members as well.'), ok: tr('删除', 'Delete'), danger: true })) return; t.items = t.items.filter((x) => x.id !== m.id); touch(t, m.id); S.m = null; break;
    case 'settle': {
      const c = el.dataset.c || undefined, x = plan(t, c)[+v];
      openPay(t, { payer: x.from, to: x.to, cents: x.cents, date: today(), ...(c ? { cur: c } : {}) }); break;
    }
    case 'settle-mode': t.settle = eachMode(t) ? 'base' : 'each'; touch(t); break;
    case 'settle-all': {
      const plans = eachMode(t) ? usedCurs(t).map((c) => [c, plan(t, c)]) : [[undefined, plan(t)]], n = plans.reduce((a, [, P]) => a + P.length, 0);
      if (!await ask({ title: tr('一键结清', 'Settle all'), text: tr(`将按建议记录 ${n} 笔还款，记录后全部成员结清。`, `${nEn(n, 'repayment')} will be recorded as suggested, and everyone will be settled up.`), ok: tr('记录还款', 'Record repayments') })) return;
      for (const [c, P] of plans) for (const x of P) { const pid = uid(); t.items.push({ id: pid, kind: 'pay', payer: x.from, to: x.to, cents: x.cents, date: today(), ts: Date.now(), ...(c && c !== t.cur ? { cur: c } : {}) }); touch(t, pid); }
      toast(tr(`已结清，共记录 ${n} 笔还款`, `All settled. ${nEn(n, 'repayment')} recorded.`)); render(); offerLink(t); return;
    }
    case 'settle-copy': {
      const tot = total(t), sec = eachMode(t) ? usedCurs(t).map((c) => [c, plan(t, c)]).filter(([, P]) => P.length) : [[t.cur, plan(t)]];
      const lines = sec.map(([c, P]) => (sec.length > 1 ? `〔${c}〕\n` : '') + P.map((x) => `${mname(t, x.from)} → ${mname(t, x.to)}  ${money(x.cents, c)}`).join('\n')).join('\n\n');
      const text = tr(`【${t.name}】结算单\n总花费 ${money(tot, t.cur)} · 人均 ${money(Math.round(tot / t.members.length), t.cur)}\n\n${lines}`,
        `${t.name}: settlement\nTotal ${money(tot, t.cur)} · ${money(Math.round(tot / t.members.length), t.cur)} per person\n\n${lines}`);
      try { await navigator.clipboard.writeText(text); toast(tr('结算单已复制', 'Summary copied')); } catch (_) { await ask({ title: tr('请复制以下结算单', 'Copy the summary below'), text, ok: tr('完成', 'Done'), cancel: false }); }
      return;
    }
    case 'share': {
      S.m = { type: 'share', nick: shortName() }; render();
      if (!t.cloud) await sync();
      if (S.m?.type !== 'share') return;
      if (!t.cloud) { S.m = null; render(); return toast(tr('账本尚未上传至云端，请联网后重试。', 'This trip is not in the cloud yet. Go online and try again.')); }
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
      try { await navigator.share({ title: `${tr('行星旅行记账', 'Planet Trip Split')} · ${t.name}`, text: inviteText(t, m) }); } catch (_) {}
      return;
    case 'save-nick':
      if (!(m.nick ?? '').trim()) return toast(tr('请填写昵称。', 'Please enter a nickname.'));
      try { await setNick(m.nick); toast(tr('昵称已保存', 'Nickname saved')); } catch (x) { return toast(x.message); }
      break;
    case 'account': S.m = C.session ? { type: 'account' } : { type: 'login', user: '', pass: '', pass2: '' }; break;
    case 'link': return openLink(t);
    case 'link-me': m.mid = v; m.error = ''; linkLook(m); break;
    case 'link-fill': return linkFill(t, m, v);
    case 'link-dup': if (m.skip.has(v)) m.skip.delete(v); else m.skip.add(v); break;
    case 'push-to': { const to = S.trips.find((x) => x.id === v); if (!m.txs) return pushOne(to, m.tx, m.data); pickPush(to, m); break; }
    case 'push-same': if (m.busy) return; m.same[+v].on = !m.same[+v].on; break;
    case 'push-new': S.push = { ...m }; newTrip(); break;
    case 'push-back': if (m.busy) return; m.tid = null; break;
    case 'push-many': return pushMany(m);
    case 'own-tx': setOwn(m, { tx: null, part: null }); break;
    case 'dup': return openDups(t);
    case 'dup-me': m.mid = v; return dupLoad(t, m);
    case 'dup-on': m.list[+v].on = !m.list[+v].on; break;
    case 'dup-no': dupReject(t, m.list[+v]); m.list.splice(+v, 1); if (C.dups?.[t.id]) C.dups[t.id].n = m.list.length; break;
    case 'dup-ai': return dupAi(t, m);
    case 'dup-go': return runMerge(t);
    case 'link-go': return runLink(t, el);
    case 'join-num': S.m = { type: 'joinnum', num: '', name: shortName(), planet: C.planet || PLANETS_NINE[Math.floor(Math.random() * 9)].key }; break;
    case 'join-req': {
      const n = (m.num ?? '').trim(), name = (m.name ?? '').trim();
      if (!/^\d{4}$/.test(n)) return err(tr('请填写 4 位账本编号。', 'Please enter the 4-digit trip code.'));
      if (!name) return err(tr('请填写账本内显示名称。', 'Please enter your name for this trip.'));
      el.disabled = true;
      try {
        const r = await requestJoin(n, name, m.planet);
        S.m = null;
        if (r.member) { await sync(); S.tid = r.id; toast(tr(`你已是「${r.name}」的成员。`, `You are already a member of "${r.name}".`)); }
        else { await pullRequests(); toast(tr(`已向「${r.name}」的创建人提交申请。`, `Request sent to the owner of "${r.name}".`)); }
      } catch (x) { el.disabled = false; return err(x.message); }
      break;
    }
    case 'req-cancel':
      try { await api('DELETE', `/rest/v1/trip_requests?trip_id=eq.${enc(v)}&user_id=eq.${enc(C.session.user)}`, null, { prefer: 'return=minimal' }); C.reqs = C.reqs.filter((r) => !(r.trip_id === v && r.user_id === C.session.user)); toast(tr('申请已撤回。', 'Request withdrawn.')); } catch (x) { return toast(x.message); }
      break;
    case 'reqs': S.m = { type: 'reqs' }; break;
    case 'req-ok': case 'req-no': {
      const r = pendingFor(t).find((x) => x.user_id === v);
      if (!r) return;
      el.disabled = true;
      try { await decideRequest(r, a === 'req-ok'); toast(a === 'req-ok' ? tr(`已同意「${r.name}」加入。`, `Approved "${r.name}".`) : tr('已拒绝该申请。', 'Request declined.')); } catch (x) { el.disabled = false; return toast(x.message); }
      if (!pendingFor(t).length) S.m = null;
      break;
    }
    case 'copy-num': try { await navigator.clipboard.writeText(t.cloud.num); toast(tr('编号已复制', 'Code copied')); } catch (_) {} return;
    case 'g-mode': m.mode = v; break;
    case 'g-unsent': m.sent = null; break;
    case 'g-resend': try { await resendSignup(m.sent); toast(tr('已重新发送。', 'Sent again.')); } catch (x) { err(x.message); } return;
    case 'g-google': {
      if (m.invite) {
        if (!m.invite.info) return err(tr('正在读取邀请信息，请稍候。', 'Loading the invite. One moment.'));
        if (!(m.name ?? '').trim()) return err(tr('请填写账本内显示名称。', 'Please enter your name for this trip.'));
        ls.set('trip.pendingInvite', { code: m.invite.code, name: m.name.trim(), planet: m.planet });
      }
      location.href = googleUrl();
      return;
    }
    case 'g-name': m.name = v; break;
    case 'g-planet': m.planet = v; break;
    case 'g-go': return gateGo(el);
    case 'sign-out': if (!await ask({ title: tr('退出登录？', 'Sign out?'), text: tr('行星记账将同时退出；本机缓存的账本将被清除，重新登录后自动同步。', 'This also signs you out of Planet Ledger. Trips cached on this device are cleared and sync again when you sign back in.'), ok: tr('退出登录', 'Sign out') })) return; signOut(); S.m = null; break;
    case 'sync-now': await sync(); break;
    case 'lang': setLang(v); return;
    default: return;
  }
  render();
});

app.addEventListener('input', (e) => {
  const f = e.target.dataset.f, m = S.w ?? S.m ?? S.g;
  if (!f || !m) return;
  // 每个分支只改自己那一项：以前「按金额」的输入会接着落到最后的 m[f] = …，把整张 m.amt 换成一个字符串，之后输的都记不上
  if (f === 'amt') m.amt[e.target.dataset.i] = e.target.value;
  else if (f === 'mname') m.members[+e.target.dataset.i].name = e.target.value;
  else if (f === 'cur' && m.type === 'trip') { m.cur = e.target.value; m.curTouched = true; }
  else if (f === 'destQ' && m.type === 'trip') { m.destQ = e.target.value; const g = app.querySelector('.dest-grid'); if (g) g.innerHTML = destTiles(m); }
  else if (f === 'place') m.places = { ...(m.places ?? {}), [e.target.dataset.i]: e.target.value };
  else m[f] = e.target.value;
  if (m.type === 'trip' && (f === 'start' || f === 'end')) { const box = app.querySelector('.pl-box'); if (box) box.innerHTML = placeRows(m); const c = app.querySelector('[data-act="dates-clear"]'); if (c) c.style.visibility = m.start || m.end ? '' : 'hidden'; }
  if (m.type === 'exp' && (f === 'amount' || f === 'amt')) document.getElementById('hint').innerHTML = hint(m);
  if (m.type === 'exp' && f === 'rate') m.rateManual = true;
  if (m.type === 'exp' && f === 'date' && !m.rateManual) fetchRate(m);
  if (m.type === 'exp' && (f === 'rate' || f === 'amount')) { const hn = document.getElementById('rate-hint'); if (hn) hn.textContent = rateHint(m); }
  if (m.type === 'exp' && f === 'title' && !m.manualCat) {
    const g = guessCat(m.title);
    if (g && (g.cat !== m.cat || g.sub !== m.sub)) { Object.assign(m, g); const pos = e.target.selectionStart; render(); const inp = app.querySelector('[data-f="title"]'); inp?.focus(); inp?.setSelectionRange(pos, pos); }
  }
  if (m.type === 'pay' && f === 'amount') m.typed = true;
  if (m.type === 'pay' && (f === 'date' || f === 'clear')) payConvert(m);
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
    if (!inv.info) return err(tr('正在读取邀请信息，请稍候。', 'Loading the invite. One moment.'));
    if (!name) return err(tr('请填写账本内显示名称。', 'Please enter your name for this trip.'));
    if (!g.planet) return err(tr('请选择主题星球。', 'Please choose a planet.'));
  }
  const fresh = !C.session;
  if (fresh && g.sent) { if (!g.pass) return err(tr('请填写密码。', 'Please enter your password.')); }
  else if (fresh) {
    if (!EMAIL_RE.test(g.email.trim())) return err(tr('请填写正确的邮箱。', 'Please enter a valid email.'));
    if (g.pass.length < 6) return err(tr('密码至少 6 位。', 'Password needs at least 6 characters.'));
    if (g.mode === 'signup' && g.pass !== g.pass2) return err(tr('两次输入的密码不一致。', 'Passwords do not match.'));
  }
  const label = el.textContent;
  el.disabled = true; el.textContent = tr('请稍候…', 'Please wait…');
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
  toast(inv ? tr(`已加入「${trip()?.name ?? ''}」`, `Joined "${trip()?.name ?? ''}"`) : tr(`已登录：${myName()}`, `Signed in as ${myName()}`));
}
// Google 按钮拿到凭证后：被邀请时先核对名称，然后换登录状态并加入（和 gateGo 的密码登录一样）
async function gateGoogle(idToken, nonce) {
  const g = S.g ?? {}, inv = g.invite, name = (g.name ?? '').trim();
  if (inv) {
    if (!inv.info) return err(tr('正在读取邀请信息，请稍候。', 'Loading the invite. One moment.'));
    if (!name) return err(tr('请先填写账本内显示名称，再使用 Google 登录。', 'Enter your name for this trip before continuing with Google.'));
    if (!g.planet) return err(tr('请先选择主题星球，再使用 Google 登录。', 'Choose a planet before continuing with Google.'));
  }
  try {
    saveSession(await gsiExchange(CLOUD.url, CLOUD.key, idToken, nonce));
    await afterLogin();
    if (inv) { const id = await joinCode(inv.code); claimMember(id, name, g.planet); S.tid = id; S.tab = 'bills'; if (!C.nick) setNick(name).catch(() => {}); }
  } catch (x) { if (C.session) { S.g = null; render(); toast(x.message); return; } return err(x.message); }
  S.g = null; render();
  toast(inv ? tr(`已加入「${trip()?.name ?? ''}」`, `Joined "${trip()?.name ?? ''}"`) : tr(`已登录：${myName()}`, `Signed in as ${myName()}`));
}
async function resumeInvite() {
  const pi = ls.get('trip.pendingInvite', null);
  if (!pi || !C.session) return;
  ls.set('trip.pendingInvite', null);
  try { const id = await joinCode(pi.code); claimMember(id, pi.name, pi.planet); S.tid = id; S.tab = 'bills'; if (!C.nick) setNick(pi.name).catch(() => {}); toast(tr(`已加入「${trip()?.name ?? ''}」`, `Joined "${trip()?.name ?? ''}"`)); }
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
  S.g = { mode: 'login', user: '', pass: '', pass2: '', ...(S.g ?? {}), planet: PLANETS_NINE[Math.floor(Math.random() * 9)].key, name: '', invite: { code, by: by ? decodeURIComponent(by) : '' } };
  render();
  try {
    const info = await peek(code);
    if (!info) { S.g.invite = null; toast(tr('该账本不存在或已删除。', 'This trip does not exist or was deleted.')); }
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
  s.querySelector('span').textContent = armed ? (left ? tr('松手删除', 'Release to delete') : tr('松手复制', 'Release to duplicate')) : tr('继续拉', 'Keep pulling');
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
  else if (x.kind === 'pay') return toast(tr('还款记录不支持复制。', 'Repayments cannot be duplicated.'));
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
  if (linked) toast(linked === 'signup' ? tr('邮箱已激活，已登录。', 'Email activated. You are signed in.') : tr(`已登录：${myName()}`, `Signed in as ${myName()}`));
  openFromQuery();
})();

/**
 * 从行星记账「我的」页的旅行记账卡片点进来时，网址上带着要去哪儿：?m=new 新建账本、?m=join 输入编号加入、?id=… 打开那个账本。
 * 用完把参数从地址栏抹掉（刷新不会再弹一次）；没登录时停在登录页。小程序里走的是 @mp-trip.js 的 mpTripEnter，这里不管。
 */
function openFromQuery() {
  const q = new URLSearchParams(location.search), m = q.get('m'), id = q.get('id'), tx = q.get('tx');
  if (!m && !id) return;
  history.replaceState(null, '', location.pathname + location.hash);
  if (!C.session) return;
  if (id && S.trips.some((t) => t.id === id)) { S.tid = id; S.tab = 'bills'; render(); scrollTo(0, 0); return; }
  if (m === 'push' && tx) { openPush(tx); return; }
  if (m === 'new' || m === 'join') {
    const b = document.createElement('button');
    b.setAttribute('data-act', m === 'new' ? 'new-trip' : 'join-num');
    app.appendChild(b);
    b.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
    b.remove();
  }
}
