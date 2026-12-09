// Buckly - © 2026 Buckly. All rights reserved.
// languages. the app is written in english, and this swaps every bit of text into the
// chosen language right before it shows on screen (so nothing else has to know about it)
// add a language: make a file like i18n-fr.js that calls I18N.add('xx', {...})

const I18N = (() => {
  const KEY = 'buckly:lang';
  const NAMES = { auto: 'Match my phone', en: 'English', fr: 'Français' };
  const LOCALE = { en: 'en-CA', fr: 'fr-CA' };
  let pref = 'auto';
  try { pref = localStorage.getItem(KEY) || 'auto'; } catch (e) {}
  const sys = /^fr/i.test((navigator.languages && navigator.languages[0]) || navigator.language || 'en') ? 'fr' : 'en';
  const lang = () => (pref === 'auto' ? sys : (LOCALE[pref] ? pref : 'en'));
  const locale = () => LOCALE[lang()];
  const on = () => lang() !== 'en';

  // per language: exact text, longer bits that include tags, and patterns for text with numbers/names in it
  const D = {};
  const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const encode = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  function add(l, pack) {
    const d = D[l] || (D[l] = { exact: new Map(), full: [], seg: [], html: [] });
    for (const [en, tr] of Object.entries(pack.exact || {})) {
      d.exact.set(en, tr);
      if (decode(en) !== en) d.exact.set(decode(en), decode(tr));
      if (encode(en) !== en) d.exact.set(encode(en), encode(tr));
      const apos = en.replace(/'/g, '&#39;');
      if (apos !== en) d.exact.set(apos, tr.replace(/'/g, '&#39;'));
    }
    for (const [en, tr] of pack.full || []) {
      d.full.push([en, tr]);
      const e2 = en.replace(/'/g, '&#39;');
      if (e2 !== en) d.full.push([e2, tr.replace(/'/g, '&#39;')]);
    }
    d.full.sort((a, b) => b[0].length - a[0].length);
    for (const p of pack.seg || []) d.seg.push(p);
    for (const p of pack.html || []) d.html.push(p);
  }

  // collector for finding text that still needs translating (dev only)
  let missing = null;
  function track(s) { if (missing && /[a-z]{3,}/i.test(s) && !/^[\d\s$€£.,:+\-•%/()]+$/.test(s)) missing.add(s); }

  // one piece of plain text
  function seg(s) {
    if (!on() || !s) return s;
    const d = D[lang()];
    if (!d) return s;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    const core = m[2];
    if (!core || (!/[A-Za-z]/.test(core) && !/\$\d/.test(core))) return s;
    let t = d.exact.get(core);
    if (t == null) {
      for (const [re, rep] of d.seg) {
        re.lastIndex = 0;
        if (re.test(core)) { re.lastIndex = 0; t = core.replace(re, typeof rep === 'function' ? (...a) => rep(...a) : rep); break; }
      }
    }
    if (t == null && core.includes(' · ')) {
      const parts = core.split(' · ');
      const tr = parts.map(p => seg(p));
      if (tr.some((x, i) => x !== parts[i])) t = tr.join(' · ');
    }
    if (t == null) { track(core); return s; }
    return m[1] + t + m[3];
  }

  // a chunk of html
  function html(str) {
    if (!on() || typeof str !== 'string' || !str) return str;
    const d = D[lang()];
    if (!d) return str;
    // <!--raw-->...<!--/raw--> is already in the right language (Learn lessons)
    if (str.includes('<!--raw-->')) return str.split(/(<!--raw-->[\s\S]*?<!--\/raw-->)/).map(p => (p.startsWith('<!--raw-->') ? p : html(p))).join('');
    let s = str;
    for (const [en, tr] of d.full) if (s.includes(en)) s = s.split(en).join(tr);
    for (const [re, rep] of d.html) { re.lastIndex = 0; s = s.replace(re, rep); }
    if (s.indexOf('<') < 0) return seg(s);
    s = s.replace(/^([^<]+)/, t => seg(t));
    s = s.replace(/>([^<>]+)</g, (a, t) => '>' + seg(t) + '<');
    s = s.replace(/>([^<>]+)$/, (a, t) => '>' + seg(t));
    s = s.replace(/\b(placeholder|aria-label|title|alt)="([^"]*)"/g, (a, k, v) => `${k}="${seg(v)}"`);
    return s;
  }
  // plain text (pop ups, buttons changed with textContent, pictures we draw)
  function t(str) {
    if (!on() || typeof str !== 'string') return str;
    const d = D[lang()];
    if (!d) return str;
    let s = str;
    for (const [en, tr] of d.full) if (s.includes(en)) s = s.split(en).join(decode(tr));
    return seg(s);
  }

  // ---------- hook into the page so every bit of text goes through here ----------
  function hook() {
    if (!on()) return;
    const IH = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    Object.defineProperty(Element.prototype, 'innerHTML', { configurable: true, get() { return IH.get.call(this); }, set(v) { IH.set.call(this, this.tagName === 'SCRIPT' || this.tagName === 'STYLE' ? v : html(v)); } });
    const OH = Object.getOwnPropertyDescriptor(Element.prototype, 'outerHTML');
    Object.defineProperty(Element.prototype, 'outerHTML', { configurable: true, get() { return OH.get.call(this); }, set(v) { OH.set.call(this, html(v)); } });
    const IA = Element.prototype.insertAdjacentHTML;
    Element.prototype.insertAdjacentHTML = function (p, h) { return IA.call(this, p, html(h)); };
    const TC = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
    Object.defineProperty(Node.prototype, 'textContent', { configurable: true, get() { return TC.get.call(this); }, set(v) { TC.set.call(this, this.nodeType === 1 && this.tagName !== 'STYLE' && this.tagName !== 'SCRIPT' && typeof v === 'string' ? t(v) : v); } });
    const SA = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (k, v) { return SA.call(this, k, /^(aria-label|placeholder|title|alt)$/.test(k) && typeof v === 'string' ? seg(v) : v); };
    // text drawn into pictures (share cards, wrapped, invite stories)
    if (window.CanvasRenderingContext2D) {
      const FT = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { return FT.call(this, typeof s === 'string' ? t(s) : s, ...a); };
    }
    const TI = Object.getOwnPropertyDescriptor(Document.prototype, 'title');
    if (TI && TI.set) Object.defineProperty(document, 'title', { configurable: true, get() { return TI.get.call(document); }, set(v) { TI.set.call(document, t(v)); } });
    // things already in index.html (tab names, header buttons)
    const fix = () => {
      document.documentElement.lang = lang();
      document.querySelectorAll('body *').forEach(el => {
        if (el.closest('script,style,svg')) return;
        for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) n.nodeValue = seg(n.nodeValue);
        for (const a of ['aria-label', 'placeholder', 'title', 'alt']) if (el.hasAttribute(a)) el.setAttribute(a, el.getAttribute(a));
      });
      document.title = document.title;
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fix); else fix();
  }

  function set(p) {
    try { localStorage.setItem(KEY, p); } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search + location.hash);
    location.reload();
  }

  document.documentElement.lang = lang();
  // language buttons anywhere (landing page, setup)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-setlang]');
    if (b) { e.preventDefault(); set(b.dataset.setlang); }
  });
  return {
    lang, locale, on, add, html, t, seg, hook, set, NAMES,
    get pref() { return pref; },
    collect() { missing = new Set(); return missing; }
  };
})();