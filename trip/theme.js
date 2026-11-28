'use strict';

const plNow = () => performance.now() / 1000;
const plReduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const PL_DECOR = '.card.cc';
function plHash(s) { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
function plRand(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const plSeedOf = (el) => plHash([...el.classList].filter((c) => c !== 'mini' && c !== 'click').sort().join('.') + '|' + (el.getAttribute('style') ?? '') + '|' + (el.dataset.v ?? '') + '|' + (el.dataset.roId ?? ''));

function plDecorHtml(W, H, seed) {
  const r = plRand(seed), now = plNow(), f = (n) => +n.toFixed(1), small = H < 90;
  // 负的延迟 = 接着上次画的位置转（重画不会跳）
  const lag = (dur) => `-${f((now + r() * dur) % dur)}s`;
  // 星系的中心：原来那团大圆在的地方（右上角），稍微往里一点
  const cx = W * (0.86 + r() * 0.06), cy = H * (small ? 0.1 : 0.04 + r() * 0.06);
  const rx = W * (small ? 0.36 : 0.44), ry = rx * 0.3, sw = Math.max(1.5, H * (small ? 0.05 : 0.028)), tilt = -(10 + r() * 8);
  const ring = `<i class="pl-ring" style="left:${f(-rx)}px;top:${f(-ry)}px;width:${f(2 * rx)}px;height:${f(2 * ry)}px;border-width:${f(sw)}px;transform:rotate(${f(tilt)}deg)"></i>`;
  // 环上的星：轨道和环同一个圆心、同样大小和倾斜（取环线的正中），所以正好压在环线上走，18 秒一圈。
  // 轨道是一个压扁的圆（scaleY = k），星自己反着转、反着压回来，所以一直是正的。隔半圈还有一颗小点：环一大半在卡片外，总有一颗看得见
  const R1 = rx - sw / 2, R2 = ry - sw / 2, k = R2 / R1, d = lag(18), sr = Math.max(4, Math.min(8, H * 0.05)), dr = Math.max(1.2, sw * 0.9);
  const undo = `transform:scaleY(${f(1 / k)}) rotate(${f(-tilt)}deg)`, anim = `animation-delay:${d}`;
  const rider = (side, inner) => `<i class="pl-ride${side}" style="${anim}"><i style="${undo}">${inner}</i></i>`;
  const moons = `<i class="pl-orb" style="left:${f(-R1)}px;top:${f(-R1)}px;width:${f(2 * R1)}px;height:${f(2 * R1)}px;transform:rotate(${f(tilt)}deg) scaleY(${+k.toFixed(4)})">`
    + `<i class="pl-spin" style="${anim}">`
    + rider('', `<i class="pl-glow" style="left:${f(-sr * 1.8)}px;top:${f(-sr * 1.8)}px;width:${f(sr * 3.6)}px;height:${f(sr * 3.6)}px"></i><i class="pl-star" style="left:${f(-sr)}px;top:${f(-sr)}px;width:${f(2 * sr)}px;height:${f(2 * sr)}px"></i>`)
    + rider(' b', `<i class="pl-dot" style="left:${f(-dr)}px;top:${f(-dr)}px;width:${f(2 * dr)}px;height:${f(2 * dr)}px"></i>`)
    + '</i></i>';
  let spk = '';
  const n = small ? 4 : 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const s = 1.5 + r() * 1.5, x = W * (0.05 + r() * 0.9), y = H * (0.1 + r() * 0.8), dur = 2 + r() * 2;
    spk += `<i class="pl-spk" style="left:${f(x - s)}px;top:${f(y - s)}px;width:${f(2 * s)}px;height:${f(2 * s)}px;animation-duration:${f(dur)}s;animation-delay:${lag(dur)}"></i>`;
  }
  return `<i class="pl-sys${small ? ' still' : ''}" style="left:${f(cx)}px;top:${f(cy)}px;animation-delay:${lag(26)}">${ring}${moons}</i>${spk}`;
}

/** 给新画出来的彩色卡片加装饰：先把要量的都量完，再一起插进去（只排一次版）。 */
function plDecorate(cards) {
  const todo = [];
  for (const c of cards) {
    if (c.querySelector(':scope > .pl-dc')) continue;
    const W = c.offsetWidth;
    let H = c.offsetHeight;
    // 首页汇总卡片收成一行时：按展开的高度摆（回到顶上展开后还是那个样子）
    if (c.classList.contains('mini')) H = Math.max(H, (c.querySelector('.hm-full > div')?.scrollHeight ?? 0) + 36);
    if (W > 0 && H > 0) todo.push([c, W, H]);
  }
  for (const [c, W, H] of todo) {
    const d = document.createElement('i');
    d.className = 'pl-dc'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = plDecorHtml(W, H, plSeedOf(c));
    c.prepend(d);
  }
}


function apMarkTiles(root) {
  const list = root.matches?.('.tile') ? [root] : root.querySelectorAll ? root.querySelectorAll('.tile') : [];
  for (const el of list) {
    if (el.classList.contains('ap-ic') || el.classList.contains('ap-no')) continue;
    const c = !el.classList.contains('mg-ltile') && el.querySelector(':scope > svg') && el.style.backgroundColor;
    if (c) { el.style.setProperty('--tc', c); el.classList.add('ap-ic'); } else el.classList.add('ap-no');
  }
}

function plNowPlanet(px, mood = 1) {
  const d = new Date(), a = C.monthAnchor ?? MONTH_PLANET_DEFAULT;
  return planetSvg(monthPlanet(planetYm(d.getFullYear(), d.getMonth() + 1), a), { px, mood, spin: false });
}
new MutationObserver((records) => {
  const cards = [], svgs = [];
  for (const rec of records) for (const n of rec.addedNodes) {
    if (n.nodeType !== 1 || n.classList.contains('pl-dc')) continue;
    if (n.matches(PL_DECOR)) cards.push(n);
    if (n.matches('svg.planet, svg.tl-orbit')) svgs.push(n);
    if (n.firstElementChild) { cards.push(...n.querySelectorAll(PL_DECOR)); svgs.push(...n.querySelectorAll('svg.planet, svg.tl-orbit')); }
    apMarkTiles(n);
  }
  if (cards.length) plDecorate(cards);
  if (svgs.length && !plReduced()) { const t = plNow(); for (const s of svgs) { try { s.setCurrentTime(t); } catch (e) {} } }
}).observe(document.body, { childList: true, subtree: true });
