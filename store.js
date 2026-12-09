// Buckly - © 2026 Buckly. All rights reserved.
// saving + money maths. all saved on the device, no server

const CATS = {
  out: [
    { id: 'food', label: 'Food', color: '#ff8a3d' },
    { id: 'transport', label: 'Transport', color: '#3da5ff' },
    { id: 'shopping', label: 'Shopping', color: '#ff4f9a' },
    { id: 'bills', label: 'Bills', color: '#ffc83d' },
    { id: 'fun', label: 'Fun', color: '#33d17a' },
    { id: 'health', label: 'Health', color: '#2ed3c6' },
    { id: 'other', label: 'Other', color: '#8e869e' }
  ],
  in: [
    { id: 'paycheck', label: 'Paycheck', color: '#33d17a' },
    { id: 'deposit', label: 'Cash deposit', color: '#3da5ff' },
    { id: 'gotpaid', label: 'Got paid', color: '#ff4f9a' },
    { id: 'refund', label: 'Refund', color: '#ffc83d' },
    { id: 'other_in', label: 'Other', color: '#8e869e' }
  ]
};
// these ones are made by the app not picked by the user
const SPECIAL = {
  pay: { id: 'pay', label: 'Payments', color: '#8b3dff' },
  savings: { id: 'savings', label: 'Buck Yourself', color: '#8b3dff' },
  from_savings: { id: 'from_savings', label: 'From Family Savings', color: '#8b3dff' },
  payback: { id: 'payback', label: 'Paid back', color: '#33d17a' },
  pot: { id: 'pot', label: 'Savings pot', color: '#8b3dff' },
  from_pot: { id: 'from_pot', label: 'From savings pot', color: '#8b3dff' },
  allowance: { id: 'allowance', label: 'Allowance', color: '#33d17a' },
  chore: { id: 'chore', label: 'Chore', color: '#3da5ff' },
  bonus: { id: 'bonus', label: 'Bonus', color: '#ffc83d' },
  gift: { id: 'gift', label: 'Gift', color: '#ff4f9a' },
  match: { id: 'match', label: 'Parent match', color: '#8b3dff' }
};
// money moving between ur own accounts, not real spending
const MOVES = ['savings', 'from_savings', 'pot', 'from_pot'];

// app colours [main, dark, light]
const ACCENTS = {
  purple: ['#8b3dff', '#6a22e0', '#a66bff'],
  pink: ['#ff3d8b', '#d61f6b', '#ff70a9'],
  teal: ['#12c2ad', '#0a9484', '#45dcc9'],
  orange: ['#ff7a1a', '#d65f00', '#ff9c52'],
  blue: ['#3d7bff', '#1f55d6', '#71a0ff'],
  green: ['#22c55e', '#15963f', '#55db86']
};

// colour contrast helpers (so text is readable for everyone)
const Contrast = (() => {
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // nudge a colour darker (dir -1) or lighter (dir 1) until it reads well against bg
  function fit(col, bg, min, dir) {
    let c = col;
    for (let i = 0; i < 40 && ratio(c, bg) < min; i++) c = hex(rgb(c).map(v => (dir < 0 ? v * 0.95 : v + (255 - v) * 0.08)));
    return c;
  }
  return { ratio, fit };
})();

function applyTheme() {
  const s = Store.state;
  const root = document.documentElement;
  const light = s.theme === 'light' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  root.dataset.theme = light ? 'light' : 'dark';
  const a = ACCENTS[s.accent] || ACCENTS.purple;
  // buttons: darken the colour until white text on it is easy to read (WCAG AA, 4.5:1)
  const btn = Contrast.fit(a[0], '#ffffff', 4.5, -1);
  root.style.setProperty('--purple', btn);
  root.style.setProperty('--purple-2', Contrast.fit(a[1], '#ffffff', 4.5, -1));
  root.style.setProperty('--acc-hi', a[2]);
  // coloured text on the background (links, small labels)
  root.style.setProperty('--acc-text', light ? Contrast.fit(a[1], '#f4f2f8', 4.5, -1) : Contrast.fit(a[2], '#17131f', 4.5, 1));
  const n = parseInt(a[0].slice(1), 16);
  root.style.setProperty('--purple-soft', `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${light ? 0.12 : 0.16})`);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = light ? '#f4f2f8' : '#0e0b14';
  // text size (and "match my phone" reads the iphone's own text size setting)
  root.style.setProperty('--ts', String(TextSize.scale(s.textSize)));
  root.classList.toggle('calm', !!s.calm);
}

