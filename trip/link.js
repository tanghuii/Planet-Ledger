'use strict';

const CAT_MATCH = {
  food: ['餐饮', '美食', '吃饭', '饮食'], move: ['交通', '出行', '旅行', '旅游'], stay: ['住宿', '酒店', '旅行', '旅游'],
  fun: ['门票', '娱乐', '休闲', '旅行', '旅游'], shop: ['购物'], other: ['旅行', '旅游', '其他'],
};
const LINK_BASE = 8e15;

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
  const accounts = by('account').filter((a) => !a.archived).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id);
  const cats = by('category').filter((c) => !c.isIncome);
  const incomes = by('category').filter((c) => c.isIncome);
  const pv = by('setting').find((s) => s.key === 'projects')?.value;
  const projects = Array.isArray(pv) ? pv.filter((x) => typeof x === 'string' && x) : [];
  return { home, ledgers: ledgers.length ? ledgers : [{ id: 1, name: tr('默认账本', 'Default ledger') }], accounts, cats, incomes, projects };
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

/**
 * 同步到行星记账（和 App 的 pushToLedger 同一套规则，改这里要两边一起改）：
 *   本人付的：全额记一笔支出（已经在行星记账里记过的就用那一笔），别人该还的部分记一笔「退还」收入，抵扣这笔支出；
 *   别人付的：本人分摊的部分记一笔支出，从结算账户出。
 * 结算账户的净变化 = 退还 − 应付 = 实际收到（付出）的结算款。
 *   还款时选了别的账户：在结算账户和那个账户之间记一笔转账，到账按实际支付的币种和金额；
 *   还款就进结算账户、但付的是那个账户的币种（如用人民币还欧元）：退还和分摊按实际付的比例折成那个币种，余额正好是实收。
 * 每笔都带旅行账本名字的标签，重复同步只更新。
 * only：只处理这些账单（合并重复时只重算已经同步过的，不顺带同步新的）。
 */
