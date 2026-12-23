// 调用 AI 服务（Claude 或 DeepSeek）的公共部分：行星记账（ai.js、导入、一句话记账）和旅行记账（trip/dups.js 的查重）共用。
// 用到页面里的 store（读本地存储）和 tr（界面语言）。
'use strict';

// ---------------------------------------------------------------- AI 服务：Claude 或 DeepSeek（只存在这台设备上，不同步）
// 每家各有自己的密钥、选中的模型、上次刷新到的模型列表。Claude 的密钥和模型还用原来的 hl.apiKey / hl.model。
const AI_PROVIDERS = {
  claude: {
    name: 'Claude', keyK: 'hl.apiKey', modelK: 'hl.model', listK: 'hl.aiModels.claude', ph: 'sk-ant-…',
    models: [{ id: 'claude-opus-5-5', name: 'Claude Opus 5.5' }, { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5' }, { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5' }],
  },
  deepseek: {
    name: 'DeepSeek', keyK: 'hl.deepseekKey', modelK: 'hl.deepseekModel', listK: 'hl.aiModels.deepseek', ph: 'sk-…',
    models: [{ id: 'deepseek-flash', name: 'DeepSeek V4.1 Flash' }, { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro' }],
  },
};
const AI_MODEL_DEFAULT = AI_PROVIDERS.claude.models[0].id;
const aiProvider = () => (store.get('hl.aiProvider', '') === 'deepseek' ? 'deepseek' : 'claude');
const aiKey = (p = aiProvider()) => store.get(AI_PROVIDERS[p].keyK, '') || '';
// 旧的 deepseek-chat / deepseek-reasoner 已经不在 DeepSeek 的列表里了，换成现在的 deepseek-flash
const aiDeepseekModel = (m) => (!m || m === 'deepseek-chat' || m === 'deepseek-reasoner' ? 'deepseek-flash' : m);
const aiModel = (p = aiProvider()) => { const m = store.get(AI_PROVIDERS[p].modelK, '') || AI_PROVIDERS[p].models[0].id; return p === 'deepseek' ? aiDeepseekModel(m) : m; };
/** DeepSeek 里能看图片的模型（官方文档：deepseek-flash 支持图片输入，deepseek-v4-pro 不支持）。 */
const aiDeepseekSeesImages = (m = aiModel('deepseek')) => /flash/.test(m);
/** 可选的模型：上次刷新到的列表（没刷新过是默认的几个）；之前存的模型不在里面也留着。 */
function aiModelList(p, chosen = aiModel(p)) {
  const saved = store.get(AI_PROVIDERS[p].listK, null);
  const list = Array.isArray(saved) && saved.length ? saved : AI_PROVIDERS[p].models;
  return list.some((m) => m.id === chosen) ? list : [{ id: chosen, name: '' }, ...list];
}

class AiError extends Error {}

/** DeepSeek 只认文字：要发图片或 PDF 时在发送之前就停下。 */
const aiNoFilesMsg = () => tr('DeepSeek 不支持读取 PDF，请在 AI 设置中换成 Claude（中国大陆地区不可用）', "DeepSeek can't read PDFs. Switch to Claude in AI settings.");
const aiNoImagesMsg = () => tr('该 DeepSeek 模型不支持读取图片，请选择 deepseek-flash 多模态模型，或换成 Claude（中国大陆地区不可用）', "This DeepSeek model can't read images. Pick deepseek-flash or switch to Claude.");
/** 发之前检查：kind = 'pdf' | 'image'。DeepSeek 读不了 PDF；图片只有 deepseek-flash 能读。 */
function aiCheckFiles(kind = 'pdf') {
  if (aiProvider() !== 'deepseek') return;
  if (kind === 'image') { if (!aiDeepseekSeesImages()) throw new AiError(aiNoImagesMsg()); return; }
  throw new AiError(aiNoFilesMsg());
}

/** 连接断了（没网、切走后台被掐断、一直没回音）：带 net，调用方可以等一会儿再发。 */
const aiNetErr = () => Object.assign(new AiError(tr('网络连接失败，请检查网络后重试。', 'Connection failed. Check your network and try again.')), { net: true });
/** 一次请求最长等多久：DeepSeek 要先"思考"，一段账单可能要好几分钟；超过就当连接断了（免得一直转圈）。 */
const AI_TIMEOUT = 10 * 60_000;
const aiFetch = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout ? AbortSignal.timeout(AI_TIMEOUT) : undefined });
/** 这个错误等一会儿再发一次可能就好了：连接断了、服务繁忙、太频繁。 */
const aiRetryable = (e) => e instanceof AiError && (e.net || e.status >= 500 || e.status === 429);
/** 两家共用的错误说法。 */
function aiHttpErr(status, msg, model) {
  return Object.assign(aiHttpErr0(status, msg, model), { status });
}
function aiHttpErr0(status, msg, model) {
  if (status === 401 || status === 403) return new AiError(tr('API 密钥无效或没有权限，请检查设置。', 'The API key is invalid or lacks permission. Check the settings.'));
  if (status === 402) return new AiError(tr('账户余额不足，请先充值。', 'Out of balance. Top up your account first.'));
  if (status === 404 || /model.*(not ?exist|not found)/i.test(msg)) return new AiError(tr(`未找到模型「${model}」，请在 AI 设置中更换。`, `Model "${model}" not found. Pick another in AI settings.`));
  if (status === 413) return new AiError(tr('内容过大，无法发送。', 'Too large to send.'));
  if (status === 429) return new AiError(tr('请求太频繁或额度已用完，请稍后再试。', 'Rate limited or out of credit. Try again later.'));
  if (status >= 500) return new AiError(tr('AI 服务暂时繁忙，请稍后再试。', 'The AI service is busy. Try again later.'));
  return new AiError(tr(`请求失败（${status}）：`, `Failed (${status}): `) + msg);
}
const aiTooLong = () => Object.assign(new AiError(tr('内容过长，AI 未能完整输出。', 'Too long; the AI ran out of space.')), { tooLong: true });
const aiBadJson = () => new AiError(tr('AI 返回的结果无法解析，请重试。', "Couldn't parse the AI's answer. Try again."));

