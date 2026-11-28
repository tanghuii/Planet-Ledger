'use strict';

const DESTS = [
  ['DE', '德国', 'EUR'], ['FR', '法国', 'EUR'], ['IT', '意大利', 'EUR'], ['ES', '西班牙', 'EUR'], ['NL', '荷兰', 'EUR'], ['BE', '比利时', 'EUR'],
  ['AT', '奥地利', 'EUR'], ['CH', '瑞士', 'CHF'], ['PT', '葡萄牙', 'EUR'], ['GR', '希腊', 'EUR'], ['IE', '爱尔兰', 'EUR'], ['LU', '卢森堡', 'EUR'],
  ['FI', '芬兰', 'EUR'], ['HR', '克罗地亚', 'EUR'], ['GB', '英国', 'GBP'], ['IS', '冰岛', 'ISK'], ['NO', '挪威', 'NOK'], ['SE', '瑞典', 'SEK'],
  ['DK', '丹麦', 'DKK'], ['PL', '波兰', 'PLN'], ['CZ', '捷克', 'CZK'], ['HU', '匈牙利', 'HUF'], ['RO', '罗马尼亚', 'RON'], ['TR', '土耳其', 'TRY'],
  ['CN', '中国', 'CNY'], ['HK', '中国香港', 'HKD'], ['JP', '日本', 'JPY'], ['KR', '韩国', 'KRW'], ['TH', '泰国', 'THB'], ['SG', '新加坡', 'SGD'],
  ['MY', '马来西亚', 'MYR'], ['VN', '越南', ''], ['ID', '印度尼西亚', 'IDR'], ['IN', '印度', 'INR'], ['AE', '阿联酋', ''], ['MA', '摩洛哥', ''],
  ['US', '美国', 'USD'], ['CA', '加拿大', 'CAD'], ['MX', '墨西哥', 'MXN'], ['BR', '巴西', 'BRL'], ['AU', '澳大利亚', 'AUD'], ['NZ', '新西兰', 'NZD'],
];
const DEST_CUR_FLAG = { GB: 'GBP', CH: 'CHF', IS: 'ISK', NO: 'NOK', SE: 'SEK', DK: 'DKK', PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON', TR: 'TRY', CN: 'CNY', HK: 'HKD', JP: 'JPY', KR: 'KRW', TH: 'THB', SG: 'SGD', MY: 'MYR', IN: 'INR', US: 'USD', CA: 'CAD', AU: 'AUD', NZ: 'NZD', EU: 'EUR' };
const destName = (k) => DESTS.find(([c]) => c === k)?.[1] ?? k;

function destArt(code) {
  const W = 32, H = 24, f = (n) => +n.toFixed(2), { RED, BLUE, NAVY, YELLOW, WHITE, GREEN } = FLAG_C;
  const fill = (c) => `<rect width="${W}" height="${H}" fill="${c}"/>`;
  const rect = (c, x, y, w, h) => `<rect x="${f(x * W)}" y="${f(y * H)}" width="${f(w * W)}" height="${f(h * H)}" fill="${c}"/>`;
  const dot = (c, x, y, r) => `<circle cx="${f(x * W)}" cy="${f(y * H)}" r="${f(r * H)}" fill="${c}"/>`;
  const bandsH = (cs) => cs.map((c, i) => rect(c, 0, i / cs.length, 1, 1 / cs.length + 0.01)).join('');
  const bandsV = (cs) => cs.map((c, i) => rect(c, i / cs.length, 0, 1 / cs.length + 0.01, 1)).join('');
  const star = (c, x, y, r, stroke = false) => {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? r * 0.42 : r) * H; pts.push(`${f(x * W + rr * Math.cos(a))},${f(y * H + rr * Math.sin(a))}`); }
    return stroke ? `<polygon points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="${f(0.05 * H)}"/>` : `<polygon points="${pts.join(' ')}" fill="${c}"/>`;
  };
  const nordic = (bg, cross, inner) => fill(bg) + rect(cross, 0.28, 0, 0.16, 1) + rect(cross, 0, 0.38, 1, 0.24) + (inner ? rect(inner, 0.32, 0, 0.08, 1) + rect(inner, 0, 0.44, 1, 0.12) : '');
  switch (code) {
    case 'DE': return bandsH(['#2B2B2B', RED, YELLOW]);
    case 'FR': return bandsV([BLUE, WHITE, RED]);
    case 'IT': return bandsV([GREEN, WHITE, RED]);
    case 'ES': return fill(RED) + rect(YELLOW, 0, 0.25, 1, 0.5);
    case 'NL': return bandsH([RED, WHITE, BLUE]);
    case 'BE': return bandsV(['#2B2B2B', YELLOW, RED]);
    case 'AT': return bandsH([RED, WHITE, RED]);
    case 'PT': return fill(RED) + rect(GREEN, 0, 0, 0.4, 1) + dot(YELLOW, 0.4, 0.5, 0.2) + dot(RED, 0.4, 0.5, 0.12) + dot(WHITE, 0.4, 0.5, 0.06);
    case 'GR': { let s = ''; for (let i = 0; i < 9; i++) s += rect(i % 2 ? WHITE : BLUE, 0, i / 9, 1, 1 / 9 + 0.01); return s + rect(BLUE, 0, 0, 0.37, 5 / 9) + rect(WHITE, 0.15, 0, 0.07, 5 / 9) + rect(WHITE, 0, 2 / 9, 0.37, 1 / 9); }
    case 'IE': return bandsV([GREEN, WHITE, '#FF883E']);
    case 'LU': return bandsH([RED, WHITE, '#3FA9E8']);
    case 'FI': return nordic(WHITE, NAVY);
    case 'HR': return bandsH([RED, WHITE, NAVY]) + rect(WHITE, 0.4, 0.28, 0.2, 0.42) + rect(RED, 0.4, 0.28, 0.1, 0.14) + rect(RED, 0.5, 0.42, 0.1, 0.14) + rect(RED, 0.4, 0.56, 0.1, 0.14);
    case 'VN': return fill(RED) + star(YELLOW, 0.5, 0.52, 0.3);
    case 'ID': return bandsH([RED, WHITE]);
    case 'AE': return bandsH([GREEN, WHITE, '#2B2B2B']) + rect(RED, 0, 0, 0.26, 1);
    case 'MA': return fill(RED) + star(GREEN, 0.5, 0.53, 0.28, true);
    case 'MX': return bandsV([GREEN, WHITE, RED]) + dot('#B8873B', 0.5, 0.5, 0.11);
    case 'BR': return fill(GREEN) + `<polygon points="${f(0.5 * W)},${f(0.12 * H)} ${f(0.92 * W)},${f(0.5 * H)} ${f(0.5 * W)},${f(0.88 * H)} ${f(0.08 * W)},${f(0.5 * H)}" fill="${YELLOW}"/>` + dot(NAVY, 0.5, 0.5, 0.2);
    default: return DEST_CUR_FLAG[code] && typeof flagArt === 'function' ? flagArt(DEST_CUR_FLAG[code]) : '';
  }
}
const DEST_CACHE = new Map();
function destFlag(code) {
  if (!DEST_CACHE.has(code)) {
    const art = destArt(code);
    DEST_CACHE.set(code, art ? `<span class="flg" aria-hidden="true"><svg viewBox="0 0 32 24" preserveAspectRatio="none">${art}</svg></span>` : '');
  }
  return DEST_CACHE.get(code);
}
