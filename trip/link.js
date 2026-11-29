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
  const pv = by('setting').find((s) => s.key === 'projects')?.value;
  const projects = Array.isArray(pv) ? pv.filter((x) => typeof x === 'string' && x) : [];
  return { home, ledgers: ledgers.length ? ledgers : [{ id: 1, name: tr('默认账本', 'Default ledger') }], accounts, cats, projects };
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

function myItems(t, mid) {
  return exps(t).map((x) => ({ x, cents: shares(x)[mid] ?? 0 })).filter((r) => r.cents > 0);
}

async function pushToLedger(t, mid, ledgerId, accountId, data) {
  const mine = myItems(t, mid), ids = mine.map((r) => linkId(t.id, r.x.id));
  const me = C.session.user, before = t.linked?.[me] ?? [];
  const all = [...new Set([...exps(t).map((x) => x.id), ...before])].map((iid) => linkId(t.id, iid));
  const existing = new Map();
  for (let i = 0; i < all.length; i += 100) {
    const part = all.slice(i, i + 100);
    for (const r of await api('GET', `/rest/v1/records?select=id,data,deleted&kind=eq.tx&id=in.(${part.join(',')})`)) existing.set(Number(r.id), r);
  }
  const rows = [];
  for (const { x, cents } of mine) {
    const id = linkId(t.id, x.id), old = existing.get(id), keep = old && !old.deleted ? old.data : null, own = x.own?.[me] ?? {};
    const xc = curOf(t, x), foreign = xc !== data.home;
    // 记进行星记账的备注一律用中文（和 App 一样）：同一笔账两边都会同步，语言不同会来回改写
    const payer = mname(t, x.payer), who = x.payer === mid ? '本人付款' : `${payer} 付款`;
    const lang0 = LANG; LANG = 'zh'; const label = x.title || labelOf(x); LANG = lang0;
    rows.push({ user_id: C.session.user, kind: 'tx', id, deleted: false, data: {
      id, kind: 0, amountCents: await toHome(cents, xc, data.home, x.date),
      categoryId: keep?.categoryId ?? pickCategory(data.cats, x.cat, x.sub), accountId: (x.payer === mid && own.acc) || keep?.accountId || accountId, toAccountId: 0,
      ledgerId: keep?.ledgerId ?? ledgerId, date: epochDayOf(x.date),
      note: `${label}（${who}）`, tags: keep?.tags ?? '', reimburse: 0, createdAt: keep?.createdAt ?? Date.now(),
      currency: foreign ? xc : '', origCents: foreign ? cents : 0, excluded: false, offsetOf: 0, offsetParts: '',
      project: own.proj || keep?.project || t.name, fund: keep?.fund ?? '',
    } });
  }
  const live = new Set(ids);
  for (const [id, r] of existing) if (!live.has(id) && !r.deleted) rows.push({ user_id: C.session.user, kind: 'tx', id, deleted: true, data: {} });
  for (let i = 0; i < rows.length; i += 200) {
    await api('POST', '/rest/v1/records?on_conflict=user_id,kind,id', rows.slice(i, i + 200), { prefer: 'resolution=merge-duplicates,return=minimal' });
  }
  t.linked = { ...(t.linked ?? {}), [me]: mine.map((r) => r.x.id) };
  touch(t);
  return { updated: mine.length, removed: rows.filter((r) => r.deleted).length };
}