/** 流式回答（Server-Sent Events）：一行一行交给 onData（只给 "data:" 后面的内容）。中途断了抛网络错误。 */
async function aiReadSse(res, onData) {
  const reader = res.body.getReader(), dec = new TextDecoder();
  let buf = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
        if (line.startsWith('data:')) onData(line.slice(5).trim());
      }
    }
  } catch (e) { if (e instanceof AiError) throw e; throw aiNetErr(); }
  if (buf.trim().startsWith('data:')) onData(buf.trim().slice(5).trim());
}

/**
 * 发一次请求，让模型按 schema 返回 JSON。content 可以是字符串，也可以是内容块数组（带 PDF、图片时）。
 * 按 AI 设置里选的服务分开走：Claude 用下面这段，DeepSeek 用 aiDeepseekJson。
 * Claude 被安全策略拒绝时开了服务端的备用模型（fallbacks），仍然被拒就报错。输出被截断时错误带 tooLong，调用方可以拆小再试。
 */
async function aiJson(system, content, schema, maxTokens = 16000, onText = null) {
  if (!aiKey()) throw new AiError(tr('尚未填写 API 密钥。', 'No API key set.'));
  if (aiProvider() === 'deepseek') return aiDeepseekJson(system, content, schema, maxTokens, onText);
  const model = aiModel('claude'), key = aiKey('claude');
  const body = {
    model, max_tokens: maxTokens, system,
    messages: [{ role: 'user', content }],
    output_config: { format: { type: 'json_schema', schema } },
    fallbacks: 'default',
    // onText：边写边传，每收到一点就把到目前为止的全部回答交给它（识别账单时实时数出已识别几笔）
    ...(onText ? { stream: true } : {}),
  };
  const send = (b, beta) => aiFetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true', ...(beta ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}),
    },
    body: JSON.stringify(b),
  });
  let res;
  try {
    res = await send(body, true);
    // 这个模型或账号不支持备用模型参数时，去掉它再发一次
    if (res.status === 400) {
      const text = await res.clone().text();
      if (/fallback/i.test(text)) { const { fallbacks, ...plain } = body; res = await send(plain, false); }
    }
  } catch { throw aiNetErr(); }
  if (onText && res.ok) {
    let text = '', stop = '';
    await aiReadSse(res, (data) => {
      let ev; try { ev = JSON.parse(data); } catch { return; }
      if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') { text += ev.delta.text; onText(text); }
      else if (ev.type === 'message_delta' && ev.delta?.stop_reason) stop = ev.delta.stop_reason;
      else if (ev.type === 'error') throw ev.error?.type === 'overloaded_error' ? aiHttpErr(529, ev.error.message, model) : new AiError(ev.error?.message || aiBadJson().message);
    });
    if (stop === 'refusal') throw new AiError(tr('AI 拒绝处理该内容。', 'The AI declined this content.'));
    if (stop === 'max_tokens') throw aiTooLong();
    if (!stop) throw aiNetErr(); // 没收到结尾：连接中途断了
    try { return JSON.parse(text); } catch { throw aiBadJson(); }
  }
  let json = null, cut = false;
  try { json = await res.json(); } catch (e) { cut = e?.name !== 'SyntaxError'; }
  if (!res.ok) throw aiHttpErr(res.status, json?.error?.message ?? `HTTP ${res.status}`, model);
  if (cut) throw aiNetErr(); // 回答收到一半连接断了
  if (!json) throw aiBadJson();
  if (json.stop_reason === 'refusal') throw new AiError(tr('AI 拒绝处理该内容。', 'The AI declined this content.'));
  if (json.stop_reason === 'max_tokens') throw aiTooLong();
  const text = (json.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  try { return JSON.parse(text); } catch { throw aiBadJson(); }
}

