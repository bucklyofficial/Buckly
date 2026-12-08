// Buckly - © 2026 Buckly. All rights reserved.
// backups + moving to another device
// backups can be locked with a password (AES-256, the key comes from your password, we never see it)
// move links carry the data inside the link itself (after the #), so it never touches a server

const Backup = (() => {
  const ITER = 310000;
  const LINK_HOURS = 24;
  const QR_MAX = 1900; // longer than this and phone cameras struggle to scan it
  const enc = new TextEncoder(), dec = new TextDecoder();

  // ---------- bytes helpers ----------
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const b64url = u8 => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64url = s => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));

  async function gzip(u8) {
    if (typeof CompressionStream === 'undefined') return null;
    const r = new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip')));
    return new Uint8Array(await r.arrayBuffer());
  }
  async function gunzip(u8) {
    const r = new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip')));
    return new Uint8Array(await r.arrayBuffer());
  }
  async function keyFrom(pw, salt, iter = ITER) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  // ---------- what goes in a backup ----------
  const blobToData = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  const dataToBlob = d => fetch(d).then(r => r.blob());

  async function receiptsInfo() {
    const ids = Store.state.tx.filter(t => t.receipt).map(t => t.id);
    let size = 0, n = 0;
    for (const id of ids) { try { const bl = await Receipts.get(id); if (bl) { size += bl.size; n++; } } catch (e) {} }
    return { n, size };
  }

  async function build(withReceipts) {
    const p = Profiles.current();
    const out = {
      app: 'buckly', kind: 'backup', v: 3, created: Date.now(),
      profile: { name: p.name, username: p.username, avatar: p.avatar, kind: p.kind || 'adult' },
      data: JSON.parse(Store.exportJSON())
    };
    if (withReceipts) {
      out.receipts = {};
      for (const t of Store.state.tx.filter(x => x.receipt)) {
        try { const bl = await Receipts.get(t.id); if (bl) out.receipts[t.id] = await blobToData(bl); } catch (e) {}
      }
    }
    return out;
  }

  // turns a backup into text. with a password its locked, without one its plain
  async function pack(obj, pw) {
    const raw = enc.encode(JSON.stringify(obj));
    if (!pw) return JSON.stringify(obj);
    const z = await gzip(raw);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await keyFrom(pw, salt);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, z || raw));
    return JSON.stringify({ app: 'buckly', kind: 'locked', v: 3, z: !!z, iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct), created: obj.created, exp: obj.exp || 0 });
  }

  // reads a backup file or move link. throws 'pw' if it needs a password, 'badpw' if its wrong
  async function unpack(text, pw) {
    let o;
    try { o = JSON.parse(text); } catch (e) { throw new Error('bad'); }
    if (o && o.kind === 'locked') {
      if (o.exp && Date.now() > o.exp) throw new Error('expired');
      if (!pw) throw new Error('pw');
      let plain;
      try {
        const key = await keyFrom(pw, unb64(o.salt), o.iter || ITER);
        plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.ct)));
      } catch (e) { throw new Error('badpw'); }
      if (o.z) plain = await gunzip(plain);
      o = JSON.parse(dec.decode(plain));
    }
    if (o && o.kind === 'backup' && o.data) return o;
    // old backups (just the money data)
    if (o && (o.app === 'buckly' || o.app === 'buckme' || Array.isArray(o.tx))) return { app: 'buckly', kind: 'backup', v: 2, created: Date.parse(o.exported) || 0, profile: null, data: o };
    throw new Error('bad');
  }

  const isLocked = text => { try { return JSON.parse(text).kind === 'locked'; } catch (e) { return false; } };

  // ---------- putting a backup onto this device ----------
  function idbPut(dbName, entries) {
    return new Promise((res, rej) => {
      const r = indexedDB.open(dbName, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('r');
      r.onerror = () => rej(r.error);
      r.onsuccess = () => {
        const d = r.result;
        const t = d.transaction('r', 'readwrite');
        const s = t.objectStore('r');
        s.clear();
        for (const [k, v] of entries) s.put(v, k);
        t.oncomplete = () => { d.close(); res(); };
        t.onerror = () => rej(t.error);
      };
    });
  }

  async function apply(b, mode) {
    const data = { ...b.data, app: 'buckly', backupAt: b.created || Date.now(), backupSnooze: 0 };
    const receipts = [];
    for (const [id, d] of Object.entries(b.receipts || {})) { try { receipts.push([id, await dataToBlob(d)]); } catch (e) {} }
    const pr = b.profile || {};
    const patch = { setup: true };
    if (pr.name) patch.name = pr.name;
    if (pr.username) patch.username = pr.username;
    if (pr.avatar) patch.avatar = pr.avatar;
    if (pr.kind) patch.kind = pr.kind;
    if (!patch.name && data.name) { patch.name = data.name; patch.username = data.name; }
    let id;
    if (mode === 'new') {
      const p = Profiles.add();
      id = p.id;
      localStorage.setItem(p.key, JSON.stringify({ ...data, v: 2 }));
      if (receipts.length) await idbPut(p.db, receipts);
      // agreed carries over from whoever is using it now
      const me = Profiles.current();
      if (me.agreed) { patch.agreed = me.agreed; patch.agreedAt = me.agreedAt; }
      Profiles.update(patch, id);
    } else {
      const p = Profiles.current();
      id = p.id;
      Store.importJSON(JSON.stringify(data));
      try { await idbPut(p.db, receipts); } catch (e) {}
      Profiles.update(patch, id);
    }
    try { sessionStorage.setItem('buckme:restored', '1'); sessionStorage.setItem('buckme:picked', id); localStorage.setItem('buckme:active', id); } catch (e) {}
    history.replaceState(null, '', location.pathname + '#home');
    location.reload();
  }

  // ---------- keep the browser from clearing it ----------
  async function persisted() {
    try { return !!(navigator.storage && navigator.storage.persisted && await navigator.storage.persisted()); } catch (e) { return false; }
  }
  async function protect() {
    try { return !!(navigator.storage && navigator.storage.persist && await navigator.storage.persist()); } catch (e) { return false; }
  }

  // ---------- reminder ----------
  const DAY = 864e5;
  function ago(ts) {
    const d = Math.floor((Date.now() - ts) / DAY);
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago';
  }
  // should home show "back up your buckly"?
  function due() {
    const s = Store.state;
    if (s.kid) return null;
    if (s.tx.length < 5 || Date.now() < (s.backupSnooze || 0)) return null;
    const firstAt = Math.min(...s.tx.map(t => t.created || Date.now()));
    if (!s.backupAt) return Date.now() - firstAt > 3 * DAY ? 'You haven\'t backed up yet' : null;
    if (Date.now() - s.backupAt < 14 * DAY) return null;
    const newer = s.tx.some(t => (t.created || 0) > s.backupAt);
    return newer ? 'Last backup ' + ago(s.backupAt) : null;
  }
  function snooze() { Store.set('backupSnooze', Date.now() + 7 * DAY); }
  function done() { Store.set('backupAt', Date.now()); Store.set('backupSnooze', 0); }

  // ---------- move link ----------
  // link = z.exp.salt.iv.data (all url safe), much shorter than a file
  async function makeLink(pw) {
    const b = await build(false);
    b.exp = Date.now() + LINK_HOURS * 3600e3;
    const o = JSON.parse(await pack(b, pw));
    const code = [o.z ? '1' : '0', o.exp.toString(36), b64url(unb64(o.salt)), b64url(unb64(o.iv)), b64url(unb64(o.ct))].join('.');
    return location.origin + location.pathname + '#move=' + code;
  }
  // pulls the move code out of a link and turns it back into a locked backup (or returns null)
  function extract(text) {
    const m = /#move=([01])\.([0-9a-z]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)/.exec(String(text || ''));
    if (!m) return null;
    try {
      return JSON.stringify({ app: 'buckly', kind: 'locked', v: 3, z: m[1] === '1', iter: ITER, exp: parseInt(m[2], 36),
        salt: b64(unb64url(m[3])), iv: b64(unb64url(m[4])), ct: b64(unb64url(m[5])) });
    } catch (e) { return null; }
  }

  function qrSVG(text) {
    if (typeof qrcode === 'undefined' || text.length > QR_MAX) return '';
    try {
      const q = qrcode(0, 'L');
      q.addData(text);
      q.make();
      const n = q.getModuleCount();
      let path = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) path += `M${c + 4} ${r + 4}h1v1h-1z`;
      return `<svg class="qr" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
    } catch (e) { return ''; }
  }

  return { build, pack, unpack, isLocked, apply, persisted, protect, due, snooze, done, ago, receiptsInfo, makeLink, extract, qrSVG, LINK_HOURS };
})();