const TextSize = (() => {
  const SIZES = { s: 0.9, m: 1, l: 1.15, xl: 1.3 };
  let phone = null;
  function fromPhone() {
    if (phone != null) return phone;
    phone = 1;
    try {
      const t = document.createElement('span');
      t.style.cssText = 'font: -apple-system-body; position: absolute; visibility: hidden';
      t.textContent = 'a';
      document.documentElement.appendChild(t);
      const px = parseFloat(getComputedStyle(t).fontSize);
      t.remove();
      // iphone default is 17px. only apple supports this, everyone else stays at 1
      if (/iphone|ipad|ipod|macintosh/i.test(navigator.userAgent) && px && px !== 16) phone = Math.min(1.4, Math.max(0.9, px / 17));
    } catch (e) {}
    return Math.round(phone * 100) / 100;
  }
  const scale = k => (k === 'auto' || !SIZES[k] ? fromPhone() : SIZES[k]);
  return { scale, SIZES };
})();

// family savings goals, % of your own target
const MILESTONES = [
  { pct: 0.25, name: 'Buck Starter', card: 'silver' },
  { pct: 0.5, name: 'Half a Buck', card: 'gold' },
  { pct: 0.75, name: 'Rich as Buck', card: 'vice' },
  { pct: 1, name: 'Buckly Premium', card: 'black' }
];

const CARDS = {
  standard: { name: 'Standard', tier: 'Standard Checking' },
  silver: { name: 'Silver', tier: 'Silver Checking' },
  gold: { name: 'Gold', tier: 'Gold Checking' },
  vice: { name: 'Sunset', tier: 'Sunset Checking' },
  black: { name: 'Premium', tier: 'Buckly Premium' }
};