async function pushToLedger(t, mid, to, data, only = null) {
  const me = C.session.user, home = data.home, tag = tagOf(t), mine = myItems(t, mid).filter((r) => !only || only.has(r.x.id)), before = t.linked?.[me] ?? [];
  const iids = [...new Set([...t.items.map((x) => x.id), ...before])];
  const old = await txRows([...iids.flatMap((i) => madeIds(t.id, i)), ...mine.map((r) => ownTx(r.x, me, r.paid)).filter(Boolean)]);
  const alive = (id) => { const r = old.get(id); return r && !r.deleted ? r.data : null; };
  const myPays = t.items.filter((x) => x.kind === 'pay' && (x.payer === mid || x.to === mid)), pays = myPays.map((x) => x.date).sort();
  const rows = [], live = new Set(), put = (id, d) => { live.add(id); rows.push({ user_id: me, kind: 'tx', id, deleted: false, data: { ...d, id } }); };
  const curA = new Map((data.accounts ?? []).map((a) => [a.id, a.currency || home])), sCurA = curA.get(to.settle) ?? home, each = eachMode(t);
  const accOf = (x) => { const a = x.own?.[me]?.acc; return a && curA.has(a) ? a : to.settle; };
  // 结算账户里每个结算币种的实付比例：[实付合计, 抵销合计]，以及已经分出去多少（逐笔累计取整，合计一分不差）
  const real = {}, cum = {};
  if (sCurA !== home) for (const x of myPays) {
    const g = gotOf(t, x), sc = each ? curOf(t, x) : t.cur;
    if (accOf(x) !== to.settle || g.cur !== sCurA || sc === sCurA) continue;
    const r = real[sc] ??= [0, 0];
    r[0] += g.cents; r[1] += each ? x.cents : inBase(t, x);
  }
  /** 结算账户进出 s（结算币种，进为正）：账单上写的 [币种, 原币金额]。 */
  const inSettle = (sc, s) => {
    const r = real[sc];
    if (!r?.[1]) return sc !== home ? [sc, Math.abs(s)] : null;
    const a = cum[sc] ?? 0, b = cum[sc] = a + s, at = (v) => Math.round(v * r[0] / r[1]);
    return [sCurA, Math.abs(at(b) - at(a))];
  };
  let backCat = 0;
  const base0 = (keep, own) => ({
    reimburse: 0, excluded: false, fund: '', ...keep, toAccountId: 0, tags: withTag(keep?.tags, tag), createdAt: keep?.createdAt ?? Date.now(),
    ledgerId: keep?.ledgerId ?? to.ledger, project: own.proj || keep?.project || t.name, offsetOf: 0, offsetParts: '',
  });
  for (const { x, paid } of mine) {
    const p = await homeParts(t, x, mid, home), own = x.own?.[me] ?? {}, id = linkId(t.id, x.id);
    // 记进行星记账的备注一律用中文（和 App 一样）：同一笔账两边都会同步，语言不同会来回改写
    const lang0 = LANG; LANG = 'zh'; const label = x.title || labelOf(x); LANG = lang0;
    const base = (keep) => base0(keep, own);
    // 关联的账单云端还没有（手机上记的，还没同步上来）：先不记，不然会多出一笔
    const linked = ownTx(x, me, paid);
    if (linked && !old.has(linked)) throw new Error(tr(`「${label}」关联的账单尚未同步，请先同步行星记账。`, `The entry linked to "${label}" has not synced yet. Sync Planet Ledger first.`));
    const mainTx = linked && alive(linked)?.kind === 0 ? linked : 0;
    /** 关联的那笔：金额、账户都不动，只带上标签和项目。 */
    const mark = () => {
      const d = alive(mainTx), n = { ...d, tags: withTag(d.tags, tag), project: d.project || own.proj || t.name };
      if (n.tags !== d.tags || n.project !== d.project) rows.push({ user_id: me, kind: 'tx', id: mainTx, deleted: false, data: n });
      return d.amountCents;
    };
    if (!paid) {
      if (mainTx) { mark(); continue; }
      // 折算过币种的：账户按结算的币种扣；结算币种就是主货币时，留着原币金额给人看
      const [cur, orig] = inSettle(p.sCur, -p.sMine) ?? (p.xc !== home ? [p.xc, p.raw] : ['', 0]), keep = alive(id);
      put(id, { ...base(keep), kind: 0, amountCents: p.mine, categoryId: keep?.categoryId ?? pickCategory(data.cats, x.cat, x.sub), accountId: to.settle,
        date: epochDayOf(x.date), note: `${label}（${mname(t, x.payer)} 付款，结算时支付）`, currency: cur, origCents: orig });
      continue;
    }
    let main = p.total;
    if (mainTx) main = mark();
    else {
      const keep = alive(id), f = p.xc !== home;
      put(id, { ...base(keep), kind: 0, amountCents: p.total, categoryId: keep?.categoryId ?? pickCategory(data.cats, x.cat, x.sub), accountId: own.acc || keep?.accountId || to.account,
        date: epochDayOf(x.date), note: `${label}（本人付款）`, currency: f ? p.xc : '', origCents: f ? x.cents : 0 });
    }
    const back = p.total - p.mine;
    if (back <= 0) continue;
    const bid = backId(t.id, x.id), keep = alive(bid), target = mainTx || id, [cur, orig] = inSettle(p.sCur, p.sTotal - p.sMine) ?? ['', 0];
    backCat ||= keep?.categoryId ? 0 : await backCategory(data);
    put(bid, { ...base(keep), kind: 1, amountCents: back, categoryId: keep?.categoryId ?? backCat, accountId: to.settle, date: pays.length ? epochDayOf(pays.at(-1)) : keep?.date ?? epochDayOf(today()),
      note: `${label}退还（旅行分摊）`, currency: cur, origCents: orig,
      offsetOf: target, offsetParts: back > main ? `${target}:${main}` : '' });
  }
  // 还款进了（出自）别的账户：和结算账户之间记一笔转账
  const moved = [];
  for (const x of myPays) {
    const acc = accOf(x);
    if (acc === to.settle || (only && !only.has(x.id))) continue;
    const sc = each ? curOf(t, x) : t.cur, s = each ? x.cents : inBase(t, x), g = gotOf(t, x), inn = x.to === mid, cA = curA.get(acc), id = payId(t.id, x.id), keep = alive(id);
    if (!s) throw new Error(tr('汇率获取中，请稍后重试。', 'Rates are still loading. Try again shortly.'));
    const h0 = sc === home ? s : curOf(t, x) === home ? x.cents : await toHome(s, sc, home, x.date);
    // 那个账户实际进出多少（它自己的币种）
    const land = g.cur === cA ? g.cents : sc === cA ? s : cA === home ? h0 : await toHome(g.cents, g.cur, cA, x.date);
    const [cur, orig] = inSettle(sc, inn ? -s : s) ?? ['', 0];
    const d = { ...base0(keep, {}), kind: 2, categoryId: 0, project: '', fund: '', date: epochDayOf(x.date) };
    if (inn) put(id, { ...d, accountId: to.settle, toAccountId: acc, amountCents: h0, currency: cur, origCents: orig, toCents: cA === home && land === h0 ? 0 : land, note: `${mname(t, x.payer)} 还款（旅行结算）` });
    else {
      const amt = cA === home ? land : h0, into = cur === sCurA ? orig : sCurA === home && h0 !== amt ? h0 : 0;
      put(id, { ...d, accountId: acc, toAccountId: to.settle, amountCents: amt, currency: cA !== home ? cA : g.cur !== home ? g.cur : '', origCents: cA !== home ? land : g.cur !== home ? g.cents : 0, toCents: into, note: `还款给 ${mname(t, x.to)}（旅行结算）` });
    }
    moved.push(x.id);
  }
  const ours = new Set(iids.flatMap((i) => madeIds(t.id, i)));
  let removed = 0;
  for (const [id, r] of old) if (ours.has(id) && !live.has(id) && !r.deleted) { rows.push({ user_id: me, kind: 'tx', id, deleted: true, data: {} }); removed++; }
  await putRows(rows);
  t.linked = { ...(t.linked ?? {}), [me]: [...mine.map((r) => r.x.id), ...moved] };
  touch(t);
  return { updated: mine.length, removed };
}

