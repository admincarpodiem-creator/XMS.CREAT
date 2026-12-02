/* Repère le texte visible dans les chaînes d'un script : littéraux '…', "…" et `…`, hors balises HTML et hors ${…}.
   Renvoie des segments {start, end} dans le source, pour vérifier ou corriger sans toucher au code. */
export function textSegments(src) {
  const segs = []; let i = 0; const n = src.length;
  const regexAllowed = () => { let j = i - 1; while (j >= 0 && /\s/.test(src[j])) j--; return j < 0 || '(,=:[!&|?{};+-*%<>~^'.includes(src[j]) || /\breturn$/.test(src.slice(Math.max(0, j - 6), j + 1)); };
  function skipRegex() { i++; let cls = false; while (i < n) { const c = src[i]; if (c === '\\') { i += 2; continue; } if (c === '[') cls = true; else if (c === ']') cls = false; else if (c === '/' && !cls) { i++; break; } else if (c === '\n') break; i++; } while (/[a-z]/i.test(src[i] || '')) i++; }
  function code(stopAtBrace) {
    let depth = 0;
    while (i < n) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2) + 2; if (i < 2) i = n; continue; }
      if (c === '/' && regexAllowed()) { skipRegex(); continue; }
      if (c === "'" || c === '"') { str(c); continue; }
      if (c === '`') { tpl(); continue; }
      if (stopAtBrace) { if (c === '{') depth++; else if (c === '}') { if (depth === 0) { i++; return; } depth--; } }
      i++;
    }
  }
  function str(q) { i++; const s = i; while (i < n && src[i] !== q) { if (src[i] === '\\') i++; i++; } segs.push({ start: s, end: i, q }); i++; }
  function tpl() { i++; let s = i; while (i < n && src[i] !== '`') { if (src[i] === '\\') { i += 2; continue; } if (src[i] === '$' && src[i + 1] === '{') { segs.push({ start: s, end: i, q: '`' }); i += 2; code(true); s = i; continue; } i++; } segs.push({ start: s, end: i, q: '`' }); i++; }
  code(false);
  // Retire les parties situées dans des balises, en suivant l'état d'une chaîne à l'autre.
  const out = []; let inTag = false;
  for (const g of segs) {
    let a = g.start;
    for (let k = g.start; k < g.end; k++) {
      const c = src[k];
      if (!inTag && c === '<' && /[a-z\/!]/i.test(src[k + 1] || '')) { if (k > a) out.push({ start: a, end: k, q: g.q }); inTag = true; }
      else if (inTag && c === '>') { inTag = false; a = k + 1; }
    }
    if (!inTag && g.end > a) out.push({ start: a, end: g.end, q: g.q });
    if (g.q !== '`') inTag = false;
  }
  const technical = /\\r\\n|charset=|Content-Type|multipart|application\/|https?:\/\/|=\s*$/;
  return out.filter(x => { const t = src.slice(x.start, x.end); return /\p{L}{2,}/u.test(t) && (/\s/.test(t) || /\p{L}\\?'\p{L}/u.test(t)) && !technical.test(t); });
}

const NB = ' ', NNB = ' ';
export const RULES = [
  ['apostrophe droite entre deux lettres', /(\p{L})\\?'(\p{L})/gu, '$1’$2'],
  ['espace avant une virgule ou un point', /(\p{L}) ([,.])(?=\s|$)/gu, '$1$2'],
  ['deux-points sans espace insécable', /(\S)[  ]?:(?=\s|$)/gu, `$1${NB}:`],
  ['; ! ? sans espace fine insécable', /([\p{L}\d)»])[   ]?([;!?])(?=\s|$)/gu, `$1${NNB}$2`],
  ['guillemet ouvrant sans espace insécable', /« ?(?=\S)/g, `«${NB}`],
  ['guillemet fermant sans espace insécable', /(\S) ?»/g, `$1${NB}»`],
  ['double espace', /(\S)  +(?=\S)/g, '$1 ']
];
export function lint(src) {
  const issues = [];
  for (const s of textSegments(src)) {
    const t = src.slice(s.start, s.end).replace(/&nbsp;/g, NB).replace(/&\w+;|&#\d+;/g, 'X');
    for (const [name, re, rep] of RULES) for (const m of t.matchAll(re)) if (m[0] !== m[0].replace(new RegExp(re.source, re.flags.replace('g', '')), rep)) issues.push(`${name} : « ${t.slice(Math.max(0, m.index - 20), m.index + m[0].length + 20).trim()} »`);
  }
  return issues;
}
export function fix(src) {
  const segs = textSegments(src).sort((a, b) => b.start - a.start);
  for (const s of segs) {
    let t = src.slice(s.start, s.end);
    if (/&\w+;|&#\d+;/.test(t)) continue;
    for (const [, re, rep] of RULES) t = t.replace(re, rep);
    if (s.q !== "'") t = t; // l'apostrophe typographique n'a jamais besoin d'échappement
    src = src.slice(0, s.start) + t + src.slice(s.end);
  }
  return src;
}
