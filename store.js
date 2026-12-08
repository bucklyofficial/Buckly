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
  from_savings: { id: 'from_savings', label: 'From Family Savings', color: '#8b3dff' }
};

// family savings goals, % of your own target. names from the game
const MILESTONES = [
  { pct: 0.25, name: "Buckin' Broke", card: 'silver' },
  { pct: 0.5, name: 'Bucked Dry', card: 'gold' },
  { pct: 0.75, name: 'Rich as Buck', card: 'vice' },
  { pct: 1, name: 'BuckMe Premium', card: 'black' }
];

const CARDS = {
  standard: { name: 'Standard', tier: 'Standard Checking' },
  silver: { name: 'Silver', tier: 'Silver Checking' },
  gold: { name: 'Gold', tier: 'Gold Checking' },
  vice: { name: 'Vice City', tier: 'Vice City Checking' },
  black: { name: 'Premium', tier: 'BuckMe Premium' }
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
  const KEY = 'buckme:v2';
  const OLD_KEY = 'buckme:v1';
  const MAX = 100000000000; // max 1 billion
  const listeners = new Set();
  const defaults = () => ({
    v: 2, name: '', currency: '$', budget: 0,
    tx: [], savings: 0, target: 0, lockSavings: false,
    card: 'standard', unlocked: ['standard'],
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
    if (/^\d{4}$/.test(d.last4)) s.last4 = d.last4;
    if (Array.isArray(d.unlocked)) s.unlocked = ['standard', ...d.unlocked.filter(c => CARDS[c] && c !== 'standard')];
    if (CARDS[d.card] && s.unlocked.includes(d.card)) s.card = d.card;
    if (Array.isArray(d.tx)) {
      s.tx = d.tx
        .filter(t => t && (t.type === 'in' || t.type === 'out') && Number.isFinite(t.amount) && t.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.date))
        .map(t => ({
          id: String(t.id || uid()), type: t.type, amount: money(t.amount),
          cat: String(t.cat || ''), note: String(t.note || '').slice(0, 60), to: String(t.to || '').slice(0, 30),
          date: t.date, created: Number(t.created) || Date.now()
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
      if (monthKey(t.date) !== mk || t.cat === 'savings' || t.cat === 'from_savings') continue;
      if (t.type === 'in') inn += t.amount; else out += t.amount;
    }
    return { in: inn, out };
  }

  function spendByCat(mk) {
    const map = {};
    for (const t of state.tx) {
      if (t.type !== 'out' || monthKey(t.date) !== mk || t.cat === 'savings') continue;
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
    commit();
    return gone;
  }
  function restoreTx(t) {
    state.tx.push(t);
    if (t.cat === 'savings') state.savings += t.amount;
    if (t.cat === 'from_savings') state.savings = Math.max(0, state.savings - t.amount);
    commit();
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
  function exportJSON() { return JSON.stringify({ app: 'buckme', exported: new Date().toISOString(), ...state }, null, 2); }
  function importJSON(text) {
    const d = JSON.parse(text);
    if (!d || (d.app !== 'buckme' && !Array.isArray(d.tx))) throw new Error('not a backup');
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
    set, exportJSON, importJSON, reset, MAX
  };
})();

// stop the browser deleting data
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
