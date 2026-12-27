'use strict';

const CAT_MATCH = {
  food: ['餐饮', '美食', '吃饭', '饮食'], move: ['交通', '出行', '旅行', '旅游'], stay: ['住宿', '酒店', '旅行', '旅游'],
  fun: ['门票', '娱乐', '休闲', '旅行', '旅游'], shop: ['购物'], other: ['旅行', '旅游', '其他'],
};
const LINK_BASE = 8e15;
/** 主账本里的「旅行结算」账户（编号固定，网页、小程序、App 都用这一个）：退还和分摊只在这里进出，银行账户只记真实的收付。 */
const TRIP_ACC = 1e15 + 7;

function linkId(tid, iid) {
  let a = 0x811c9dc5, b = 0x01000193;
  for (const ch of `${tid}|${iid}`) {
    const c = ch.codePointAt(0);
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b ^ c, 2246822519) >>> 0;
  }
  return LINK_BASE + ((a * 2 ** 20 + (b >>> 12)) % 1e15);
}
const epochDayOf = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };

async function loadLedgerData() {
  const rows = await api('GET', '/rest/v1/records?select=kind,id,data&kind=in.(ledger,account,category,setting)&deleted=is.false&limit=5000');
  const by = (k) => rows.filter((r) => r.kind === k).map((r) => ({ ...r.data, id: r.id }));
  const home = by('setting').find((s) => s.key === 'home')?.value || 'EUR';
  const ledgers = by('ledger').sort((a, b) => a.id - b.id);
  const all = by('account').filter((a) => a.id !== TRIP_ACC), accounts = all.filter((a) => !a.archived).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id);
  const cats = by('category').filter((c) => !c.isIncome);
  const incomes = by('category').filter((c) => c.isIncome);
  const pv = by('setting').find((s) => s.key === 'projects')?.value;
  const projects = Array.isArray(pv) ? pv.filter((x) => typeof x === 'string' && x) : [];
  return { home, ledgers: ledgers.length ? ledgers : [{ id: 1, name: tr('默认账本', 'Default ledger') }], accounts, all, cats, incomes, projects };
}

const SUB_MATCH = {
  meal: ['正餐', '餐饮'], snack: ['快餐', '小吃', '零食'], coffee: ['咖啡', '饮品', '饮料'], bar: ['酒吧', '酒水'], market: ['超市', '日用品', '买菜'],
  flight: ['飞机', '机票', '航班'], train: ['火车', '高铁', '火车票', '铁路'], transit: ['公交地铁', '地铁', '公交', '公共交通'], taxi: ['出租车', '打车', '网约车'],
  rental: ['租车'], fuel: ['加油', '油费', '充电'], parking: ['停车', '停车费', '过路费'], ferry: ['轮渡', '船票'],
  hotel: ['酒店', '住宿'], bnb: ['民宿', '住宿'], hostel: ['青旅', '住宿'], camp: ['露营', '住宿'],
  ticket: ['门票', '景点'], museum: ['博物馆', '门票'], show: ['演出', '娱乐'], tour: ['旅游', '旅行'], activity: ['娱乐', '休闲'],
  souvenir: ['纪念品', '购物'], clothes: ['服饰', '衣服', '服装'], local: ['特产', '购物'], daily: ['药品', '医疗', '日用品'],
  visa: ['签证', '证件'], insurance: ['保险'], telecom: ['通讯', '话费', '流量'], tip: ['小费'],
};
function pickCategory(cats, key, sub) {
  for (const n of SUB_MATCH[sub] ?? []) { const c = cats.find((x) => x.name === n); if (c && !cats.some((y) => y.parentId === c.id)) return c.id; }
  const leafOf = (c) => cats.find((x) => x.parentId === c.id && x.name === c.name) ?? cats.find((x) => x.parentId === c.id) ?? c;
  for (const n of CAT_MATCH[key] ?? CAT_MATCH.other) {
    const c = cats.find((x) => x.name === n);
    if (c) return leafOf(c).id;
  }
  const any = cats.find((x) => x.name === '其他') ?? cats.find((x) => !cats.some((y) => y.parentId === x.id));
  return any?.id ?? 0;
}

const rateCache = {};
async function ratesOn(iso) {
  if (!rateCache[iso]) {
    rateCache[iso] = fetch(`https://api.frankfurter.dev/v1/${iso}?base=EUR`).then((r) => (r.ok ? r.json() : Promise.reject(new Error('rates'))))
      .then((j) => ({ ...j.rates, EUR: 1 }));
  }
  return rateCache[iso];
}
async function toHome(cents, cur, home, iso) {
  if (cur === home) return cents;
  const r = await ratesOn(iso > today() ? today() : iso);
  if (!r[cur] || !r[home]) throw new Error(tr(`暂无 ${cur} 汇率，无法折算。`, `No ${cur} rate available, cannot convert.`));
  return Math.round(cents * r[home] / r[cur]);
}