function catInfo(type, id) {
  if (SPECIAL[id]) return SPECIAL[id];
  const list = CATS[type] || CATS.out;
  return list.find(c => c.id === id) || list[list.length - 1];
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function todayISO(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function monthKey(iso) { return iso.slice(0, 7); }

// turns what u type into cents
function toCents(str) {
  const clean = String(str).trim().replace(/[^0-9.,]/g, '');
  if (!clean) return NaN;
  let n = clean;
  if (clean.includes('.') && clean.includes(',')) n = clean.replace(/,/g, '');
  else if (clean.includes(',')) n = /,\d{1,2}$/.test(clean) ? clean.replace(',', '.') : clean.replace(/,/g, '');
  const v = parseFloat(n);
  return Number.isFinite(v) ? Math.round(v * 100) : NaN;
}

const Store = (() => {
  // each profile saves in its own spot
  const KEY = Profiles.current().key;
  const OLD_KEY = Profiles.current().id === 'main' ? 'buckme:v1' : '__none__';
  const MAX = 100000000000; // max 1 billion
  const listeners = new Set();
  const defaults = () => ({
    v: 2, name: '', currency: '$', budget: 0,
    tx: [], savings: 0, target: 0, lockSavings: false,
    card: 'standard', unlocked: ['standard'],
    repeats: [], hideBal: false, sound: true, seen: 0,
    pots: [], theme: 'dark', accent: 'purple', iou: [], kid: null, parent: null, backupAt: 0, backupSnooze: 0, textSize: 'auto', calm: false, inbox: [], inboxStarted: false, inboxVer: '', learn: { done: {}, last: '' },
    last4: String(Math.floor(1000 + Math.random() * 9000))
  });

  const money = n => Math.max(0, Math.min(MAX, Math.round(Number(n) || 0)));

  function clean(d) {
    const s = defaults();
    if (!d || typeof d !== 'object') return s;
    if (typeof d.name === 'string') s.name = d.name.slice(0, 24);
    if (typeof d.currency === 'string' && d.currency.length && d.currency.length <= 4) s.currency = d.currency;
    s.budget = money(d.budget);
    s.savings = money(d.savings);
    s.target = money(d.target);
    s.lockSavings = d.lockSavings === true;
    s.hideBal = d.hideBal === true;
    s.sound = d.sound !== false;
    s.seen = Number(d.seen) || 0;
    s.backupAt = Number(d.backupAt) || 0;
    s.backupSnooze = Number(d.backupSnooze) || 0;
    if (['dark', 'light', 'auto'].includes(d.theme)) s.theme = d.theme;
    if (['auto', 's', 'm', 'l', 'xl'].includes(d.textSize)) s.textSize = d.textSize;
    s.calm = d.calm === true;
    s.inboxStarted = d.inboxStarted === true;
    s.inboxVer = typeof d.inboxVer === 'string' ? d.inboxVer.slice(0, 12) : '';
    if (Array.isArray(d.inbox)) {
      s.inbox = d.inbox.filter(x => x && typeof x.msg === 'string').slice(0, 60).map(x => ({
        id: String(x.id || uid()), t: Number(x.t) || Date.now(), msg: x.msg.slice(0, 160), kind: String(x.kind || 'info').slice(0, 12),
        read: x.read === true, key: String(x.key || '').slice(0, 80),
        go: x.go && typeof x.go === 'object' ? { a: String(x.go.a || '').slice(0, 30), id: String(x.go.id || '').slice(0, 40), tab: String(x.go.tab || '').slice(0, 12) } : null
      }));
    }
    if (d.learn && typeof d.learn === 'object' && d.learn.done && typeof d.learn.done === 'object') {
      const done = {};
      for (const [k, v] of Object.entries(d.learn.done).slice(0, 400)) if (/^[a-z0-9-]{1,40}$/.test(k)) done[k] = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
      s.learn = { done, last: /^[a-z0-9-]{1,40}$/.test(d.learn.last) ? d.learn.last : '' };
    }
    if (ACCENTS[d.accent]) s.accent = d.accent;
    // kid mode + parent stuff (family.js looks after whats inside)
    if (d.kid && typeof d.kid === 'object') {
      s.kid = { chores: [], asks: [], badges: [], lessons: [], used: [], match: { p: 0, c: 0, used: {} }, ...d.kid };
      ['chores', 'asks', 'badges', 'lessons', 'used'].forEach(k => { if (!Array.isArray(s.kid[k])) s.kid[k] = []; });
    }
    if (d.parent && typeof d.parent === 'object') s.parent = { kids: [], ...d.parent };
    if (s.parent && !Array.isArray(s.parent.kids)) s.parent.kids = [];
    if (Array.isArray(d.iou)) {
      s.iou = d.iou.filter(x => x && typeof x.from === 'string' && Number.isFinite(x.amount) && x.amount > 0).map(x => ({
        id: String(x.id || uid()), req: String(x.req || ''), from: x.from.slice(0, 30), amount: money(x.amount),
        note: String(x.note || '').slice(0, 60), cur: String(x.cur || '').slice(0, 4),
        date: /^\d{4}-\d{2}-\d{2}$/.test(x.date) ? x.date : todayISO(), paid: x.paid === true
      }));
    }
    if (Array.isArray(d.pots)) {
      s.pots = d.pots.filter(p => p && typeof p.name === 'string').map(p => ({
        id: String(p.id || uid()), name: p.name.slice(0, 30), target: money(p.target), saved: money(p.saved)
      }));
    }
    if (Array.isArray(d.repeats)) {
      s.repeats = d.repeats
        .filter(r => r && ['in', 'out', 'pay'].includes(r.kind) && Number.isFinite(r.amount) && r.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(r.next))
        .map(r => ({
          id: String(r.id || uid()), kind: r.kind, amount: money(r.amount), cat: String(r.cat || ''),
          note: String(r.note || '').slice(0, 60), to: String(r.to || '').slice(0, 30),
          every: r.every === 'week' ? 'week' : r.every === '2week' ? '2week' : 'month',
          day: Math.min(31, Math.max(1, Number(r.day) || Number(r.next.slice(8)))), next: r.next
        }));
    }
    if (/^\d{4}$/.test(d.last4)) s.last4 = d.last4;
    if (Array.isArray(d.unlocked)) s.unlocked = ['standard', ...d.unlocked.filter(c => CARDS[c] && c !== 'standard')];
    if (CARDS[d.card] && s.unlocked.includes(d.card)) s.card = d.card;
    if (Array.isArray(d.tx)) {
      s.tx = d.tx
        .filter(t => t && (t.type === 'in' || t.type === 'out') && Number.isFinite(t.amount) && t.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.date))
        .map(t => ({
          id: String(t.id || uid()), type: t.type, amount: money(t.amount),
          cat: String(t.cat || ''), note: String(t.note || '').slice(0, 60), to: String(t.to || '').slice(0, 30),
          date: t.date, created: Number(t.created) || Date.now(),
          owed: t.owed === true, repaid: t.repaid === true, rep: t.rep ? String(t.rep) : '', of: t.of ? String(t.of) : '',
          pot: t.pot ? String(t.pot) : '', receipt: t.receipt === true
        }));
    }
    return s;
  }

  // old version had goals instead of family savings
  function fromV1(old) {
    const s = clean(old);
    const goals = Array.isArray(old.goals) ? old.goals : [];
    s.savings = money(goals.reduce((a, g) => a + (Number(g.saved) || 0), 0));
    s.target = money(goals.reduce((a, g) => a + (Number(g.target) || 0), 0));
    s.tx.forEach(t => { if (t.cat === 'sale' || t.cat === 'gift') t.cat = 'gotpaid'; });
    return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return clean(JSON.parse(raw));
      const old = localStorage.getItem(OLD_KEY);
      if (old) return fromV1(JSON.parse(old));
    } catch (e) {}
    return defaults();
  }

  let state = load();
  let newlyHit = [];

  function checkMilestones() {
    if (!state.target) return;
    for (const m of MILESTONES) {
      if (state.savings >= Math.round(state.target * m.pct) && !state.unlocked.includes(m.card)) {
        state.unlocked.push(m.card);
        newlyHit.push(m);
      }
    }
  }

  function commit() {
    checkMilestones();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* oh well */ }
    listeners.forEach(fn => fn());
  }

  // anything that just got unlocked (app.js shows the notification)
  function takeNewMilestones() { const m = newlyHit; newlyHit = []; return m; }

  function sortedTx() {
    return state.tx.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.created - a.created));
  }

  function checking() {
    return state.tx.reduce((sum, t) => sum + (t.type === 'in' ? t.amount : -t.amount), 0);
  }

  function monthTotals(mk) {
    let inn = 0, out = 0;
    for (const t of state.tx) {
      if (monthKey(t.date) !== mk || MOVES.includes(t.cat)) continue;
      if (t.type === 'in') inn += t.amount; else out += t.amount;
    }
    return { in: inn, out };
  }

  function spendByCat(mk) {
    const map = {};
    for (const t of state.tx) {
      if (t.type !== 'out' || monthKey(t.date) !== mk || MOVES.includes(t.cat)) continue;
      map[t.cat] = (map[t.cat] || 0) + t.amount;
    }
    return Object.entries(map).map(([cat, total]) => ({ cat, total })).sort((a, b) => b.total - a.total);
  }

  function nextMilestone() {
    if (!state.target) return null;
    for (const m of MILESTONES) {
      const amt = Math.round(state.target * m.pct);
      if (state.savings < amt) return { ...m, amount: amt, left: amt - state.savings };
    }
    return null;
  }

  // transactions
  function addTx(t) {
    state.tx.push({ id: uid(), created: Date.now(), note: '', to: '', ...t });
    commit();
  }
  function updateTx(id, patch) {
    const t = state.tx.find(x => x.id === id);
    if (t) { Object.assign(t, patch); commit(); }
  }
  function deleteTx(id) {
    const i = state.tx.findIndex(x => x.id === id);
    if (i < 0) return null;
    const [gone] = state.tx.splice(i, 1);
    // undo the savings side too
    if (gone.cat === 'savings') state.savings = Math.max(0, state.savings - gone.amount);
    if (gone.cat === 'from_savings') state.savings += gone.amount;
    potAdjust(gone, -1);
    // deleting a "paid back" means they owe u again
    if (gone.of) { const o = state.tx.find(x => x.id === gone.of); if (o) o.repaid = false; }
    commit();
    return gone;
  }
  function restoreTx(t) {
    state.tx.push(t);
    if (t.cat === 'savings') state.savings += t.amount;
    if (t.cat === 'from_savings') state.savings = Math.max(0, state.savings - t.amount);
    potAdjust(t, 1);
    if (t.of) { const o = state.tx.find(x => x.id === t.of); if (o) o.repaid = true; }
    commit();
  }

  // balance at the end of each day for the last few days (for the graph)
  function history(days) {
    const list = state.tx.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.created - b.created));
    const start = new Date(); start.setDate(start.getDate() - (days - 1));
    const startISO = todayISO(start);
    let bal = 0, i = 0;
    while (i < list.length && list[i].date < startISO) { bal += list[i].type === 'in' ? list[i].amount : -list[i].amount; i++; }
    const out = [];
    const d = new Date(start);
    for (let n = 0; n < days; n++) {
      const iso = todayISO(d);
      while (i < list.length && list[i].date <= iso) { bal += list[i].type === 'in' ? list[i].amount : -list[i].amount; i++; }
      out.push({ date: iso, bal });
      d.setDate(d.getDate() + 1);
    }
    return out;
  }

  // people who owe u
  function owed() { return state.tx.filter(t => t.owed && !t.repaid); }
  function paidBack(id) {
    const t = state.tx.find(x => x.id === id);
    if (!t || !t.owed || t.repaid) return;
    t.repaid = true;
    state.tx.push({ id: uid(), created: Date.now(), type: 'in', cat: 'payback', amount: t.amount, note: t.note, to: t.to, date: todayISO(), owed: false, repaid: false, rep: '', of: t.id });
    commit();
  }

  // repeats (bills, paychecks, subscriptions)
  function stepDate(r) {
    const [y, m, d] = r.next.split('-').map(Number);
    if (r.every === 'week' || r.every === '2week') {
      const dt = new Date(y, m - 1, d + (r.every === 'week' ? 7 : 14));
      return todayISO(dt);
    }
    // monthly, keep the same day (31st becomes last day on short months)
    const last = new Date(y, m + 1, 0).getDate();
    return todayISO(new Date(y, m, Math.min(r.day, last)));
  }
  function addRepeat(r) { state.repeats.push({ id: uid(), ...r }); commit(); }
  function updateRepeat(id, patch) {
    const r = state.repeats.find(x => x.id === id);
    if (r) { Object.assign(r, patch); commit(); }
  }
  function deleteRepeat(id) { state.repeats = state.repeats.filter(x => x.id !== id); commit(); }
  // adds anything thats due. returns how many got added
  function runRepeats() {
    const today = todayISO();
    let added = 0;
    for (const r of state.repeats) {
      let safety = 0;
      while (r.next <= today && safety++ < 60) {
        state.tx.push({
          id: uid(), created: Date.now() + added, type: r.kind === 'in' ? 'in' : 'out',
          cat: r.kind === 'pay' ? 'pay' : r.cat, amount: r.amount, note: r.note, to: r.kind === 'pay' ? r.to : '',
          date: r.next, owed: false, repaid: false, rep: r.id
        });
        r.next = stepDate(r);
        added++;
      }
    }
    if (added) commit();
    return added;
  }

  // next few days: what repeats will hit and what ur balance will be
  function forecast(days) {
    const today = todayISO();
    const end = new Date(); end.setDate(end.getDate() + days);
    const endISO = todayISO(end);
    const events = [];
    for (const r of state.repeats) {
      const copy = { ...r };
      let safety = 0;
      while (copy.next <= endISO && safety++ < 60) {
        if (copy.next > today) {
          events.push({ date: copy.next, name: r.kind === 'pay' ? 'Pay ' + (r.to || 'someone') : (r.note || catInfo(r.kind, r.cat).label), amount: r.kind === 'in' ? r.amount : -r.amount, kind: r.kind });
        }
        copy.next = stepDate(copy);
      }
    }
    events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.amount - a.amount));
    let bal = checking();
    let low = { bal, date: today };
    for (const e of events) {
      bal += e.amount;
      e.after = bal;
      if (bal < low.bal) low = { bal, date: e.date };
    }
    return { events, start: checking(), end: bal, low };
  }

  // spreadsheet export
  function exportCSV() {
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    const rows = [['Date', 'Type', 'Category', 'To', 'Note', 'Amount']];
    for (const t of sortedTx()) {
      rows.push([t.date, t.type === 'in' ? 'In' : 'Out', catInfo(t.type, t.cat).label, t.to, t.note, ((t.type === 'in' ? 1 : -1) * t.amount / 100).toFixed(2)]);
    }
    return rows.map(r => r.map(q).join(',')).join('\r\n');
  }

  // money u owe other people (from request links)
  function addIou(o) {
    if (o.req && state.iou.some(x => x.req === o.req)) return false;
    state.iou.push({ id: uid(), paid: false, date: todayISO(), ...o });
    commit();
    return true;
  }
  function payIou(id, alsoTx) {
    const x = state.iou.find(i => i.id === id);
    if (!x || x.paid) return null;
    x.paid = true;
    if (alsoTx) {
      state.tx.push({ id: uid(), created: Date.now(), type: 'out', cat: 'pay', amount: x.amount, note: x.note, to: x.from,
        date: todayISO(), owed: false, repaid: false, rep: '', of: '', pot: '', receipt: false });
    }
    commit();
    return x;
  }
  function removeIou(id) { state.iou = state.iou.filter(x => x.id !== id); commit(); }
  const youOwe = () => state.iou.filter(x => !x.paid);

  // savings pots
  function potAdjust(t, dir) {
    const p = t.pot && state.pots.find(x => x.id === t.pot);
    if (!p) return;
    if (t.cat === 'pot') p.saved = Math.max(0, p.saved + dir * t.amount);
    if (t.cat === 'from_pot') p.saved = Math.max(0, p.saved - dir * t.amount);
  }
  function addPot(name, target) { state.pots.push({ id: uid(), name, target, saved: 0 }); commit(); }
  function updatePot(id, patch) {
    const p = state.pots.find(x => x.id === id);
    if (p) { Object.assign(p, patch); commit(); }
  }
  function potMove(id, cents, into) {
    const p = state.pots.find(x => x.id === id);
    if (!p) return;
    p.saved = into ? p.saved + cents : Math.max(0, p.saved - cents);
    state.tx.push({ id: uid(), created: Date.now(), type: into ? 'out' : 'in', cat: into ? 'pot' : 'from_pot', amount: cents,
      note: (into ? 'To ' : 'From ') + p.name, to: '', date: todayISO(), owed: false, repaid: false, rep: '', of: '', pot: p.id, receipt: false });
    commit();
  }
  function deletePot(id) {
    const p = state.pots.find(x => x.id === id);
    if (!p) return 0;
    const back = p.saved;
    if (back) state.tx.push({ id: uid(), created: Date.now(), type: 'in', cat: 'from_pot', amount: back, note: 'Closed ' + p.name, to: '', date: todayISO(), owed: false, repaid: false, rep: '', of: '', pot: '', receipt: false });
    state.pots = state.pots.filter(x => x.id !== id);
    commit();
    return back;
  }

  // family savings
  function buckYourself(cents) {
    state.savings += cents;
    state.tx.push({ id: uid(), created: Date.now(), type: 'out', cat: 'savings', amount: cents, note: 'Buck Yourself', to: '', date: todayISO() });
    commit();
  }
  function takeOut(cents) {
    state.savings = Math.max(0, state.savings - cents);
    state.tx.push({ id: uid(), created: Date.now(), type: 'in', cat: 'from_savings', amount: cents, note: 'From Family Savings', to: '', date: todayISO() });
    commit();
  }

  function set(key, value) { state[key] = value; commit(); }

  // backup
  function exportJSON() { return JSON.stringify({ app: 'buckly', exported: new Date().toISOString(), ...state }, null, 2); }
  function importJSON(text) {
    const d = JSON.parse(text);
    if (!d || (d.app !== 'buckme' && d.app !== 'buckly' && !Array.isArray(d.tx))) throw new Error('not a backup');
    state = d.v === 2 ? clean(d) : fromV1(d);
    commit();
  }
  function reset() {
    state = defaults();
    try { localStorage.removeItem(OLD_KEY); } catch (e) {}
    commit();
  }

  return {
    get state() { return state; },
    subscribe(fn) { listeners.add(fn); },
    sortedTx, checking, monthTotals, spendByCat, nextMilestone, takeNewMilestones,
    addTx, updateTx, deleteTx, restoreTx, buckYourself, takeOut,
    history, forecast, owed, paidBack, addIou, payIou, removeIou, youOwe, addPot, updatePot, potMove, deletePot, addRepeat, updateRepeat, deleteRepeat, runRepeats, stepDate, exportCSV,
    set, exportJSON, importJSON, reset, MAX
  };
})();

// stop the browser deleting data
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// colours on straight away so theres no flash
applyTheme();