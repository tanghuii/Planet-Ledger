// Google 登录（行星记账和行星旅行记账网页共用）：用 Google 自己的登录组件（Google Identity Services）
// 直接拿到 Google 的身份凭证，再交给 Supabase 换成登录状态。不再跳转到 supabase.co，
// 所以 Google 登录框显示的是「行星记账」（Google 后台的品牌信息）。
// 页面上放一个 <div class="gsi-slot">…原来的按钮…</div>，画完页面后调用 gsiMount(拿到凭证后的回调)：
// Google 组件加载成功就换成 Google 的按钮；加载不了（网络屏蔽等）就保留原来的按钮，照旧跳转登录。
const GOOGLE_CLIENT_ID = '578159145757-cq5ao6tcccarv7beebch3h49a1ngc0ia.apps.googleusercontent.com';
const GSI = { loading: null, inited: false, nonce: '', cb: null };

function gsiLoad() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!GSI.loading) GSI.loading = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => (window.google?.accounts?.id ? ok() : no(new Error('gsi')));
    s.onerror = () => { GSI.loading = null; no(new Error('gsi')); };
    document.head.appendChild(s);
  });
  return GSI.loading;
}
const gsiHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
// 一次性随机数：交给 Google 的是它的 SHA-256，原文交给 Supabase 核对，防止凭证被拿去重放。每次登录后换一个
async function gsiInit() {
  GSI.nonce = gsiHex(crypto.getRandomValues(new Uint8Array(16)));
  const hashed = gsiHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(GSI.nonce)));
  google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID, nonce: hashed, ux_mode: 'popup', itp_support: true, use_fedcm_for_button: true,
    callback: (r) => { const n = GSI.nonce; GSI.inited = false; if (r?.credential) GSI.cb?.(r.credential, n); },
  });
  GSI.inited = true;
}
async function gsiMount(onCredential, opts = {}) {
  const slots = [...document.querySelectorAll('.gsi-slot:not([data-gsi])')];
  if (!slots.length) return;
  GSI.cb = onCredential;
  try { await gsiLoad(); if (!GSI.inited) await gsiInit(); } catch (e) { return; }
  for (const el of slots) {
    if (!el.isConnected) continue;
    el.dataset.gsi = '1';
    const w = Math.max(200, Math.min(400, Math.round(el.getBoundingClientRect().width) || 320));
    el.innerHTML = '';
    google.accounts.id.renderButton(el, {
      type: 'standard', theme: opts.dark ? 'filled_black' : 'outline', size: 'large', shape: 'pill',
      text: opts.text || 'continue_with', logo_alignment: 'center', width: w, locale: opts.locale || 'zh_CN',
    });
  }
}
// 用 Google 的凭证向 Supabase 换登录状态，返回和密码登录一样的结果（access_token、refresh_token、user…）
async function gsiExchange(url, key, idToken, nonce) {
  const r = await fetch(`${url.replace(/\/+$/, '')}/auth/v1/token?grant_type=id_token`, {
    method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider: 'google', id_token: idToken, nonce }),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.access_token) throw new Error(j?.msg || j?.error_description || j?.message || `Google 登录未完成（${r.status}），请重试。`);
  return j;
}
