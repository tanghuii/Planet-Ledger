// 语言：中文 / English（和行星记账网页版 shared.js 同一套写法、同一个存储键 hl.lang，两边选一次就都换）。
// 界面文字一律写成 tr('中文', 'English')。选择存在浏览器里：'zh' / 'en' / 'auto'（跟随系统）；没选过也是跟随系统。
'use strict';

const sysLang = () => (/^zh/i.test(navigator.language) ? 'zh' : 'en');
/** 用户选的语言：'auto'（跟随系统）、'zh'、'en'。 */
let LANG_MODE = (() => { try { const v = JSON.parse(localStorage.getItem('hl.lang')); if (v === 'zh' || v === 'en') return v; } catch (e) { /* 读不到就跟随系统 */ } return 'auto'; })();
let LANG = LANG_MODE === 'auto' ? sysLang() : LANG_MODE;
const tr = (zh, en) => (LANG === 'en' ? en : zh);
function applyLangDoc() {
  document.documentElement.lang = LANG === 'en' ? 'en' : 'zh-CN';
  document.title = tr('行星旅行记账', 'Planet Trip Split');
}
applyLangDoc();
function setLang(l) {
  LANG_MODE = l === 'en' || l === 'zh' ? l : l === 'auto' ? 'auto' : 'zh';
  LANG = LANG_MODE === 'auto' ? sysLang() : LANG_MODE;
  try { localStorage.setItem('hl.lang', JSON.stringify(LANG_MODE)); } catch (e) { /* 隐私模式存不了 */ }
  applyLangDoc();
  // 旧的错误提示是按旧语言写的，重画时自然清掉
  if (typeof render === 'function') render();
}
// 跟随系统时，系统语言改了就跟着换
addEventListener('languagechange', () => { if (LANG_MODE === 'auto' && sysLang() !== LANG) setLang('auto'); });
// 另一个页面（行星记账）改了语言：这边也跟着换
addEventListener('storage', (e) => {
  if (e.key !== 'hl.lang') return;
  let v = 'auto';
  try { const x = JSON.parse(e.newValue); if (x === 'zh' || x === 'en') v = x; } catch (_) { /* 跟随系统 */ }
  if (v !== LANG_MODE) setLang(v);
});
/** 语言切换的小开关（登录页右上角、"账号与同步"里都用它）。 */
const langSwitch = () => `<div class="lang-sw" role="group" aria-label="Language"><button class="${LANG === 'zh' ? 'on' : ''}" data-act="lang" data-v="zh">中</button><button class="${LANG === 'en' ? 'on' : ''}" data-act="lang" data-v="en">EN</button></div>`;