/** 本人付的账单里，行星记账已经有的那些（手动记的、银行账单导入的）：金额一样、日期差三天以内，各配最近的一笔。 */
async function findDups(t, mid, home) {
  const me = C.session.user, need = myItems(t, mid).filter((r) => r.paid && !ownTx(r.x, me, true)).map((r) => r.x);
  if (!need.length) return [];
  const days = need.map((x) => epochDayOf(x.date)), lo = Math.min(...days) - 3, hi = Math.max(...days) + 3;
  const rows = await api('GET', `/rest/v1/records?select=id,data&kind=eq.tx&deleted=is.false&data-%3Edate=gte.${lo}&data-%3Edate=lte.${hi}&limit=1000`);
  const taken = new Set(S.trips.flatMap((q) => q.items.map((x) => x.own?.[me]?.tx).filter(Boolean))), out = [], ours = linkedTest();
  for (const x of need) {
    const d = epochDayOf(x.date), xc = curOf(t, x);
    const hit = rows.map((r) => ({ ...r.data, id: Number(r.id) })).filter((r) => r.kind === 0 && !ours(r) && !taken.has(r.id) && !(x.own?.[me]?.not ?? []).includes(r.id) && Math.abs(r.date - d) <= 3
      && (r.currency && r.origCents > 0 ? r.currency === xc && r.origCents === x.cents : xc === home && r.amountCents === x.cents))
      .sort((a, b) => Math.abs(a.date - d) - Math.abs(b.date - d))[0];
    if (hit) { taken.add(hit.id); out.push({ iid: x.id, tx: hit }); }
  }
  return out;
}