/** 记进行星记账时带的标签：旅行账本的名字（标签里不能有空格和 #）。 */
const tagOf = (t) => String(t.name ?? '').replace(/[\s#]+/g, '');
const withTag = (tags, tag) => [...new Set([...String(tags ?? '').split(' '), tag].filter(Boolean))].join(' ');
const backId = (tid, iid) => linkId(tid, `${iid}|back`), payId = (tid, iid) => linkId(tid, `${iid}|pay`);
/** 一笔旅行账目同步过去可能用到的编号：记账的、退还的、还款转入（转出）的。 */
const madeIds = (tid, iid) => [linkId(tid, iid), backId(tid, iid), payId(tid, iid)];
/**
 * 认出旅行账同步进行星记账的那些行（返回判断函数）。编号从 LINK_BASE 起的不一定都是：手机上后来新建的账单会接着最大的编号往上涨，
 * 所以要么编号正好是某笔旅行账单算出来的，要么（账本已经删了的）备注是同步时写的那种结尾。
 */
const GEN_NOTE = /（(本人付款|旅行分摊|旅行结算|.* 付款(，结算时支付)?)）$/;
function linkedTest() {
  const me = C.session?.user, ids = new Set(S.trips.flatMap((t) => [...new Set([...t.items.map((x) => x.id), ...(t.linked?.[me] ?? [])])].flatMap((i) => madeIds(t.id, i))));
  return (r) => r.id >= LINK_BASE && (ids.has(r.id) || GEN_NOTE.test(r.note ?? ''));
}

/** 和本人有关的账单：本人付的（哪怕自己不分摊），或者本人分摊的。 */
function myItems(t, mid) {
  return exps(t).map((x) => ({ x, paid: x.payer === mid, raw: shares(x)[mid] ?? 0 })).filter((r) => r.paid || r.raw > 0);
}
/** 本人的汇总（主币种）：付了多少、该退还多少、别人替付多少、净支出。 */
function mySums(t, mid) {
  const s = { paid: 0, back: 0, others: 0, net: 0 };
  for (const { x, paid } of myItems(t, mid)) {
    const B = inBase(t, x), m = sharesBase(t, x)[mid] ?? 0;
    s.net += m;
    if (paid) { s.paid += B; s.back += B - m; } else s.others += m;
  }
  return s;
}
/** 本人还没结清的金额：[币种, 应收为正 / 应付为负]。 */
const myOpen = (t, mid) => (eachMode(t) ? usedCurs(t) : [t.cur]).map((c) => [c, ledger(t, eachMode(t) ? c : undefined)[mid]?.bal ?? 0]).filter(([, v]) => v);

/**
 * 一笔账单的总额和本人分摊：折成主货币（total / mine），以及结算时用的币种（sTotal / sMine，币种 sCur）。
 * 结算用旅行账本里存的汇率，这样所有退还减去所有应付，正好等于实际收到（付出）的结算款。
 */
async function homeParts(t, x, mid, home) {
  const xc = curOf(t, x), raw = shares(x)[mid] ?? 0, each = eachMode(t), B = inBase(t, x), bm = sharesBase(t, x)[mid] ?? 0;
  const [sCur, sTotal, sMine] = each ? [xc, x.cents, raw] : [t.cur, B, bm];
  if ((!each || t.cur === home) && foreign(t, x) && !B) throw new Error(tr('汇率获取中，请稍后重试。', 'Rates are still loading. Try again shortly.'));
  let total, mine;
  if (sCur === home) { total = sTotal; mine = sMine; }
  else if (xc === home) { total = x.cents; mine = raw; }
  else if (t.cur === home) { total = B; mine = bm; }
  else { total = await toHome(sTotal, sCur, home, x.date); mine = sTotal ? Math.round(total * sMine / sTotal) : 0; }
  return { xc, raw, sCur, sTotal, sMine, total, mine };
}

/** 按编号读行星记账里的账单（含已删除的）：编号 → { data, deleted }。 */
async function txRows(ids) {
  const out = new Map(), list = [...new Set(ids)];
  for (let i = 0; i < list.length; i += 100) {
    for (const r of await api('GET', `/rest/v1/records?select=id,data,deleted&kind=eq.tx&id=in.(${list.slice(i, i + 100).join(',')})`)) out.set(Number(r.id), r);
  }
  return out;
}
const putRows = async (rows) => {
  for (let i = 0; i < rows.length; i += 200) {
    await api('POST', '/rest/v1/records?on_conflict=user_id,kind,id', rows.slice(i, i + 200), { prefer: 'resolution=merge-duplicates,return=minimal' });
  }
};

/** 退还记在哪个收入分类：代付收回，没有就用退款，都没有就新建「代付收回」。 */
async function backCategory(data) {
  for (const n of ['代付收回', 'Paid back', '代付退还', '退款', 'Refund']) { const c = data.incomes.find((x) => x.name === n && !x.parentId); if (c) return c.id; }
  const c = { id: Date.now() * 1024 + Math.floor(Math.random() * 1024), name: '代付收回', icon: 'people', isIncome: true, sortOrder: 99, parentId: 0 };
  await putRows([{ user_id: C.session.user, kind: 'category', id: c.id, deleted: false, data: c }]);
  data.incomes.push(c);
  return c.id;
}

/** 备注里的金额（两边写法要一样）：€100、€16.97。 */
const noteAmt = (c, home) => ({ EUR: '€', CNY: '¥', USD: '$', GBP: '£' }[home] ?? `${home} `) + (c % 100 ? (c / 100).toFixed(2) : c / 100);
/**
 * 退回的钱用到了哪儿：退还按日期排队，先付本人的分摊，再对应同伴实际还的款，剩下的是待收。
 * backs / uses 都是 { date, name, cents }（uses 已经排好先后）；返回每笔退还的去向文字。
 */
function backUses(backs, uses, home) {
  const q = backs.map((b, i) => ({ i, left: b.cents, out: [] })).sort((a, b) => (backs[a.i].date < backs[b.i].date ? -1 : backs[a.i].date > backs[b.i].date ? 1 : a.i - b.i));
  for (const u of uses) {
    let c = u.cents;
    for (const b of q) { const k = Math.min(c, b.left); if (k > 0) { b.left -= k; c -= k; b.out.push([u.name.replace(/、/g, ' '), k]); } }
  }
  const text = [];
  for (const b of q) {
    const more = b.out.length > 7 ? b.out.splice(6) : [], l = b.out.map(([n, c]) => `${n} ${noteAmt(c, home)}`);
    if (more.length) l.push(`其他 ${more.length} 笔 ${noteAmt(more.reduce((s, x) => s + x[1], 0), home)}`);
    if (b.left > 0) l.push(`待收 ${noteAmt(b.left, home)}`);
    text[b.i] = l.join('、');
  }
  return text;
}
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

/**
 * 同步到行星记账（和 App 的 TripLink.build 同一套规则，改这里要两边一起改）。银行账户里只有真实的收付，其余都走「旅行结算」账户：
 *   本人付的：用行星记账里已有的那一笔；没有的由本人选付款账户，补记一笔支出；别人该还的部分在「旅行结算」记一笔「退还」收入，抵扣这笔支出，备注写明用到了哪儿；
 *   别人付的：本人分摊的部分记一笔支出，从「旅行结算」出；
 *   还款：「旅行结算」和实际收款（付款）的账户之间记一笔转账，到账按实际支付的币种和金额。
 * 「旅行结算」的余额 = 同伴还欠本人的钱，结清后正好归零。每笔都带旅行账本名字的标签，重复同步只更新。
 * only：只处理这些账单（合并重复时只重算已经同步过的，不顺带同步新的）；drop：改记成转账的还款，原来那几笔去掉。
 */
async function pushToLedger(t, mid, to, data, only = null, drop = []) {
  const me = C.session.user, home = data.home, tag = tagOf(t), mine = myItems(t, mid).filter((r) => !only || only.has(r.x.id)), before = t.linked?.[me] ?? [];
  const iids = [...new Set([...t.items.map((x) => x.id), ...before])];
  const old = await txRows([...iids.flatMap((i) => madeIds(t.id, i)), ...mine.map((r) => ownTx(r.x, me, r.paid)).filter(Boolean), ...drop]);
  const alive = (id) => { const r = old.get(id); return r && !r.deleted ? r.data : null; };
  const rows = [], live = new Set(), put = (id, d) => { live.add(id); rows.push({ user_id: me, kind: 'tx', id, deleted: false, data: { ...d, id } }); };
  const accs = new Map((data.all ?? data.accounts ?? []).map((a) => [a.id, a])), curA = (id) => accs.get(id)?.currency || home, each = eachMode(t);
  let backCat = 0;
  const base0 = (keep, own) => ({
    reimburse: 0, excluded: false, fund: '', ...keep, toAccountId: 0, tags: withTag(keep?.tags, tag), createdAt: keep?.createdAt ?? Date.now(),
    ledgerId: keep?.ledgerId ?? to.ledger, project: own.proj || keep?.project || t.name, offsetOf: 0, offsetParts: '',
  });
  const backs = [], shareUse = [], net = {}, flow = (sc, c) => { net[sc] = (net[sc] ?? 0) + c; };
  for (const { x, paid } of mine) {
    const p = await homeParts(t, x, mid, home), own = x.own?.[me] ?? {}, id = linkId(t.id, x.id);
    // 记进行星记账的备注一律用中文（和 App 一样）：同一笔账两边都会同步，语言不同会来回改写
    const lang0 = LANG; LANG = 'zh'; const label = x.title || labelOf(x); LANG = lang0;
    const base = (keep) => base0(keep, own);
    // 关联的账单云端还没有（手机上记的，还没同步上来）：先不记，不然会多出一笔
    const linked = ownTx(x, me, paid);
    if (linked && !old.has(linked)) throw new Error(tr(`「${label}」关联的账单尚未同步，请先同步行星记账。`, `The entry linked to "${label}" has not synced yet. Sync Planet Ledger first.`));
    const mainTx = linked && alive(linked)?.kind === 0 ? linked : 0;
    /** 关联的那笔：带上标签和项目，金额不动。本人付的账户也不动；分摊的钱是结算时抵掉的，没有从银行出，改到「旅行结算」。 */
    const mark = () => {
      const d = alive(mainTx), n = { ...d, tags: withTag(d.tags, tag), project: d.project || own.proj || t.name, accountId: paid ? d.accountId : TRIP_ACC };
      if (n.tags !== d.tags || n.project !== d.project || n.accountId !== d.accountId) rows.push({ user_id: me, kind: 'tx', id: mainTx, deleted: false, data: n });
      return d.amountCents;
    };
    if (!paid) {
      const cents = mainTx ? mark() : p.mine;
      shareUse.push({ date: x.date, name: label, cents }); flow(p.sCur, -cents);
      if (mainTx) continue;
      // 不是主货币的：留着原币金额给人看
      const [cur, orig] = p.sCur !== home ? [p.sCur, p.sMine] : p.xc !== home ? [p.xc, p.raw] : ['', 0], keep = alive(id);
      put(id, { ...base(keep), kind: 0, amountCents: p.mine, categoryId: keep?.categoryId ?? pickCategory(data.cats, x.cat, x.sub), accountId: TRIP_ACC,
        date: epochDayOf(x.date), note: `${label}（${mname(t, x.payer)} 付款，结算时支付）`, currency: cur, origCents: orig });
      continue;
    }
    let main = p.total;
    if (mainTx) main = mark();
    else {
      // 付款账户是别的币种：写那个币种的金额，账户余额才对
      const keep = alive(id), acc = own.acc || (keep?.accountId !== TRIP_ACC && keep?.accountId) || to.account, cA = curA(acc), ac = cA !== home ? cA : p.xc, f = ac !== home;
      const ao = !f ? 0 : ac === p.xc ? x.cents : await toHome(x.cents, p.xc, ac, x.date);
      put(id, { ...base(keep), kind: 0, amountCents: p.total, categoryId: keep?.categoryId ?? pickCategory(data.cats, x.cat, x.sub), accountId: acc,
        date: epochDayOf(x.date), note: `${label}（本人付款）`, currency: f ? ac : '', origCents: ao });
    }
    const back = p.total - p.mine;
    if (back <= 0) continue;
    const bid = backId(t.id, x.id), keep = alive(bid), target = mainTx || id, s = p.sTotal - p.sMine;
    backCat ||= keep?.categoryId ? 0 : await backCategory(data);
    backs.push({ date: x.date, cents: back, label, bid, d: { ...base(keep), kind: 1, amountCents: back, categoryId: keep?.categoryId ?? backCat, accountId: TRIP_ACC, date: epochDayOf(x.date),
      currency: p.sCur !== home ? p.sCur : '', origCents: p.sCur !== home ? s : 0, offsetOf: target, offsetParts: back > main ? `${target}:${main}` : '' } });
    flow(p.sCur, back);
  }
  // 还款：「旅行结算」和实际收款（付款）的账户之间记一笔转账
  const pays = [], all = t.items.filter((x) => x.kind === 'pay' && (x.payer === mid || x.to === mid));
  for (const x of all) {
    const acc = x.own?.[me]?.acc;
    if (!accs.has(acc) || (only && !only.has(x.id))) continue;
    const sc = each ? curOf(t, x) : t.cur, s = each ? x.cents : inBase(t, x), g = gotOf(t, x), inn = x.to === mid, cA = curA(acc);
    if (!s) throw new Error(tr('汇率获取中，请稍后重试。', 'Rates are still loading. Try again shortly.'));
    const h0 = sc === home ? s : curOf(t, x) === home ? x.cents : await toHome(s, sc, home, x.date);
    // 那个账户实际进出多少（它自己的币种）
    const land = g.cur === cA ? g.cents : sc === cA ? s : cA === home ? h0 : await toHome(g.cents, g.cur, cA, x.date);
    pays.push({ x, date: x.date, acc, sc, s, g, inn, cA, h0, land, clear: h0 }); flow(sc, inn ? -h0 : h0);
  }
  // 已经结清、但各笔按当天汇率折算差了一点的：算进最大的那笔还款，「旅行结算」正好归零
  if (!only && pays.length === all.length) {
    const open = new Set(myOpen(t, mid).map(([c]) => c));
    for (const [sc, c] of Object.entries(net)) {
      const p = c && !open.has(sc) ? pays.filter((q) => q.sc === sc).sort((a, b) => b.clear - a.clear)[0] : null, v = p ? p.clear + (p.inn ? c : -c) : 0;
      if (v > 0) p.clear = v;
    }
  }
  const uses = [...shareUse].sort(byDate).concat(pays.filter((p) => p.inn).sort(byDate).map((p) => ({ date: p.date, name: `转入 ${accs.get(p.acc).name}`, cents: p.clear })));
  backUses(backs, uses, home).forEach((v, i) => { const b = backs[i]; put(b.bid, { ...b.d, note: `${b.label}退还：${v}（旅行分摊）` }); });
  for (const { x, acc, sc, s, g, inn, cA, h0, land, clear } of pays) {
    const id = payId(t.id, x.id), d = { ...base0(alive(id), {}), kind: 2, categoryId: 0, project: '', fund: '', date: epochDayOf(x.date) };
    if (inn) put(id, { ...d, accountId: TRIP_ACC, toAccountId: acc, amountCents: clear, currency: sc !== home ? sc : '', origCents: sc !== home ? s : 0, toCents: cA === home && land === clear ? 0 : land, note: `${mname(t, x.payer)} 还款（旅行结算）` });
    else {
      const amt = cA === home ? land : h0;
      put(id, { ...d, accountId: acc, toAccountId: TRIP_ACC, amountCents: amt, currency: cA !== home ? cA : g.cur !== home ? g.cur : '', origCents: cA !== home ? land : g.cur !== home ? g.cents : 0, toCents: clear !== amt ? clear : 0, note: `还款给 ${mname(t, x.to)}（旅行结算）` });
    }
  }
  const ours = new Set(iids.flatMap((i) => madeIds(t.id, i)));
  let removed = 0;
  for (const [id, r] of old) if (ours.has(id) && !live.has(id) && !r.deleted) { rows.push({ user_id: me, kind: 'tx', id, deleted: true, data: {} }); removed++; }
  for (const id of drop) if (alive(id)) rows.push({ user_id: me, kind: 'tx', id, deleted: true, data: alive(id) });
  if (rows.some((r) => !r.deleted && (r.data.accountId === TRIP_ACC || r.data.toAccountId === TRIP_ACC))) await tripAccount(data);
  await putRows(rows);
  t.linked = { ...(t.linked ?? {}), [me]: [...mine.map((r) => r.x.id), ...pays.map((p) => p.x.id)] };
  touch(t);
  return { updated: mine.length, removed };
}
/** 「旅行结算」账户还没有（或删掉了）就建一个，排在最后。 */
async function tripAccount(data) {
  const r = (await api('GET', `/rest/v1/records?select=id,data,deleted&kind=eq.account&id=in.(${TRIP_ACC})`))[0];
  if (r && !r.deleted) return;
  await putRows([{ user_id: C.session.user, kind: 'account', id: TRIP_ACC, deleted: false, data: { id: TRIP_ACC, name: tr('旅行结算', 'Trip settlement'), type: 0, initialCents: 0,
    sortOrder: Math.max(-1, ...(data.all ?? []).map((a) => a.sortOrder ?? 0)) + 1, currency: '', archived: false, checkedAt: 0, icon: '' } }]);
}

/**
 * 在行星记账里找本人付的那些账单、收付的还款（手动记的、银行账单导入的）。
 *   dups  金额一样、日期差三天以内，各配最近的一笔：同步时直接关联（还款改记成转账）
 *   near  没配上的：金额对得上（外币折算差 4% 以内）、日期差十天以内的，留给本人挑
 *   kept  以前同步时补记过的：当时用的账户
 *   gone  关联过、但那一笔已经从行星记账里删掉的
 */
async function findDups(t, mid, data) {
  const me = C.session.user, home = data.home, paid = myItems(t, mid).filter((r) => r.paid).map((r) => r.x), pays = myPays(t, mid), has = new Set(data.accounts.map((a) => a.id));
  const was = await txRows([...paid.flatMap((x) => [linkId(t.id, x.id), ownTx(x, me, true)]), ...pays.map((x) => payId(t.id, x.id))].filter(Boolean));
  const gone = new Set(paid.filter((x) => was.get(ownTx(x, me, true))?.deleted).map((x) => x.id)), dups = [], near = {}, kept = {};
  // 还款已经同步成转账的，不再找
  const need = [...paid.filter((x) => gone.has(x.id) || !ownTx(x, me, true)), ...pays.filter((x) => { const r = was.get(payId(t.id, x.id)); return !r || r.deleted; })];
  if (!need.length) return { dups, near, kept, gone };
  const days = need.map((x) => epochDayOf(x.date)), lo = Math.min(...days) - DUP_WIDE, hi = Math.max(...days) + DUP_WIDE;
  const rows = await api('GET', `/rest/v1/records?select=id,data&kind=eq.tx&deleted=is.false&data-%3Edate=gte.${lo}&data-%3Edate=lte.${hi}&limit=1000`);
  const taken = new Set(S.trips.flatMap((q) => q.items.map((x) => x.own?.[me]?.tx).filter(Boolean))), ours = linkedTest();
  const list = rows.map((r) => ({ ...r.data, id: Number(r.id) })).filter((r) => (r.kind === 0 || r.kind === 1) && r.accountId !== TRIP_ACC && !ours(r) && !taken.has(r.id)), left = [];
  const fit = async (x, max) => {
    const pay = x.kind === 'pay', g = pay ? gotOf(t, x) : { cur: curOf(t, x), cents: x.cents }, acc = pay && x.own?.[me]?.acc, d = epochDayOf(x.date), q = { want: g.cents, cur: g.cur, home: 0 };
    if (max > DUP_DAYS) try { q.home = pay ? await toHome(g.cents, g.cur, home, x.date) : (await homeParts(t, x, mid, home)).total; } catch { /* 汇率还没取到：只按原币比 */ }
    return list.filter((r) => r.kind === (pay && x.to === mid ? 1 : 0) && (!pay || (has.has(r.accountId) && (!acc || acc === r.accountId))) && !taken.has(r.id)
      && !(x.own?.[me]?.not ?? []).includes(r.id) && Math.abs(r.date - d) <= max && dupAmount(q, r, home))
      .sort((a, b) => dupAmount(q, b, home) - dupAmount(q, a, home) || Math.abs(a.date - d) - Math.abs(b.date - d));
  };
  for (const x of need) {
    const r = x.kind === 'pay' ? null : was.get(linkId(t.id, x.id));
    if (r && !r.deleted) kept[x.id] = r.data.accountId;
    const hit = (await fit(x, DUP_DAYS))[0];
    if (hit) { taken.add(hit.id); dups.push({ iid: x.id, tx: hit }); } else left.push(x);
  }
  for (const x of left) { const c = (await fit(x, DUP_WIDE)).slice(0, 4); if (c.length) near[x.id] = c; }
  return { dups, near, kept, gone };
}
const myPays = (t, mid) => t.items.filter((x) => x.kind === 'pay' && (x.payer === mid || x.to === mid));

/** 主账本里没找到的付款、还没选账户的还款：{ x, pay, acc: 选好的账户（0 = 还没选）, tx: 挑中的已有账单 }。 */
function linkNeed(t, m) {
  const me = C.session.user, on = new Set((m.dups ?? []).filter((d) => !m.skip.has(d.iid)).map((d) => d.iid)), has = (id) => (m.data.accounts.some((a) => a.id === id) ? id : 0);
  const row = (x, pay) => { const f = m.fill[x.id]; return { x, pay, tx: f?.tx ?? null, acc: f?.tx ? 0 : has(f?.acc) || has(x.own?.[me]?.acc) || (pay ? 0 : has(m.kept?.[x.id])) }; };
  return [...myItems(t, m.mid).filter(({ x, paid }) => paid && !on.has(x.id) && (m.gone?.has(x.id) || !ownTx(x, me, true))).map(({ x }) => row(x, false)),
    ...myPays(t, m.mid).filter((x) => !on.has(x.id) && (m.fill[x.id] || !(m.data.all ?? m.data.accounts).some((a) => a.id === x.own?.[me]?.acc))).map((x) => row(x, true))];
}
/** 一笔账目在同步窗口里的名字和金额；还款按实际支付的币种。 */
const linkName = (t, m, x) => (x.kind !== 'pay' ? x.title || labelOf(x) : x.to === m.mid ? tr(`${mname(t, x.payer)} 还款`, `Repaid by ${mname(t, x.payer)}`) : tr(`还款给 ${mname(t, x.to)}`, `Repaid to ${mname(t, x.to)}`));
const linkAmt = (t, x) => { const g = x.kind === 'pay' ? gotOf(t, x) : { cur: curOf(t, x), cents: x.cents }; return money(g.cents, g.cur); };

function linkForm(m) {
  const t = trip(), me = m.mid, mine = me ? myItems(t, me) : [], s = me ? mySums(t, me) : null, open = me ? myOpen(t, me) : [], d = m.data;
  const members = `<div><span class="lbl">${tr('本人', 'Me')}</span><div class="chips">${t.members.map((p) => `<button class="chip ${me === p.id ? 'on' : ''}" data-act="link-me" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}</div></div>`;
  const line = (k, v, cls = '') => `<div class="between"><span class="muted">${k}</span><b class="num ${cls}">${v}</b></div>`;
  const dups = (m.dups ?? []).map(({ iid, tx }) => {
    const x = t.items.find((y) => y.id === iid), on = !m.skip.has(iid);
    return x ? `<button class="chip ${on ? 'on' : ''}" data-act="link-dup" data-v="${h(iid)}" aria-pressed="${on}">${on ? '✓ ' : ''}${h(linkName(t, m, x))} ${linkAmt(t, x)}</button>` : '';
  }).join('');
  const swap = (m.dups ?? []).some(({ iid }) => !m.skip.has(iid) && t.items.find((y) => y.id === iid)?.kind === 'pay');
  const need = d && me && m.dups ? linkNeed(t, m) : [], todo = need.filter((q) => !q.acc && !q.tx).length;
  const fx = (x, a) => a && x.kind === 'pay' && (a.currency || d.home) !== gotOf(t, x).cur;
  const fill = need.length ? `<div class="fill"><div class="between"><span class="lbl">${tr('主账本中未找到，请选择收付账户', 'Not in your ledger. Choose the account used')}</span>${need.filter((q) => !q.pay).length > 1 ? `<button class="chip sm" data-act="link-fill" data-v="">${tr('统一设置', 'Set all')}</button>` : ''}</div>
    ${need.map(({ x, acc, tx }) => { const a = d.accounts.find((q) => q.id === acc), n = m.near?.[x.id]?.length; return `<div class="fill-row"><span class="names"><span class="push-note">${h(linkName(t, m, x))}</span><small class="muted">${x.date.slice(5)}${n && !tx && !a ? tr(` · ${n} 笔相近账单`, ` · ${n} similar`) : ''}</small></span><b class="num">${linkAmt(t, x)}</b>
      <button class="chip ${a || tx ? 'on' : ''}" data-act="link-fill" data-v="${h(x.id)}">${a ? h(a.name) : tx ? tr('✓ 已关联', '✓ Linked') : tr('选择账户', 'Choose')}</button></div>${fx(x, a) ? `<small class="muted fill-fx">${tr('按当日汇率折算；实收金额可在还款记录中修改。', 'Converted at that day\'s rate; edit the repayment to set the actual amount.')}</small>` : ''}`; }).join('')}</div>` : '';
  const body = !d ? `<p class="muted">${m.error ? `<span class="out">${h(m.error)}</span>` : tr('正在读取行星记账数据…', 'Loading Planet Ledger data…')}</p>` : `
    <label class="f">${tr('记入账本', 'Ledger')}<select data-f="ledger">${d.ledgers.map((l) => `<option value="${l.id}" ${+m.ledger === l.id ? 'selected' : ''}>${h(l.name)}</option>`).join('')}</select></label>
    ${dups ? `<div><span class="lbl">${tr('主账本中已找到，直接关联', 'Found in your ledger, will be linked')}</span><div class="chips">${dups}</div>${swap ? `<p class="muted small" style="margin:6px 0 0">${tr('还款将改记为转账，账户与金额不变。', 'Repayments become transfers; account and amount stay the same.')}</p>` : ''}</div>` : ''}
    ${fill}
    <div class="link-sum">${me ? line(tr('本人付款', 'You paid'), money(s.paid, t.cur)) + line(tr('退回', 'Paid back to you'), money(s.back, t.cur, true), s.back ? 'in' : '')
      + line(tr('抵付本人分摊', 'Covers your shares'), money(-s.others, t.cur), s.others ? 'out' : '') + line(tr('本人实际支出', 'Your actual cost'), money(s.net, t.cur))
      : `<span class="amber">${tr('请先选择本人。', 'Choose yourself first.')}</span>`}</div>
    ${open.length ? `<p class="amber small" style="margin:0">${tr(`尚有 ${open.map(([c, v]) => `${money(Math.abs(v), c)} ${v > 0 ? '未收到' : '未支付'}`).join('，')}，留在「旅行结算」账户。`, `${open.map(([c, v]) => `${money(Math.abs(v), c)} ${v > 0 ? 'not received' : 'not paid'}`).join(', ')} yet; it stays in the "Trip settlement" account.`)}</p>` : ''}
    ${m.error ? `<p class="out small" style="margin:0">${h(m.error)}</p>` : ''}
    <p class="muted small" style="margin:0">${tr(`退回与分摊记入「旅行结算」账户，银行账户只记实际收付。自动添加标签「${h(tagOf(t))}」，重复同步只更新。`, `Paybacks and shares go to the "Trip settlement" account; bank accounts only show real payments. Tagged "${h(tagOf(t))}". Syncing again only updates.`)}</p>`;
  return `${head(tr('同步到行星记账', 'Sync to Planet Ledger'))}${members}${body}
    <div class="err" id="err"></div>
    <div class="acts"><button class="btn" data-act="close">${tr('取消', 'Cancel')}</button><button class="btn primary" data-act="link-go" ${d && me && mine.length && m.dups && !todo ? '' : 'disabled'}>${todo ? tr(`还有 ${todo} 笔未选`, `${todo} to choose`) : tr('同步', 'Sync')}</button></div>`;
}

/** 选好本人之后：找行星记账里已有的账单。 */
async function linkLook(m) {
  const t = trip(), mid = m.mid;
  if (!mid || !m.data) return;
  m.dups = null; m.skip = new Set(); m.fill = {};
  let found;
  try { found = await findDups(t, mid, m.data); } catch (e) { if (S.m === m && m.mid === mid) { m.error = e.message; render(); } return; }
  if (S.m !== m || m.mid !== mid) return;
  Object.assign(m, found);
  render();
}

async function openLink(t) {
  const m = S.m = { type: 'link', mid: t.members.find(isMe)?.id ?? null, data: null, dups: null, skip: new Set(), fill: {} };
  render();
  try {
    const d = await loadLedgerData();
    if (S.m !== m) return;
    const pref = ls.get('trip.linkTo', {});
    m.data = d;
    m.ledger = d.ledgers.some((l) => l.id === pref.ledger) ? pref.ledger : (ls.get('hl.ledger', 0) || d.ledgers[0].id);
    const homeAcc = d.accounts.filter((a) => !a.currency || a.currency === d.home);
    m.account = (homeAcc[0] ?? d.accounts[0])?.id ?? 0;
  } catch (e) { m.error = e.message; }
  if (S.m === m) { render(); await linkLook(m); }
}

/** 给没找到的付款选账户，或者挑一笔已有的账单；iid 为空：给所有还没关联的统一选。 */
async function linkFill(t, m, iid) {
  const near = m.near?.[iid] ?? [], q = linkNeed(t, m).find((y) => y.x.id === iid), home = m.data.home;
  const x = q?.x, v = await pick({ title: x?.kind === 'pay' && x.to === m.mid ? tr('收款账户', 'Received in') : tr('付款账户', 'Paid from'), grid: true, none: null, cur: q?.acc || '', items: [
    ...near.map((r) => ({ v: `tx${r.id}`, label: `${tr('关联', 'Link')} · ${h(noteFor(r.note) || m.data.cats.find((c) => c.id === r.categoryId)?.name || '')} <small class="muted">${new Date(r.date * 864e5).toISOString().slice(5, 10)} ${r.currency && r.origCents > 0 ? money(r.origCents, r.currency) : money(r.amountCents, home)}</small>`, lead: tileOf('wallet') })),
    ...m.data.accounts.map((a) => ({ v: a.id, label: h(a.name) + (a.currency ? ` <small class="muted">${h(a.currency)}</small>` : ''), lead: accTile(a) }))] });
  if (v === undefined || v === '' || S.m !== m) return;
  const tx = near.find((r) => `tx${r.id}` === String(v));
  for (const y of iid ? [iid] : linkNeed(t, m).filter((y) => !y.tx && !y.pay).map((y) => y.x.id)) m.fill[y] = tx ? { tx } : { acc: Number(v) };
  // 一笔已有账单只能关联一次
  if (tx) for (const k of Object.keys(m.fill)) if (k !== iid && m.fill[k].tx?.id === tx.id) delete m.fill[k];
  render();
}

/** 还款照主账本里单独记的那笔补全：进了（出自）哪个账户、实际多少。 */
function payFrom(t, x, tx, home) {
  const me = C.session.user, o = x.own?.[me] ?? {}, g = tx.currency && tx.origCents > 0 ? { cur: tx.currency, cents: tx.origCents } : { cur: home, cents: tx.amountCents };
  if (!o.acc && tx.accountId) x.own = { ...(x.own ?? {}), [me]: { ...o, acc: tx.accountId } };
  if (x.got || g.cur === curOf(t, x)) return false;
  x.got = g;
  return true;
}
async function runLink(t, el) {
  const m = S.m, me = C.session.user, need = linkNeed(t, m);
  if (need.some((q) => !q.acc && !q.tx)) return;
  if (!t.members.find(isMe) || t.members.find(isMe).id !== m.mid) claimMember(t.id, mname(t, m.mid), t.members.find((p) => p.id === m.mid)?.planet);
  el.disabled = true; el.textContent = tr('正在同步…', 'Syncing…');
  try {
    const drop = [], set = (x, n) => { x.own = { ...(x.own ?? {}), [me]: { ...(x.own?.[me] ?? {}), ...n } }; touch(t, x.id); };
    // 还款在主账本里已经记过的：收付账户和实际金额照那一笔，改记成转账
    const swap = (x, tx) => { payFrom(t, x, tx, m.data.home); touch(t, x.id); drop.push(tx.id); };
    for (const { iid, tx } of m.dups ?? []) {
      const x = t.items.find((y) => y.id === iid);
      if (x && !m.skip.has(iid)) { if (x.kind === 'pay') swap(x, tx); else set(x, { tx: tx.id, part: undefined }); }
    }
    for (const { x, pay, acc, tx } of need) {
      const o = x.own?.[me] ?? {};
      if (pay) { if (tx) swap(x, tx); else if (o.acc !== acc) set(x, { acc }); continue; }
      const n = tx ? { tx: tx.id, part: undefined } : { tx: undefined, part: undefined, acc };
      if (n.tx !== o.tx || (!tx && acc !== o.acc)) set(x, n);
    }
    const r = await pushToLedger(t, m.mid, { ledger: +m.ledger, account: +m.account }, m.data, null, drop);
    ls.set('trip.linkTo', { ledger: +m.ledger, account: +m.account });
    S.m = null; render();
    toast(tr(`已同步 ${r.updated} 笔至行星记账${r.removed ? `，移除 ${r.removed} 笔` : ''}`, `Synced ${r.updated} to Planet Ledger${r.removed ? `, removed ${r.removed}` : ''}`));
  } catch (e) { el.disabled = false; el.textContent = tr('同步', 'Sync'); err(e.message); }
}
/** 记完还款：本人的账都清了，或者这笔选了账户、以前同步过，就问一句要不要同步到行星记账。 */
async function offerLink(t, x) {
  const m = t.members.find(isMe), me = C.session?.user;
  if (!me || !m || !myItems(t, m.id).length) return;
  const open = myOpen(t, m.id).length > 0, mine = x && (x.payer === m.id || x.to === m.id) && (x.own?.[me]?.acc || t.linked?.[me]?.length);
  if (open && !mine) return;
  if (await ask({ title: open ? tr('还款已记录', 'Repayment recorded') : tr('账已结清', 'All settled'), text: tr('是否将本人的收支同步到行星记账？', 'Sync your share to Planet Ledger?'), ok: tr('去同步', 'Sync'), cancel: tr('暂不', 'Not now') }) && trip() === t) openLink(t);
}

// ---------------------------------------------------------------- 从行星记账传一笔过来（账单详情页、多选里的「记入旅行账本」，网址 ?m=push&tx=编号，几笔用逗号隔开）

const CAT_SKIP = ['旅行', '旅游', '其他'];
/** 行星记账的分类 → 旅行记账的分类：先按子分类、大类的名字对，再看备注里的关键词。 */
function catFromLedger(cats, id, note) {
  const c = cats.find((x) => x.id === id), names = [c?.name, cats.find((x) => x.id === c?.parentId)?.name].filter((n) => n && !CAT_SKIP.includes(n)), g = guessCat(note);
  for (const n of names) for (const [sub, list] of Object.entries(SUB_MATCH)) if (list[0] === n) return { cat: CATS.find((q) => q.s.some((s) => s.k === sub)).k, sub };
  for (const n of names) for (const [k, list] of Object.entries(CAT_MATCH)) if (list.includes(n)) return { cat: k, sub: g?.cat === k ? g.sub : null };
  for (const n of names) { const q = guessCat(n); if (q) return q; }
  return g ?? { cat: 'other', sub: null };
}
const noteFor = (s) => String(s ?? '').replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/g, '').split('\n')[0].trim().slice(0, 40);

/** 这笔行星记账账单对应的旅行账单：传过去的、关联的，或者它本来就是旅行账同步进来的。 */
function pushedItem(id) {
  const me = C.session.user;
  for (const t of S.trips) {
    const x = t.items.find((y) => y.own?.[me]?.tx === id || (id >= LINK_BASE && madeIds(t.id, y.id).includes(id)));
    if (x) return { t, x };
  }
  return null;
}
async function openPush(q) {
  const ids = [...new Set(String(q).split(',').map(Number).filter((n) => n > 0))], id = ids[0];
  if (!id) return render();
  if (ids.length > 1) return openPushMany(ids);
  // 已经传过的：直接打开那一笔
  const opened = () => {
    const p = pushedItem(id);
    if (!p) return false;
    S.tid = p.t.id; S.tab = 'bills'; S.m = { type: 'detail', id: p.x.id }; render(); toast(tr(`该账单已在「${p.t.name}」中`, `Already in "${p.t.name}"`));
    return true;
  };
  if (opened()) return;
  const m = S.m = { type: 'push', tx: null };
  render();
  try {
    const [rows, d] = [await txRows([id]), await ledgerInfo()], r = rows.get(id);
    if (!r || r.deleted) throw new Error(tr('未找到该账单，请待行星记账同步后重试。', 'Entry not found. Let Planet Ledger finish syncing, then try again.'));
    m.tx = { ...r.data, id }; m.data = d;
  } catch (e) { m.error = e.message; }
  if (S.m === m && !opened()) render();
}
/** 多选传过来的几笔：已经在旅行账本里的跳过，其余的一起选账本、选分摊成员。 */
async function openPushMany(ids) {
  const m = S.m = { type: 'push', tx: null, txs: null };
  render();
  try {
    const rows = await txRows(ids), d = await ledgerInfo(), ours = linkedTest();
    const all = ids.map((id) => rows.get(id)).filter((r) => r && !r.deleted).map((r) => ({ ...r.data, id: Number(r.id) }));
    const list = all.filter((x) => x.kind === 0 && x.amountCents > 0 && !ours(x) && !pushedItem(x.id));
    if (!all.length) throw new Error(tr('未找到所选账单，请待行星记账同步后重试。', 'Entries not found. Let Planet Ledger finish syncing, then try again.'));
    if (!list.length) { if (S.m === m) { S.m = null; render(); toast(tr('所选账单均已在旅行账本中', 'These are already in your trips')); } return; }
    m.txs = list.sort((a, b) => a.date - b.date || a.id - b.id); m.skip = ids.length - list.length; m.data = d;
  } catch (e) { m.error = e.message; }
  if (S.m === m) render();
}
function pushForm(m) {
  const x = m.tx, list = [...S.trips].sort((a, b) => b.updated - a.updated);
  const many = m.txs, to = many && m.tid ? S.trips.find((t) => t.id === m.tid) : null;
  const row = (t, act) => `<button class="ed-opt" data-act="${act}" data-v="${t.id}">${planetSvg(t.planet, { px: 30, spin: false })}<span>${h(t.name)}</span><small class="muted">${tr(`${t.members.length} 人`, nEn(t.members.length, 'person', 'people'))}</small><span class="go">›</span></button>`;
  const sum = many ? `<div class="between"><span>${tr(`${many.length} 笔`, nEn(many.length, 'entry', 'entries'))}${m.skip ? `<small class="muted">${tr(` · 跳过 ${m.skip} 笔`, ` · ${m.skip} skipped`)}</small>` : ''}</span><b class="num">${money(many.reduce((s, q) => s + q.amountCents, 0), m.data.home)}</b></div>` : '';
  if (to) return `${head(tr('记入旅行账本', 'Add to a trip'))}${sum}
    <div class="push-list">${row(to, 'push-back')}</div>
    <div><span class="lbl">${tr('分摊成员', 'Split among')}</span><div class="chips">${to.members.map((p) => `<button class="chip ${m.parts.includes(p.id) ? 'on' : ''}" data-act="part" data-v="${p.id}">${avatar(to, p.id)}${h(p.name)}</button>`).join('')}</div></div>
    ${m.same.length ? `<div><span class="lbl">${tr('账本中已有，直接关联', 'Already in this trip, will be linked')}</span><div class="chips">${m.same.map((d, i) => { const x = to.items.find((y) => y.id === d.iid); return x ? `<button class="chip ${d.on ? 'on' : ''}" data-act="push-same" data-v="${i}" aria-pressed="${d.on}">${d.on ? '✓ ' : ''}${h(x.title || labelOf(x))} ${money(x.cents, curOf(to, x))}</button>` : ''; }).join('')}</div></div>` : ''}
    <div class="err" id="err"></div>
    <div class="acts"><button class="btn" data-act="push-back">${tr('上一步', 'Back')}</button><button class="btn primary" data-act="push-many" ${m.busy ? 'disabled' : ''}>${m.busy ? tr('正在记入…', 'Adding…') : tr(`记入 ${many.length} 笔`, `Add ${many.length}`)}</button></div>`;
  if (many) return `${head(tr('记入旅行账本', 'Add to a trip'))}${sum}
    <div class="push-list">${list.map((t) => row(t, 'push-to')).join('')}</div>
    <button class="btn" data-act="push-new">${tr('＋ 新建账本', '＋ New trip')}</button>`;
  return `${head(tr('记入旅行账本', 'Add to a trip'))}
    ${!x ? `<p class="${m.error ? 'out' : 'muted'}">${m.error ? h(m.error) : tr('正在读取账单…', 'Loading…')}</p>` : `
    <div class="between"><span class="push-note">${h(noteFor(x.note) || m.data.cats.find((c) => c.id === x.categoryId)?.name || tr('支出', 'Expense'))}</span><b class="num">${x.currency && x.origCents > 0 ? money(x.origCents, x.currency) : money(x.amountCents, m.data.home)}</b></div>
    <div class="push-list">${list.map((t) => row(t, 'push-to')).join('')}</div>
    <button class="btn" data-act="push-new">${tr('＋ 新建账本', '＋ New trip')}</button>`}`;
}
/** 要记入的账单里，这本旅行账本已经有的（本人付的、还没关联，金额一样、日期差三天以内）：合并，不再多记一笔。 */
function pushSame(t, txs, home) {
  const me = C.session.user, mid = t.members.find(isMe)?.id;
  if (!mid) return [];
  const items = myItems(t, mid).filter((r) => r.paid && !ownTx(r.x, me, true)).map(({ x }) => ({ x, role: 'paid', want: x.cents, cur: curOf(t, x), home: 0 }));
  return dupMatch(items, txs, mid, me, home).filter((d) => d.on);
}
/** 传一笔：账本里已经有一样的，先问是不是同一笔。 */
async function pushOne(t, tx, data) {
  const m = S.m, d = pushSame(t, [tx], data.home)[0], x = d && t.items.find((y) => y.id === d.iid);
  if (!x) { startPush(t, tx, data); return render(); }
  const same = await ask({ title: tr('可能是同一笔', 'Possibly the same'), text: tr(`「${t.name}」中已有「${x.title || labelOf(x)}」${md(x.date)} ${money(x.cents, curOf(t, x))}，是否关联？`, `"${t.name}" already has "${x.title || labelOf(x)}", ${md(x.date)}, ${money(x.cents, curOf(t, x))}. Link them?`), ok: tr('关联', 'Link'), cancel: tr('单独记入', 'Add separately') });
  if (S.m !== m) return;
  if (!same) { startPush(t, tx, data); return render(); }
  try {
    await mergeDups(t, t.members.find(isMe).id, [d], data);
    S.tid = t.id; S.tab = 'bills'; S.m = null; render(); toast(tr('已关联 1 笔', 'Linked 1'));
  } catch (e) { toast(e.message); }
}
/** 几笔一起记：选好账本后再选分摊成员。 */
function pickPush(t, m) {
  S.push = null; S.tid = t.id; S.tab = 'bills'; S.sel = null;
  S.m = { ...m, type: 'push', tid: t.id, parts: t.members.map((p) => p.id), error: '', same: pushSame(t, m.txs, m.data.home) };
}
async function pushMany(m) {
  const me = C.session.user, tid = m.tid, t = S.trips.find((x) => x.id === tid);
  if (m.busy || !t) return;
  if (!m.parts.length) return err(tr('请至少选择一位分摊成员。', 'Select at least one person to split with.'));
  m.busy = true; render();
  try {
    const payer = t.members.find(isMe)?.id ?? t.members[0]?.id, parts = t.members.map((p) => p.id).filter((id) => m.parts.includes(id)), now = Date.now(), out = [], used = new Set(t.items.map((x) => x.id));
    // 连着生成的编号万一撞上就重来，不然后一笔会盖掉前一笔
    const freshId = () => { let id; do id = uid(); while (used.has(id)); used.add(id); return id; };
    const same = m.same.filter((d) => d.on), linked = new Set(same.map((d) => d.tx.id));
    for (const [i, tx] of m.txs.filter((q) => !linked.has(q.id)).entries()) {
      const f = tx.currency && tx.origCents > 0, cur = f ? tx.currency : m.data.home, date = new Date(tx.date * 864e5).toISOString().slice(0, 10), { cat, sub } = catFromLedger(m.data.cats, tx.categoryId, tx.note);
      const x = { id: freshId(), kind: 'exp', title: noteFor(tx.note), cat, ...(sub ? { sub } : {}), payer, date, mode: 'eq', parts: [...parts] };
      if (cur !== t.cur) {
        const rate = await rateOn(cur, t.cur, date);
        if (!(rate > 0)) throw new Error(tr(`暂无 ${cur} 汇率，无法折算。`, `No ${cur} rate available, cannot convert.`));
        Object.assign(x, { cur, rate, rateBase: t.cur });
      }
      x.own = { [me]: { ...(tx.accountId ? { acc: tx.accountId } : {}), tx: tx.id, ...(tx.project ? { proj: tx.project } : {}) } };
      x.cents = f ? tx.origCents : tx.amountCents; x.ts = now + i;
      out.push(x);
    }
    if (same.length) await mergeDups(t, payer, same, m.data);
    const to = S.trips.find((x) => x.id === tid);
    if (!to) throw new Error(tr('该账本已不存在。', 'This trip no longer exists.'));
    // 等汇率的时候别处可能已经记过了
    const add = out.filter((x) => !pushedItem(x.own[me].tx));
    to.items.push(...add);
    for (const x of add) touch(to, x.id);
    if (S.m === m) S.m = null;
    render();
    toast(tr(`已记入 ${add.length} 笔${same.length ? `，关联 ${same.length} 笔` : ''}`, `Added ${add.length}${same.length ? `, linked ${same.length}` : ''}`));
    tagTxs(add.map((x) => x.own[me].tx), to).catch(() => {});
  } catch (e) { m.busy = false; if (S.m === m) { render(); err(e.message); } }
}
/** 选好旅行账本：打开「记一笔」，金额、币种、日期、分类、支付账户都填好，只剩选谁分摊。 */
function startPush(t, tx, data) {
  S.push = null; S.tid = t.id; S.tab = 'bills'; S.sel = null;
  openExp();
  const f = tx.currency && tx.origCents > 0;
  Object.assign(S.m, { amount: ((f ? tx.origCents : tx.amountCents) / 100).toFixed(2), cur: f ? tx.currency : data.home, title: noteFor(tx.note), ...catFromLedger(data.cats, tx.categoryId, tx.note), manualCat: true,
    date: new Date(tx.date * 864e5).toISOString().slice(0, 10), rate: '', push: tx.id });
  setOwn(S.m, { acc: tx.accountId, tx: tx.id, proj: tx.project || null });
  if (S.m.cur !== t.cur) fetchRate(S.m);
}
/** 传过去的那笔账单在行星记账里也带上旅行账本的标签。 */
async function tagTxs(ids, t) {
  const rows = [];
  for (const [id, r] of ids.length ? await txRows(ids) : []) {
    const tags = withTag(r.data?.tags, tagOf(t));
    if (!r.deleted && tags !== r.data.tags) rows.push({ user_id: C.session.user, kind: 'tx', id, deleted: false, data: { ...r.data, tags } });
  }
  if (rows.length) await putRows(rows);
}
const tagTx = (id, t) => tagTxs([id], t);

async function ledgerInfo() {
  if (C.ledgerInfo && Date.now() - C.ledgerInfo.at < 300000) return C.ledgerInfo;
  C.ledgerInfo = { ...(await loadLedgerData()), at: Date.now() };
  return C.ledgerInfo;
}
async function addProject(name) {
  const d = await ledgerInfo();
  if (d.projects.includes(name)) return;
  d.projects = [...d.projects, name];
  await api('POST', '/rest/v1/records?on_conflict=user_id,kind,id', [{ user_id: C.session.user, kind: 'setting', id: 6, deleted: false, data: { id: 6, key: 'projects', value: d.projects } }], { prefer: 'resolution=merge-duplicates,return=minimal' });
}
const tileOf = (key) => { const d = ICONS[key] ?? ICONS.tag; return `<span class="tile" style="background:${d.c}"><svg viewBox="0 0 24 24"><path d="${d.d}"/></svg></span>`; };
for (const [k, c] of [['red', '#F2545B'], ['orange', '#FF8A3D'], ['amber', '#F2B01E'], ['green', '#3DBA6F'], ['teal', '#1FB5A8'], ['blue', '#3AA0F0'], ['purple', '#9B6CF0'], ['gray', '#6B7488']]) if (ICONS.bank) ICONS['bank_' + k] = { c, d: ICONS.bank.d };
function accTile(a) {
  if (a?.icon && ICONS[a.icon]) return tileOf(a.icon);
  const n = (a?.name ?? '').toLowerCase(), words = new Set(n.split(/[^a-z0-9]+/));
  const hit = (keys) => keys.some((k) => (k.length <= 3 && /^[\x00-\x7f]+$/.test(k) ? words.has(k) : n.includes(k)));
  const img = typeof BRANDS !== 'undefined' && BRANDS.find(([keys]) => hit(keys));
  if (img) return `<span class="tile"><img src="../logos/${img[1]}.png" alt=""></span>`;
  return tileOf(!a ? 'wallet' : n.includes('押金') ? 'key' : n.includes('借') ? 'people' : (n.includes('现金') || n.includes('cash')) ? 'coins' : ['bank', 'chart', 'card', 'wallet'][a.type] ?? 'wallet');
}
function pick({ title, items, cur, grid = false, allowNew = false, none = tr('（不填）', '(None)') }) {
  return new Promise((res) => {
    const box = document.createElement('div');
    box.className = 'modal ui-confirm tp-pick' + (grid ? ' accs' : '');
    const opt = (v, label, lead = '') => `<button class="ed-opt ${String(cur ?? '') === String(v) ? 'on' : ''}" data-v="${h(v)}">${lead}<span>${label}</span></button>`;
    box.innerHTML = `<div class="card grid"><div class="between"><b style="font-size:17px">${h(title)}</b><button class="x" data-x="1" aria-label="${tr('关闭', 'Close')}">✕</button></div>
      <div class="ed-opts">${none === null ? '' : opt('', none)}${items.map((it) => opt(it.v, it.label, it.lead ?? '')).join('')}</div>
      ${allowNew ? `<div class="ed-new"><input placeholder="${tr('新建', 'New')}" enterkeyhint="done" autocomplete="off" maxlength="30"><button class="btn" data-new="1">${tr('添加', 'Add')}</button></div>` : ''}
      ${items.length ? '' : `<p class="muted small" style="margin:0">${tr('行星记账中暂无可选项。', 'Nothing to choose from in Planet Ledger yet.')}</p>`}</div>`;
    const close = (v) => { box.remove(); res(v); };
    box.addEventListener('click', (e) => {
      if (e.target === box || e.target.closest('[data-x]')) return close(undefined);
      if (e.target.closest('[data-new]')) { const v = box.querySelector('.ed-new input').value.trim(); if (v) close({ added: v }); return; }
      const b = e.target.closest('.ed-opt'); if (b) close(b.dataset.v);
    });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.ed-new input')) { e.preventDefault(); box.querySelector('[data-new]').click(); } });
    document.body.appendChild(box);
  });
}