/**
 * DeepSeek（OpenAI 那种 chat/completions 接口）：只收文字。JSON 的格式写进 system，打开 json_object 模式；
 * 模型不认 response_format 就去掉再发一次。图片（只有 deepseek-flash 能看）用 image_url 的 data URL 发。
 */
async function aiDeepseekJson(system, content, schema, maxTokens, onText = null) {
  const model = aiModel('deepseek'), key = aiKey('deepseek');
  // 只有文字时 content 是一个字符串；有图片时是 [文字, image_url…] 的列表（data URL）
  let user;
  if (typeof content === 'string') user = content;
  else if (content.every((b) => b.type === 'text')) user = content.map((b) => b.text).join('\n\n');
  else user = content.map((b) => {
    if (b.type === 'text') return { type: 'text', text: b.text };
    if (b.type === 'image' && b.source?.type === 'base64') { if (!aiDeepseekSeesImages(model)) throw new AiError(aiNoImagesMsg()); return { type: 'image_url', image_url: { url: `data:${b.source.media_type};base64,${b.source.data}` } }; }
    throw new AiError(aiNoFilesMsg());
  });
  const body = {
    model,
    messages: [
      { role: 'system', content: `${system}\n\n只输出 JSON（一个 json 对象），不要任何别的文字。它必须符合这个 JSON Schema：\n${JSON.stringify(schema)}` },
      { role: 'user', content: user },
    ],
    response_format: { type: 'json_object' },
    // DeepSeek 默认先"思考"再回答，思考的字数也算在 max_tokens 里：多给 32K 给思考用（用多少算多少钱），官方上限 384K
    max_tokens: Math.min(maxTokens + 32000, 393216),
    stream: !!onText,
  };
  const send = (b) => aiFetch('https://api.deepseek.com/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, body: JSON.stringify(b),
  });
  let res;
  try {
    res = await send(body);
    if (res.status === 400) {
      const text = await res.clone().text();
      if (/response_format|json_object/i.test(text)) { const { response_format, ...plain } = body; res = await send(plain); }
    }
  } catch { throw aiNetErr(); }
  if (onText && res.ok) {
    // 流式：一行一个 "data: {…}"，choices[0].delta.content 是新写出的字，最后是 "data: [DONE]"
    let text = '', finish = '', ended = false;
    await aiReadSse(res, (data) => {
      if (data === '[DONE]') { ended = true; return; }
      let ev; try { ev = JSON.parse(data); } catch { return; }
      const c = ev.choices?.[0];
      if (c?.delta?.content) { text += c.delta.content; onText(text); }
      if (c?.finish_reason) finish = c.finish_reason;
    });
    if (finish === 'length') throw aiTooLong();
    if (finish === 'content_filter') throw new AiError(tr('AI 拒绝处理该内容。', 'The AI declined this content.'));
    if (!finish && !ended) throw aiNetErr();
    try { return JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); } catch { throw aiBadJson(); }
  }
  let json = null, cut = false;
  try { json = await res.json(); } catch (e) { cut = e?.name !== 'SyntaxError'; }
  if (!res.ok) throw aiHttpErr(res.status, json?.error?.message ?? `HTTP ${res.status}`, model);
  if (cut) throw aiNetErr(); // 回答收到一半连接断了
  const choice = json?.choices?.[0];
  if (choice?.finish_reason === 'length') throw aiTooLong();
  if (choice?.finish_reason === 'content_filter') throw new AiError(tr('AI 拒绝处理该内容。', 'The AI declined this content.'));
  const text = String(choice?.message?.content ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(text); } catch { throw aiBadJson(); }
}
