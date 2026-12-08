// Buckly - © 2026 Buckly. All rights reserved.
// profiles (like netflix). every profile has its own money, pin and receipts, all on this device only

// keep the app hidden until we know what to show (landing, setup, login...)
document.documentElement.classList.add('locked');

const Profiles = (() => {
  const IDX = 'buckme:profiles';
  const ACT = 'buckme:active';
  const COLORS = ['#8b3dff', '#ff3d8b', '#12c2ad', '#ff7a1a', '#3d7bff', '#22c55e', '#e0a81d', '#2a2a2e'];
  const EMOJIS = ['😎', '🤑', '💸', '🦩', '🌴', '🏎️', '🔥', '👑', '🐊', '🎮', '💜', '⭐'];
  const USER_MAX = 15;

  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // names people cant use, so nobody can pretend to be buckly
  // catches tricks like "Buck1y", "b.u.c.k.l.y", "buuuckly", "bukly_official"
  const BLOCK_ROOTS = ['buckly', 'buckme', 'bukly', 'bukme', 'bukli', 'buckli', 'bucklee', 'buklee'];
  const BLOCK_USER = ['admin', 'administrator', 'support', 'official', 'staff', 'moderator', 'verified', 'helpdesk', 'customerservice', 'security', 'billing'];
  const BLOCK_USER_EXACT = ['mod', 'mods', 'help', 'team', 'root', 'system', 'owner', 'dev', 'devs', 'bank', 'app'];
  function squash(s) {
    const leet = { '0': 'o', '1': 'l', '!': 'l', '|': 'l', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '6': 'b', 'v': 'u' };
    let t = String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    t = t.replace(/[01!|34@5$786v]/g, c => leet[c]).replace(/[^a-z]/g, '');
    t = t.replace(/ck/g, 'k').replace(/(.)\1+/g, '$1').replace(/ie|ee|ey|i$/g, 'y');
    return t;
  }
  // returns a reason, or '' if its fine. kind is 'name' or 'user'
  function reserved(s, kind) {
    const t = squash(s);
    if (!t) return '';
    const roots = BLOCK_ROOTS.map(squash);
    if (roots.some(r => t.includes(r))) return kind === 'user' ? 'That username isn\'t available' : 'That name isn\'t available';
    if (kind === 'user') {
      const plain = String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (BLOCK_USER_EXACT.includes(plain) || BLOCK_USER.some(w => t.includes(squash(w)))) return 'That username isn\'t available';
    }
    return '';
  }

  const cleanUser = s => String(s || '').toLowerCase().replace(/^@+/, '').replace(/\s+/g, '').replace(/[^a-z0-9_.]/g, '').slice(0, USER_MAX);

  function load() {
    try {
      const l = JSON.parse(localStorage.getItem(IDX) || '[]');
      return Array.isArray(l) ? l.filter(p => p && p.id && p.key) : [];
    } catch (e) { return []; }
  }
  function save() { try { localStorage.setItem(IDX, JSON.stringify(list)); } catch (e) {} }

  // the first profile uses the old storage spots so anyone who already used Buckly keeps their stuff
  function freshMain() {
    let had = false, name = '';
    try {
      const raw = localStorage.getItem('buckme:v2') || localStorage.getItem('buckme:v1');
      if (raw) {
        const d = JSON.parse(raw);
        had = !!(d && ((d.tx && d.tx.length) || d.name));
        name = (d && d.name) || '';
      }
    } catch (e) {}
    return {
      id: 'main', key: 'buckme:v2', lockKey: 'buckme:lock', db: 'buckme-receipts',
      name, username: cleanUser(name), avatar: { color: COLORS[0], emoji: '', photo: '' },
      setup: had, created: Date.now()
    };
  }

  let list = load();
  if (!list.length) { list = [freshMain()]; save(); }

  let activeId = null;
  try { activeId = localStorage.getItem(ACT); } catch (e) {}
  if (!list.some(p => p.id === activeId)) activeId = list[0].id;

  const current = () => list.find(p => p.id === activeId);
  const all = () => list.slice();

  function update(patch, id) {
    const p = list.find(x => x.id === (id || activeId));
    if (!p) return;
    if (patch.username != null) patch.username = cleanUser(patch.username);
    if (patch.name != null) patch.name = String(patch.name).trim().slice(0, 24);
    Object.assign(p, patch);
    save();
  }

  // switching = reload with the other profile (keeps everything clean)
  function switchTo(id) {
    try {
      localStorage.setItem(ACT, id);
      sessionStorage.setItem('buckme:picked', id);
    } catch (e) {}
    history.replaceState(null, '', location.pathname + '#home');
    location.reload();
  }

  function add() {
    const id = newId();
    const p = {
      id, key: 'buckme:p:' + id, lockKey: 'buckme:lock:' + id, db: 'buckme-receipts-' + id,
      name: '', username: '', avatar: { color: COLORS[list.length % COLORS.length], emoji: '', photo: '' },
      setup: false, created: Date.now()
    };
    list.push(p);
    save();
    return p;
  }

  function remove(id) {
    const p = list.find(x => x.id === id);
    if (!p) return;
    try {
      localStorage.removeItem(p.key);
      localStorage.removeItem(p.lockKey);
      if (p.id === 'main') localStorage.removeItem('buckme:v1');
    } catch (e) {}
    try { indexedDB.deleteDatabase(p.db); } catch (e) {}
    list = list.filter(x => x.id !== id);
    if (!list.length) list = [{ ...freshMain(), setup: false, name: '', username: '' }];
    save();
  }

  const hasPin = p => { try { return !!localStorage.getItem(p.lockKey); } catch (e) { return false; } };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function avatarHTML(p, cls) {
    const a = (p && p.avatar) || {};
    const color = a.color || COLORS[0];
    let inner;
    if (a.photo) inner = `<img src="${a.photo}" alt="">`;
    else if (a.emoji) inner = `<span class="pav-e">${a.emoji}</span>`;
    else inner = esc(((p && p.name) || '?').trim()[0] || '?').toUpperCase();
    return `<span class="pav ${cls || ''}" style="background:${color}">${inner}</span>`;
  }

  // square crop + shrink a photo so it fits in storage
  async function photoFrom(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      const c = document.createElement('canvas');
      c.width = c.height = 200;
      c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 200, 200);
      return c.toDataURL('image/jpeg', 0.8);
    } finally { URL.revokeObjectURL(url); }
  }

  return { current, all, update, switchTo, add, remove, hasPin, avatarHTML, photoFrom, cleanUser, reserved, COLORS, EMOJIS, USER_MAX };
})();