function linkForm(m) {
  const t = trip(), me = m.mid, mine = me ? myItems(t, me) : [], s = me ? mySums(t, me) : null, open = me ? myOpen(t, me) : [], d = m.data;
  const members = `<div><span class="lbl">${tr('本人', 'Me')}</span><div class="chips">${t.members.map((p) => `<button class="chip ${me === p.id ? 'on' : ''}" data-act="link-me" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}</div></div>`;
  const accs = (cur) => d.accounts.map((a) => `<option value="${a.id}" ${+cur === a.id ? 'selected' : ''}>${h(a.name)}${a.currency ? ` · ${h(a.currency)}` : ''}</option>`).join('');
  const line = (k, v, cls = '') => `<div class="between"><span class="muted">${k}</span><b class="num ${cls}">${v}</b></div>`;
  const dups = (m.dups ?? []).map(({ iid, tx }) => {
    const x = t.items.find((y) => y.id === iid), on = !m.skip.has(iid);
    return x ? `<button class="chip ${on ? 'on' : ''}" data-act="link-dup" data-v="${h(iid)}" aria-pressed="${on}">${on ? '✓ ' : ''}${h(x.title || labelOf(x))} ${money(x.cents, curOf(t, x))}</button>` : '';
  }).join('');
  const body = !d ? `<p class="muted">${m.error ? `<span class="out">${h(m.error)}</span>` : tr('正在读取行星记账数据…', 'Loading Planet Ledger data…')}</p>` : `
    <label class="f">${tr('记入账本', 'Ledger')}<select data-f="ledger">${d.ledgers.map((l) => `<option value="${l.id}" ${+m.ledger === l.id ? 'selected' : ''}>${h(l.name)}</option>`).join('')}</select></label>
    <div class="two"><label class="f">${tr('支付账户', 'Paid from')}<select data-f="account">${accs(m.account)}</select></label>
    <label class="f">${tr('结算账户', 'Settled in')}<select data-f="settle">${accs(m.settle)}</select></label></div>
    <div class="link-sum">${me ? line(tr('本人付款', 'You paid'), money(s.paid, t.cur)) + line(tr('退还', 'Paid back to you'), money(s.back, t.cur, true), s.back ? 'in' : '')
      + line(tr('分摊他人付款', 'Your share of others’ payments'), money(-s.others, t.cur), s.others ? 'out' : '') + line(tr('本人实际支出', 'Your actual cost'), money(s.net, t.cur))
      : `<span class="amber">${tr('请先选择本人。', 'Choose yourself first.')}</span>`}</div>
    ${open.length ? `<p class="amber small" style="margin:0">${tr(`尚未结清（${open.map(([c, v]) => `${v > 0 ? '应收' : '应付'} ${money(Math.abs(v), c)}`).join('，')}），将按已结清记入。`, `Not settled yet (${open.map(([c, v]) => `${v > 0 ? 'you get' : 'you owe'} ${money(Math.abs(v), c)}`).join(', ')}). It is recorded as if settled.`)}</p>` : ''}
    ${m.error ? `<p class="out small" style="margin:0">${h(m.error)}</p>` : ''}
    ${dups ? `<div><span class="lbl">${tr('行星记账中已有，直接关联', 'Already in Planet Ledger, will be linked')}</span><div class="chips">${dups}</div></div>` : ''}
    <p class="muted small" style="margin:0">${tr(`自动添加标签「${h(tagOf(t))}」；重复同步只更新，不重复记账。`, `Tagged "${h(tagOf(t))}". Syncing again only updates.`)}</p>`;
  return `${head(tr('同步到行星记账', 'Sync to Planet Ledger'))}${members}${body}
    <div class="err" id="err"></div>
    <div class="acts"><button class="btn" data-act="close">${tr('取消', 'Cancel')}</button><button class="btn primary" data-act="link-go" ${d && me && mine.length && m.dups ? '' : 'disabled'}>${tr('同步', 'Sync')}</button></div>`;
}

/** 选好本人之后：找行星记账里已有的账单，以及上次同步用的结算账户。 */
async function linkLook(m) {
  const t = trip(), me = C.session.user;
  if (!m.mid || !m.data) return;
  const mid = m.mid;
  m.dups = null; m.skip = new Set();
  // 没同步过时，结算账户先用还款选的那个（收付最多的）；还没结清就避开它，免得没收到的钱也算进去
  const sums = {};
  for (const x of t.items) { const a = x.kind === 'pay' && (x.payer === mid || x.to === mid) && x.own?.[me]?.acc; if (a) sums[a] = (sums[a] ?? 0) + inBase(t, x); }
  let dups = [], last = 0;
  const open = myOpen(t, mid).length > 0, top = open ? (sums[m.settle] ? m.account : 0) : +(Object.entries(sums).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0);
  try {
    dups = await findDups(t, mid, m.data.home);
    const done = t.linked?.[me] ?? [];
    for (const r of done.length ? (await txRows(done.map((i) => backId(t.id, i)))).values() : []) if (!r.deleted) last = r.data.accountId;
  } catch (e) { if (S.m === m && m.mid === mid) { m.error = e.message; render(); } return; }
  if (S.m !== m || m.mid !== mid) return;
  last ||= top;
  if (m.data.accounts.some((a) => a.id === last)) m.settle = last;
  m.dups = dups;
  render();
}

async function openLink(t) {
  const m = S.m = { type: 'link', mid: t.members.find(isMe)?.id ?? null, data: null, dups: null, skip: new Set() };
  render();
  try {
    const d = await loadLedgerData();
    if (S.m !== m) return;
    const pref = ls.get('trip.linkTo', {}), has = (id) => d.accounts.some((a) => a.id === id);
    m.data = d;
    m.ledger = d.ledgers.some((l) => l.id === pref.ledger) ? pref.ledger : (ls.get('hl.ledger', 0) || d.ledgers[0].id);
    const homeAcc = d.accounts.filter((a) => !a.currency || a.currency === d.home);
    m.account = has(pref.account) ? pref.account : (homeAcc[0] ?? d.accounts[0])?.id ?? 0;
    m.settle = has(pref.settle) ? pref.settle : m.account;
  } catch (e) { m.error = e.message; }
  if (S.m === m) { render(); await linkLook(m); }
}

async function runLink(t, el) {
  const m = S.m, me = C.session.user;
  if (!t.members.find(isMe) || t.members.find(isMe).id !== m.mid) claimMember(t.id, mname(t, m.mid), t.members.find((p) => p.id === m.mid)?.planet);
  el.disabled = true; el.textContent = tr('正在同步…', 'Syncing…');
  try {
    for (const { iid, tx } of m.dups ?? []) {
      const x = t.items.find((y) => y.id === iid);
      if (x && !m.skip.has(iid)) { x.own = { ...(x.own ?? {}), [me]: { ...(x.own?.[me] ?? {}), tx: tx.id, part: undefined } }; touch(t, iid); }
    }
    const r = await pushToLedger(t, m.mid, { ledger: +m.ledger, account: +m.account, settle: +m.settle }, m.data);
    ls.set('trip.linkTo', { ledger: +m.ledger, account: +m.account, settle: +m.settle });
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
      <div class="ed-opts">${opt('', none)}${items.map((it) => opt(it.v, it.label, it.lead ?? '')).join('')}</div>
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