function linkForm(m) {
  const t = trip(), me = m.mid, mine = me ? myItems(t, me) : [], sum = mine.reduce((s, r) => s + (sharesBase(t, r.x)[me] ?? 0), 0), d = m.data;
  const members = `<div><span class="lbl">${tr('本人', 'Me')}</span><div class="chips">${t.members.map((p) => `<button class="chip ${me === p.id ? 'on' : ''}" data-act="link-me" data-v="${p.id}">${avatar(t, p.id)}${h(p.name)}</button>`).join('')}</div></div>`;
  const body = !d ? `<p class="muted">${m.error ? `<span class="out">${h(m.error)}</span>` : tr('正在读取行星记账数据…', 'Loading Planet Ledger data…')}</p>` : `
    <label class="f">${tr('记入账本', 'Ledger')}<select data-f="ledger">${d.ledgers.map((l) => `<option value="${l.id}" ${+m.ledger === l.id ? 'selected' : ''}>${h(l.name)}</option>`).join('')}</select></label>
    <label class="f">${tr('支付账户', 'Payment account')}<select data-f="account">${d.accounts.map((a) => `<option value="${a.id}" ${+m.account === a.id ? 'selected' : ''}>${h(a.name)}${a.currency ? ` · ${h(a.currency)}` : ''}</option>`).join('')}</select></label>
    <div class="link-sum">${me ? `${tr(`本人分摊 <b class="num">${mine.length}</b> 笔，合计 <b class="num">${money(sum, t.cur)}</b>`, `Your share: <b class="num">${mine.length}</b> ${mine.length === 1 ? 'expense' : 'expenses'}, <b class="num">${money(sum, t.cur)}</b> in total`)}${usedCurs(t).some((c) => c !== d.home) ? `<span class="muted small">${tr(`，外币将按当日汇率折算为 ${h(d.home)}`, `. Other currencies are converted to ${h(d.home)} at the day's rate`)}</span>` : ''}` : `<span class="amber">${tr('请先选择本人。', 'Choose yourself first.')}</span>`}</div>
    <p class="muted small" style="margin:0">${tr(`仅记录本人分摊的支出，项目记为「${h(t.name)}」。重复同步时按最新金额更新，不会重复记账；在行星记账中修改过的分类与账户将保留。`, `Only your share is recorded, under the project "${h(t.name)}". Syncing again updates the amounts without creating duplicates; categories and accounts you changed in Planet Ledger are kept.`)}</p>`;
  return `${head(tr('同步到行星记账', 'Sync to Planet Ledger'))}${members}${body}
    <div class="err" id="err"></div>
    <div class="acts"><button class="btn" data-act="close">${tr('取消', 'Cancel')}</button><button class="btn primary" data-act="link-go" ${d && me && mine.length ? '' : 'disabled'}>${tr('同步', 'Sync')}</button></div>`;
}

async function openLink(t) {
  S.m = { type: 'link', mid: t.members.find(isMe)?.id ?? null, data: null };
  render();
  try {
    const d = await loadLedgerData();
    if (S.m?.type !== 'link') return;
    const pref = ls.get('trip.linkTo', {});
    S.m.data = d;
    S.m.ledger = d.ledgers.some((l) => l.id === pref.ledger) ? pref.ledger : (ls.get('hl.ledger', 0) || d.ledgers[0].id);
    const homeAcc = d.accounts.filter((a) => !a.currency || a.currency === d.home);
    S.m.account = d.accounts.some((a) => a.id === pref.account) ? pref.account : (homeAcc[0] ?? d.accounts[0])?.id ?? 0;
  } catch (e) { if (S.m?.type === 'link') S.m.error = e.message; }
  render();
}

async function runLink(t, el) {
  const m = S.m;
  if (!t.members.find(isMe) || t.members.find(isMe).id !== m.mid) claimMember(t.id, mname(t, m.mid), t.members.find((p) => p.id === m.mid)?.planet);
  el.disabled = true; el.textContent = tr('正在同步…', 'Syncing…');
  try {
    const r = await pushToLedger(t, m.mid, +m.ledger, +m.account, m.data);
    ls.set('trip.linkTo', { ledger: +m.ledger, account: +m.account });
    S.m = null; render();
    toast(tr(`已同步 ${r.updated} 笔至行星记账${r.removed ? `，移除 ${r.removed} 笔` : ''}`, `Synced ${r.updated} to Planet Ledger${r.removed ? `, removed ${r.removed}` : ''}`));
  } catch (e) { el.disabled = false; el.textContent = tr('同步', 'Sync'); err(e.message); }
}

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
