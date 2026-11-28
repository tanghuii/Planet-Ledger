// 按 Unicode 类别写的正则（\p{L}、\p{Script=Han}…）：手机上的微信小程序（安卓）的 JS 引擎不认，一用就报错，点什么都没反应。
// 所以代码里不直接写 /\p{...}/u：用 uRe 先试着建，建不了就换成常用字符范围的写法。
// （打包小程序时 tools/build-mp.js 会检查，代码里再出现 \p{ 就报错。）
'use strict';
function uRe(src, flags, fallback) {
  try { return new RegExp(src, flags); } catch { return new RegExp(fallback, String(flags || '').replace('u', '')); }
}
/** 汉字 */
const RE_HAN = uRe('\\p{Script=Han}', 'u', '[\\u2E80-\\u2FDF\\u3005\\u3007\\u3021-\\u3029\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]');
/** 字母（含汉字、假名、韩文） */
const RE_LETTER = uRe('\\p{L}', 'u', '[A-Za-z\\u00AA\\u00B5\\u00BA\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u024F\\u0370-\\u03FF\\u0400-\\u04FF\\u0590-\\u06FF\\u0E00-\\u0E7F\\u1E00-\\u1FFF\\u3040-\\u30FF\\u3105-\\u312F\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uAC00-\\uD7AF\\uF900-\\uFAFF\\uFF21-\\uFF3A\\uFF41-\\uFF5A]');
/** 字母、数字或下划线 */
const RE_WORDCHAR = uRe('[\\p{L}\\p{N}_]', 'u', '[0-9_A-Za-z\\u00AA\\u00B5\\u00BA\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u024F\\u0370-\\u03FF\\u0400-\\u04FF\\u0590-\\u06FF\\u0660-\\u0669\\u0E00-\\u0E7F\\u1E00-\\u1FFF\\u2160-\\u2188\\u3007\\u3040-\\u30FF\\u3105-\\u312F\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uAC00-\\uD7AF\\uF900-\\uFAFF\\uFF10-\\uFF19\\uFF21-\\uFF3A\\uFF41-\\uFF5A]');
