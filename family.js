// Buckly - © 2026 Buckly. All rights reserved.
// kid mode: parents give money, kids learn to earn + save
// same device = parent PIN. kid's own phone = paired with the parent, money comes in signed links kids cant fake

const Family = (() => {
  const S = () => Store.state;
  const isKid = () => !!S().kid;
  const kid = () => S().kid;
  const mode = () => (S().kid ? S().kid.mode : '');

  // ---------- small helpers ----------
  const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  const enc = obj => b64u(new TextEncoder().encode(JSON.stringify(obj)));
  const dec = s => JSON.parse(new TextDecoder().decode(unb64u(s)));
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const base = () => location.origin + location.pathname.replace(/index\.html$/, '');
  const mText = c => moneyText(c);

  // ---------- signing (parent has a private key, kid only has the public one) ----------
  const ALG = { name: 'ECDSA', namedCurve: 'P-256' };
  async function makeKeys() {
    const k = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']);
    const pub = await crypto.subtle.exportKey('jwk', k.publicKey);
    const priv = await crypto.subtle.exportKey('jwk', k.privateKey);
    return { pub: { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y }, priv };
  }
  async function sign(priv, str) {
    const key = await crypto.subtle.importKey('jwk', priv, ALG, false, ['sign']);
    return b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(str)));
  }
  async function verify(pub, str, sig) {
    try {
      const key = await crypto.subtle.importKey('jwk', { ...pub, ext: true }, ALG, false, ['verify']);
      return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64u(sig), new TextEncoder().encode(str));
    } catch (e) { return false; }
  }

  // links look like ?f=CODE so they dont get mixed up with normal requests
  async function makeLink(inner, priv) {
    const d = JSON.stringify(inner);
    const o = { d };
    if (priv) o.s = await sign(priv, d);
    return base() + '?f=' + enc(o) + '#home';
  }
  function parse(code) {
    try {
      const o = dec(code);
      const inner = JSON.parse(o.d);
      if (!inner || !inner.t) return null;
      return { inner, raw: o.d, sig: o.s || '' };
    } catch (e) { return null; }
  }
  function extract(text) {
    const m = String(text || '').match(/[?&]f=([A-Za-z0-9_-]+)/);
    return m ? m[1] : (/^[A-Za-z0-9_-]{20,}$/.test(String(text).trim()) ? String(text).trim() : null);
  }

  // ---------- parent pin (same device) ----------
  async function hash(pin, salt) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('parent:' + salt + ':' + pin));
    return b64u(d);
  }
  async function setParentPin(pin) {
    const salt = rid();
    kid().pinS = salt;
    kid().pinH = await hash(pin, salt);
    Store.set('kid', kid());
  }
  async function checkParentPin(pin) { return kid() && kid().pinH && (await hash(pin, kid().pinS)) === kid().pinH; }

  // ask for the parent pin, then run fn
  function parentGate(fn, why) {
    if (!isKid()) { fn(); return; }
    if (mode() !== 'device') { App.notify('Only your parent can do that, from their Buckly'); return; }
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Parent PIN</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div class="sheet-pad" id="ppad"></div>`, root => {
      const p = Lock.pad(root.querySelector('#ppad'), {
        title: why || 'Parents only',
        sub: 'Enter the Parent PIN',
        done: async v => {
          if (await checkParentPin(v)) { p.stop(); App.closeSheet(); setTimeout(fn, 60); return true; }
          p.setSub('Wrong Parent PIN');
          return false;
        }
      });
    });
  }

  // ---------- kid money ----------
  const KIND = { allowance: 'Allowance', chore: 'Chore', bonus: 'Bonus', gift: 'Gift', match: 'Parent match' };

  function giveMoney(amount, kind, note, ref) {
    const s = S();
    s.tx.push({ id: uid(), created: Date.now(), type: 'in', cat: KIND[kind] ? kind : 'gift', amount, note: note || KIND[kind] || 'From parent', to: '',
      date: todayISO(), owed: false, repaid: false, rep: '', of: '', pot: '', receipt: false });
    if (ref) {
      const c = s.kid.chores.find(x => x.id === ref);
      if (c) { c.st = 'todo'; c.paidAt = todayISO(); s.kid.choresPaid = (s.kid.choresPaid || 0) + 1; }
    }
    Store.set('kid', s.kid);
  }

  // parent match when the kid saves
  function applyMatch(amount) {
    const k = kid();
    if (!k || !k.match || !k.match.p) return 0;
    const mk = todayISO().slice(0, 7);
    k.match.used = k.match.used || {};
    let m = Math.floor(amount * k.match.p / 100);
    if (k.match.c) m = Math.min(m, Math.max(0, k.match.c - (k.match.used[mk] || 0)));
    if (m <= 0) return 0;
    k.match.used[mk] = (k.match.used[mk] || 0) + m;
    const s = S();
    s.tx.push({ id: uid(), created: Date.now(), type: 'in', cat: 'match', amount: m, note: 'Parent match', to: '', date: todayISO(), owed: false, repaid: false, rep: '', of: '', pot: '', receipt: false });
    s.savings += m;
    s.tx.push({ id: uid(), created: Date.now() + 1, type: 'out', cat: 'savings', amount: m, note: 'Parent match to savings', to: '', date: todayISO(), owed: false, repaid: false, rep: '', of: '', pot: '', receipt: false });
    Store.set('kid', k);
    return m;
  }

  // ---------- badges ----------
  const BADGES = [
    ['first_save', '🐣', 'First save', 'Buck Yourself for the first time'],
    ['save10', '💵', 'Ten bucks', 'Have $10 in Family Savings'],
    ['save50', '💰', 'Fifty club', 'Have $50 in Family Savings'],
    ['chores5', '🧹', 'Hard worker', 'Get paid for 5 chores'],
    ['lessons3', '🧠', 'Money smart', 'Read 3 money tips'],
    ['goal', '🎯', 'Goal getter', 'Unlock a new card or hit a pot goal'],
    ['patient', '⏳', 'Patient saver', 'Keep savings for 30 days']
  ];
  function earned() {
    const s = S(), k = s.kid || {};
    const firstSave = s.tx.filter(t => t.cat === 'savings').map(t => t.date).sort()[0];
    const ago30 = new Date(); ago30.setDate(ago30.getDate() - 30);
    return {
      first_save: !!firstSave,
      save10: s.savings >= 1000,
      save50: s.savings >= 5000,
      chores5: (k.choresPaid || 0) >= 5,
      lessons3: (k.lessons || []).length >= 3,
      goal: s.unlocked.length > 1 || s.pots.some(p => p.target && p.saved >= p.target),
      patient: !!firstSave && firstSave <= todayISO(ago30) && s.savings > 0
    };
  }
  // tells the kid when they get a new one
  function badgeCheck() {
    if (!isKid()) return;
    const k = kid();
    k.badges = k.badges || [];
    const e = earned();
    const fresh = BADGES.filter(([id]) => e[id] && !k.badges.includes(id));
    if (!fresh.length) return;
    fresh.forEach(([id]) => k.badges.push(id));
    Store.set('kid', k);
    const [, icon, name] = fresh[fresh.length - 1];
    setTimeout(() => { App.notify(`Badge unlocked: ${icon} ${name}`, { label: 'See', fn: openBadges }); App.cheer('goal'); }, 500);
    Inbox.add(`Badge unlocked: ${icon} ${name}`, { kind: 'goal', key: 'badge:' + name, go: { a: 'kid-badges' } });
  }

  function openBadges() {
    const e = earned();
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Badges</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div class="badges">${BADGES.map(([id, icon, name, how]) => `
        <div class="badge ${e[id] ? 'on' : ''}"><span class="bi">${icon}</span><div class="t1">${name}</div><div class="t2">${how}</div></div>`).join('')}
      </div>`);
  }

  // ---------- money tips ----------
  const LESSONS = [
    ['needs', '🛒', 'Needs vs wants', 'A <b>need</b> is something you can\'t skip, like food or a winter coat. A <b>want</b> is something nice to have, like a new skin or snacks.<br><br>Wants are fine! Just pay for your needs first, then decide which wants are worth it.'],
    ['payfirst', '🏦', 'Pay yourself first', 'When money comes in, <b>Buck Yourself</b> straight away, before you spend anything. Even $1 out of every $5.<br><br>If you wait until the end, there\'s usually nothing left to save.'],
    ['early', '🌱', 'Why saving early wins', 'Money you save now has more time to grow. If someone gives you a bonus for saving (like a parent match), the earlier you start, the more you get.<br><br>Small amounts add up: $2 a week is over $100 in a year.'],
    ['wait', '⏰', 'The 24 hour rule', 'Want to buy something that isn\'t a need? Wait one day.<br><br>If you still really want it tomorrow, it\'s probably worth it. If you forgot about it, you just saved money.'],
    ['budget', '📊', 'A budget is a plan', 'A budget isn\'t a punishment, it\'s a plan for your money. Decide before you spend: this much for fun, this much for saving.<br><br>Then you can spend your fun money without feeling bad.'],
    ['earn', '💪', 'Ways to earn', 'Chores are a start! You can also earn by helping neighbours, selling things you don\'t use, or making something people want.<br><br>Always ask a parent before you start anything with strangers.'],
    ['interest', '📈', 'What is interest?', 'When you keep money in a real bank savings account, the bank pays you a little extra for keeping it there. That extra is <b>interest</b>.<br><br>When you borrow money, it works the other way: you pay extra. That\'s why borrowing costs more than you think.'],
    ['safe', '🔒', 'Keep your money safe', 'Never share your PIN or passwords, even with friends.<br><br>If someone online asks for money, gift cards or your codes, it\'s a scam. Tell a parent right away.']
  ];

  function openLessons() {
    const read = (kid() && kid().lessons) || [];
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Money tips</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div class="list sheet-list">${LESSONS.map(([id, icon, title]) => `
        <button class="row" data-lesson="${id}"><span class="ri lesson-i">${icon}</span><div class="rt"><div class="t1">${title}</div><div class="t2">${read.includes(id) ? 'Read ✓' : '1 min read'}</div></div>${CHEV}</button>`).join('')}
      </div>`, root => {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-lesson]');
        if (b) openLesson(b.dataset.lesson);
      });
    });
  }
  function openLesson(id) {
    const l = LESSONS.find(x => x[0] === id);
    if (!l) return;
    if (isKid()) {
      const k = kid();
      k.lessons = k.lessons || [];
      if (!k.lessons.includes(id)) { k.lessons.push(id); Store.set('kid', k); }
    }
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>${l[1]} ${l[2]}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div class="lesson">${l[3]}</div>
      <div style="height:16px"></div>
      <button class="btn btn-g btn-w" data-action="kid-lessons">More tips</button>`);
  }

  // ---------- kid: ask for money ----------
  function openAsk() {
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Ask for money</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <form id="f" novalidate>
        <div class="amount"><span class="cur">${esc(S().currency)}</span><input name="amount" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Amount" autofocus></div>
        <p class="err" hidden></p>
        <label class="field"><span class="fl">What's it for?</span><input name="note" maxlength="60" placeholder="e.g. Movies with friends"></label>
        <button class="btn btn-p btn-w" type="submit">${mode() === 'paired' ? 'Send to ' + esc(kid().parentName || 'parent') : 'Ask'}</button>
      </form>`, root => {
      root.querySelector('#f').addEventListener('submit', async e => {
        e.preventDefault();
        const f = e.target;
        const a = toCents(f.amount.value);
        if (!(a > 0) || a > Store.MAX) { const p = f.querySelector('.err'); p.textContent = 'Enter an amount'; p.hidden = false; return; }
        const note = f.note.value.trim().slice(0, 60);
        const k = kid();
        k.asks = k.asks || [];
        const ask = { id: rid(), a, n: note, date: todayISO(), st: 'open' };
        k.asks.push(ask);
        Store.set('kid', k);
        if (mode() === 'paired' && k.kidId) {
          const url = await makeLink({ t: 'ask', k: k.kidId, kn: S().name, id: ask.id, a, n: note });
          App.closeSheet();
          App.shareLink(url, `${S().name} is asking for ${mText(a)}${note ? ' for ' + note : ''} on Buckly:`);
        } else {
          App.closeSheet();
          App.notify('Asked! A parent can approve it in Parent controls');
        }
      });
    });
  }

  // ---------- kid: chores ----------
  async function choreDone(id) {
    const k = kid();
    const c = k.chores.find(x => x.id === id);
    if (!c) return;
    c.st = 'done';
    c.at = todayISO();
    Store.set('kid', k);
    App.cheer('send');
    if (mode() === 'paired' && k.kidId) {
      const url = await makeLink({ t: 'done', k: k.kidId, kn: S().name, id: c.id, n: c.n, a: c.a });
      App.shareLink(url, `${S().name} finished "${c.n}" (${mText(c.a)}) on Buckly:`);
    } else {
      App.notify('Nice! A parent can approve it in Parent controls');
    }
  }

  // ---------- parent controls on the same device ----------
  function openParentPanel() {
    const k = kid();
    const waiting = k.chores.filter(c => c.st === 'done');
    const asks = (k.asks || []).filter(a => a.st === 'open');
    const al = S().repeats.find(r => r.cat === 'allowance');
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Parent controls</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      ${waiting.length || asks.length ? `<div class="list sheet-list" style="margin-bottom:14px">
        ${waiting.map(c => `<div class="appr"><div class="rt"><div class="t1">✅ ${esc(c.n)}</div><div class="t2">Chore done · ${dayLabel(c.at)}</div></div>
          <button class="btn btn-g mini" data-pp="chore-no" data-id="${esc(c.id)}">Not yet</button><button class="btn btn-p mini" data-pp="chore-pay" data-id="${esc(c.id)}">Pay ${money(c.a)}</button></div>`).join('')}
        ${asks.map(a => `<div class="appr"><div class="rt"><div class="t1">🙋 ${money(a.a)}${a.n ? ' for ' + esc(a.n) : ''}</div><div class="t2">Asked ${dayLabel(a.date)}</div></div>
          <button class="btn btn-g mini" data-pp="ask-no" data-id="${esc(a.id)}">No</button><button class="btn btn-p mini" data-pp="ask-yes" data-id="${esc(a.id)}">Give</button></div>`).join('')}
      </div>` : ''}
      <div class="list sheet-list">
        ${row({ icon: 'add', action: 'pp-give', t1: 'Give money', t2: 'Allowance, bonus or gift' })}
        ${row({ icon: 'sheet', action: 'pp-chores', t1: 'Chores', t2: k.chores.length + ' chores' })}
        ${row({ icon: 'repeat', action: 'pp-allowance', t1: 'Allowance', t2: al ? money(al.amount) + ' ' + repeatWhen(al).toLowerCase() : 'Not set' })}
        ${row({ icon: 'chart', action: 'pp-match', t1: 'Parent match', t2: k.match && k.match.p ? '+' + k.match.p + '% on savings' + (k.match.c ? ', up to ' + money(k.match.c) + '/month' : '') : 'Off' })}
        ${row({ icon: 'lock', action: 'pp-pin', t1: 'Change Parent PIN' })}
        ${row({ icon: 'trash', action: 'pp-off', t1: 'Turn off kid mode', t2: 'Makes this a normal profile', cls: 'danger' })}
      </div>`, root => {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-pp]');
        if (!b) return;
        const id = b.dataset.id;
        const act = b.dataset.pp;
        if (act === 'chore-pay') { const c = k.chores.find(x => x.id === id); if (c) { giveMoney(c.a, 'chore', c.n, c.id); App.notify('Paid ' + mText(c.a) + ' for ' + c.n); } }
        if (act === 'chore-no') { const c = k.chores.find(x => x.id === id); if (c) { c.st = 'todo'; Store.set('kid', k); } }
        if (act === 'ask-yes') { const a = k.asks.find(x => x.id === id); if (a) { a.st = 'paid'; giveMoney(a.a, 'gift', a.n || 'Asked for'); App.notify('Gave ' + mText(a.a)); } }
        if (act === 'ask-no') { const a = k.asks.find(x => x.id === id); if (a) { a.st = 'no'; Store.set('kid', k); } }
        openParentPanel();
      });
    });
  }

  function moneyForm(title, onGive, kinds) {
    let kind = 'allowance';
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>${title}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <form id="f" novalidate>
        <div class="amount"><span class="cur">${esc(S().currency)}</span><input name="amount" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Amount" autofocus></div>
        <p class="err" hidden></p>
        <div class="cats" id="kinds"></div>
        <label class="field"><span class="fl">Note (optional)</span><input name="note" maxlength="60" placeholder="e.g. Good report card"></label>
        <button class="btn btn-p btn-w" type="submit">Give</button>
      </form>`, root => {
      const box = root.querySelector('#kinds');
      const paint = () => { box.innerHTML = (kinds || ['allowance', 'bonus', 'gift', 'chore']).map(k => `<button type="button" class="${k === kind ? 'on' : ''}" data-k="${k}">${KIND[k]}</button>`).join(''); };
      paint();
      box.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { kind = b.dataset.k; paint(); } });
      root.querySelector('#f').addEventListener('submit', e => {
        e.preventDefault();
        const f = e.target;
        const a = toCents(f.amount.value);
        if (!(a > 0) || a > Store.MAX) { const p = f.querySelector('.err'); p.textContent = 'Enter an amount'; p.hidden = false; return; }
        onGive(a, kind, f.note.value.trim().slice(0, 60));
      });
    });
  }

  // chores editor, shared by same-device and paired
  function choresEditor(list, onSave, title) {
    const draft = list.map(c => ({ ...c }));
    function paint() {
      App.openSheet(`
        <div class="grab"></div><div class="sh"><h2>${title || 'Chores'}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
        <div class="list sheet-list">${draft.length ? draft.map(c => `
          <div class="appr"><div class="rt"><div class="t1">${esc(c.n)}</div></div><b class="num">${money(c.a)}</b><button class="btn btn-g mini" data-del="${esc(c.id)}">Remove</button></div>`).join('')
          : '<div class="empty">No chores yet. Add some with a price, like "Clean room: $3".</div>'}</div>
        <form id="cf" class="chore-add" novalidate>
          <input name="n" maxlength="40" placeholder="Chore, e.g. Take out trash">
          <div class="u-wrap"><span>${esc(S().currency)}</span><input name="a" inputmode="decimal" placeholder="0.00"></div>
          <button class="btn btn-g" type="submit">Add</button>
        </form>
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" id="saveC">Save chores</button>`, root => {
        root.querySelector('#cf').addEventListener('submit', e => {
          e.preventDefault();
          const n = e.target.n.value.trim().slice(0, 40);
          const a = toCents(e.target.a.value);
          const err = root.querySelector('.err');
          if (!n || !(a > 0)) { err.textContent = 'Add a chore name and how much it pays'; err.hidden = false; return; }
          draft.push({ id: rid(), n, a, st: 'todo' });
          paint();
        });
        root.addEventListener('click', e => {
          const d = e.target.closest('[data-del]');
          if (d) { const i = draft.findIndex(c => c.id === d.dataset.del); if (i >= 0) draft.splice(i, 1); paint(); }
        });
        root.querySelector('#saveC').addEventListener('click', () => onSave(draft));
      });
    }
    paint();
  }

  function allowanceForm(cur, onSave) {
    let every = cur ? cur.e || cur.every : 'week';
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Allowance</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <form id="f" novalidate>
        <div class="amount"><span class="cur">${esc(S().currency)}</span><input name="amount" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Allowance" value="${cur ? ((cur.a || cur.amount) / 100).toFixed(2) : ''}"></div>
        <p class="err" hidden></p>
        <div class="seg seg3" id="ev">${[['week', 'Weekly'], ['2week', 'Every 2 weeks'], ['month', 'Monthly']].map(([k, l]) => `<button type="button" data-e="${k}">${l}</button>`).join('')}</div>
        <label class="field" style="margin-top:14px"><span class="fl">Next one</span><input type="date" name="next" value="${cur ? (cur.nx || cur.next) : todayISO()}"></label>
        <button class="btn btn-p btn-w" type="submit">Save allowance</button>
        ${cur ? '<button class="btn btn-g btn-w" type="button" id="offA">Stop allowance</button>' : ''}
      </form>`, root => {
      const paint = () => root.querySelectorAll('#ev button').forEach(b => b.classList.toggle('on', b.dataset.e === every));
      paint();
      root.querySelector('#ev').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { every = b.dataset.e; paint(); } });
      root.querySelector('#f').addEventListener('submit', e => {
        e.preventDefault();
        const a = toCents(e.target.amount.value);
        if (!(a > 0)) { const p = e.target.querySelector('.err'); p.textContent = 'Enter an amount'; p.hidden = false; return; }
        onSave({ a, e: every, nx: /^\d{4}-\d{2}-\d{2}$/.test(e.target.next.value) ? e.target.next.value : todayISO() });
      });
      const off = root.querySelector('#offA');
      if (off) off.addEventListener('click', () => onSave(null));
    });
  }

  function matchForm(cur, onSave) {
    let p = cur && cur.p ? cur.p : 10;
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Parent match</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <p class="hint" style="text-align:left;margin:0 0 14px">Every time your kid Bucks Yourself, you add a bonus into their savings. It teaches how interest works.</p>
      <div class="cats" id="mp">${[0, 10, 25, 50, 100].map(x => `<button type="button" data-p="${x}">${x ? '+' + x + '%' : 'Off'}</button>`).join('')}</div>
      <label class="field"><span class="fl">Most per month (optional)</span><div class="u-wrap"><span>${esc(S().currency)}</span><input name="cap" inputmode="decimal" placeholder="No limit" value="${cur && cur.c ? (cur.c / 100).toFixed(2) : ''}"></div></label>
      <button class="btn btn-p btn-w" id="saveM">Save</button>`, root => {
      const paint = () => root.querySelectorAll('#mp button').forEach(b => b.classList.toggle('on', Number(b.dataset.p) === p));
      paint();
      root.querySelector('#mp').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { p = Number(b.dataset.p); paint(); } });
      root.querySelector('#saveM').addEventListener('click', () => {
        const c = toCents(root.querySelector('input[name=cap]').value);
        onSave({ p, c: c > 0 ? c : 0 });
      });
    });
  }

  // same-device parent actions
  function pp(action) {
    const k = kid();
    if (action === 'pp-give') moneyForm('Give money', (a, kind, note) => { giveMoney(a, kind, note); App.closeSheet(); App.notify('Gave ' + mText(a)); App.cheer('in'); });
    if (action === 'pp-chores') choresEditor(k.chores, list => {
      k.chores = list.map(c => ({ ...c, st: (k.chores.find(o => o.id === c.id) || {}).st || 'todo' }));
      Store.set('kid', k);
      openParentPanel();
      App.notify('Chores saved');
    });
    if (action === 'pp-allowance') {
      const cur = S().repeats.find(r => r.cat === 'allowance');
      allowanceForm(cur, v => {
        S().repeats = S().repeats.filter(r => r.cat !== 'allowance');
        if (v) S().repeats.push({ id: uid(), kind: 'in', amount: v.a, cat: 'allowance', note: 'Allowance', to: '', every: v.e, next: v.nx, day: Number(v.nx.slice(8)) });
        Store.set('repeats', S().repeats);
        Store.runRepeats();
        openParentPanel();
        App.notify(v ? 'Allowance set' : 'Allowance stopped');
      });
    }
    if (action === 'pp-match') matchForm(k.match, v => { k.match = { ...(k.match || {}), ...v }; Store.set('kid', k); openParentPanel(); App.notify(v.p ? 'Parent match on' : 'Parent match off'); });
    if (action === 'pp-pin') {
      let first = null;
      App.openSheet(`<div class="grab"></div><div class="sh"><h2>New Parent PIN</h2><button class="x" data-action="close" aria-label="Close">✕</button></div><div class="sheet-pad" id="np"></div>`, root => {
        const p = Lock.pad(root.querySelector('#np'), {
          title: 'Pick a new Parent PIN', sub: 'Your kid shouldn\'t know this one',
          done: async v => {
            if (!first) { first = v; p.setSub('One more time'); return true; }
            if (v !== first) { first = null; p.setSub('Didn\'t match, try again'); return false; }
            p.stop(); await setParentPin(v); openParentPanel(); App.notify('Parent PIN changed'); return true;
          }
        });
      });
    }
    if (action === 'pp-off') {
      App.openSheet(`<div class="grab"></div><div class="sh"><h2>Turn off kid mode?</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
        <p class="hint" style="text-align:left">This profile becomes a normal Buckly. Their money and savings stay.</p>
        <button class="btn btn-d btn-w" id="offK">Turn off kid mode</button>`, root => {
        root.querySelector('#offK').addEventListener('click', () => {
          Store.set('kid', null);
          Profiles.update({ kind: 'adult' });
          App.closeSheet();
          App.notify('Kid mode off');
        });
      });
    }
  }

  // ---------- parent side: kids on their own phones ----------
  const P = () => S().parent;
  async function ensureKeys() {
    if (P() && P().priv) return true;
    if (!crypto.subtle) { App.notify('Kids pairing needs the real https site'); return false; }
    const keys = await makeKeys();
    S().parent = { pub: keys.pub, priv: keys.priv, kids: (P() && P().kids) || [] };
    Store.set('parent', S().parent);
    return true;
  }

  function openKids() {
    const kids = (P() && P().kids) || [];
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Your kids</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <p class="hint" style="text-align:left;margin:0 0 14px">For kids with their own phone. You send their money from here, and their Buckly only accepts money from you.</p>
      ${kids.length ? `<div class="list sheet-list">${kids.map(k => `
        <button class="row" data-kid="${esc(k.id)}"><span class="ri">${ic('user')}</span><div class="rt"><div class="t1">${esc(k.name)}</div>
          <div class="t2">${k.al ? 'Allowance ' + money(k.al.a) + ' · next ' + dayLabel(k.al.nx) : 'No allowance set'}</div></div>${CHEV}</button>`).join('')}</div><div style="height:12px"></div>` : ''}
      <button class="btn btn-p btn-w" id="addKid">Add a kid</button>
      <p class="hint" style="margin:14px 0 0">Kid uses this same ${Flow.isMobile ? 'phone' : 'device'}? Make them a Kid profile in More, then Profiles instead.</p>`, root => {
      root.querySelector('#addKid').addEventListener('click', addKid);
      root.addEventListener('click', e => { const b = e.target.closest('[data-kid]'); if (b) openKid(b.dataset.kid); });
    });
  }

  function addKid() {
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Add a kid</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <form id="f" novalidate>
        <label class="field"><span class="fl">Kid's name</span><input name="n" maxlength="24" placeholder="e.g. Jason" autofocus></label>
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">Next</button>
      </form>`, root => {
      root.querySelector('#f').addEventListener('submit', async e => {
        e.preventDefault();
        const n = e.target.n.value.trim().slice(0, 24);
        if (!n) { const p = e.target.querySelector('.err'); p.textContent = 'Add their name'; p.hidden = false; return; }
        if (!(await ensureKeys())) return;
        const k = { id: rid(), name: n, chores: [], al: null, m: { p: 0, c: 0 }, sent: [] };
        P().kids.push(k);
        Store.set('parent', P());
        sharePair(k);
      });
    });
  }

  async function sharePair(k) {
    const url = await makeLink({ t: 'pair', k: k.id, kn: k.name, pk: P().pub, pn: S().name || 'Parent', pu: Profiles.current().username || '' });
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Pair ${esc(k.name)}'s phone</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <ol class="get-steps small" style="margin:0 0 18px">
        <li><span class="gs-n">1</span><div>${esc(k.name)} installs Buckly and makes a <b>Kid profile</b></div></li>
        <li><span class="gs-n">2</span><div>Send them this pairing link</div></li>
        <li><span class="gs-n">3</span><div>They open it (or paste it in setup). Done!</div></li>
      </ol>
      <button class="btn btn-p btn-w" id="shP">${ic('share')}Share pairing link</button>
      <button class="btn btn-g btn-w" id="cpP">Copy link</button>
      <button class="btn btn-g btn-w" data-kid-open="${esc(k.id)}">Set up chores and allowance</button>`, root => {
      root.querySelector('#shP').addEventListener('click', () => App.shareLink(url, `Pair your Buckly with ${S().name || 'me'}:`));
      root.querySelector('#cpP').addEventListener('click', async () => { try { await App.copyText(url); App.notify('Pairing link copied'); } catch (e) { App.notify('Couldn\'t copy'); } });
      root.querySelector('[data-kid-open]').addEventListener('click', () => openKid(k.id));
    });
  }

  function findKid(id) { return P() && P().kids.find(k => k.id === id); }

  function openKid(id) {
    const k = findKid(id);
    if (!k) return;
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>${esc(k.name)}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <button class="btn btn-p btn-w" data-ko="give">${ic('add')}Send money</button>
      <div style="height:12px"></div>
      <div class="list sheet-list">
        ${row({ icon: 'sheet', action: '', t1: 'Chores', t2: k.chores.length ? k.chores.length + ' chores' : 'None yet', cls: 'ko-chores' })}
        ${row({ icon: 'repeat', action: '', t1: 'Allowance', t2: k.al ? money(k.al.a) + ' · next ' + dayLabel(k.al.nx) : 'Not set', cls: 'ko-al' })}
        ${row({ icon: 'chart', action: '', t1: 'Parent match', t2: k.m && k.m.p ? '+' + k.m.p + '% on savings' : 'Off', cls: 'ko-match' })}
        ${row({ icon: 'share', action: '', t1: 'Send settings to ' + esc(k.name), t2: 'Updates their chores, allowance and match', cls: 'ko-sync' })}
        ${row({ icon: 'phone', action: '', t1: 'Pairing link', t2: 'If they need to pair again', cls: 'ko-pair' })}
        ${row({ icon: 'trash', action: '', t1: 'Remove ' + esc(k.name), cls: 'danger ko-rm' })}
      </div>
      ${k.sent && k.sent.length ? `<div class="section-title"><h2>Sent</h2></div><div class="list sheet-list">${k.sent.slice(-6).reverse().map(x => `
        <div class="appr"><div class="rt"><div class="t1">${KIND[x.w] || 'Money'}${x.n ? ' · ' + esc(x.n) : ''}</div><div class="t2">${dayLabel(x.date)}</div></div><b class="num pos">${money(x.a, true)}</b></div>`).join('')}</div>` : ''}`, root => {
      root.addEventListener('click', e => {
        const t = e.target.closest('[data-ko], .ko-chores, .ko-al, .ko-match, .ko-sync, .ko-pair, .ko-rm');
        if (!t) return;
        if (t.dataset.ko === 'give') sendMoneyForm(k);
        else if (t.classList.contains('ko-chores')) choresEditor(k.chores, list => { k.chores = list.map(({ id, n, a }) => ({ id, n, a })); Store.set('parent', P()); sendSettings(k); }, k.name + '\'s chores');
        else if (t.classList.contains('ko-al')) allowanceForm(k.al, v => { k.al = v; Store.set('parent', P()); sendSettings(k); });
        else if (t.classList.contains('ko-match')) matchForm(k.m, v => { k.m = v; Store.set('parent', P()); sendSettings(k); });
        else if (t.classList.contains('ko-sync')) sendSettings(k);
        else if (t.classList.contains('ko-pair')) sharePair(k);
        else if (t.classList.contains('ko-rm')) {
          if (!t.dataset.armed) { t.dataset.armed = '1'; t.querySelector('.t1').textContent = 'Tap again to remove'; return; }
          P().kids = P().kids.filter(x => x.id !== k.id);
          Store.set('parent', P());
          openKids();
        }
      });
    });
  }

  async function sendSettings(k) {
    const url = await makeLink({ t: 'setup', k: k.id, ch: k.chores.map(({ id, n, a }) => ({ id, n, a })), m: k.m || { p: 0, c: 0 }, al: k.al, c: S().currency, ts: Date.now() }, P().priv);
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Send to ${esc(k.name)}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <p class="hint" style="text-align:left;margin:0 0 16px">Send this link so ${esc(k.name)}'s Buckly gets the new chores, allowance and match.</p>
      <button class="btn btn-p btn-w" id="sh">${ic('share')}Share settings link</button>
      <button class="btn btn-g btn-w" id="cp">Copy link</button>
      <button class="btn btn-g btn-w" id="bk">Back to ${esc(k.name)}</button>`, root => {
      root.querySelector('#sh').addEventListener('click', () => App.shareLink(url, `Your Buckly chores and allowance from ${S().name || 'your parent'}:`));
      root.querySelector('#cp').addEventListener('click', async () => { try { await App.copyText(url); App.notify('Link copied'); } catch (e) {} });
      root.querySelector('#bk').addEventListener('click', () => openKid(k.id));
    });
  }

  function sendMoneyForm(k, preset) {
    moneyForm('Send ' + k.name + ' money', async (a, kind, note) => {
      await sendMoney(k, a, kind, note, preset && preset.ref);
    }, ['allowance', 'chore', 'bonus', 'gift']);
    if (preset) setTimeout(() => {
      const i = document.querySelector('#sheet input[name=amount]');
      if (i) { i.value = (preset.a / 100).toFixed(2); i.dispatchEvent(new Event('input')); }
      const n = document.querySelector('#sheet input[name=note]');
      if (n && preset.n) n.value = preset.n;
      const kb = document.querySelector(`#sheet [data-k="${preset.kind || 'gift'}"]`);
      if (kb) kb.click();
    }, 80);
  }

  async function sendMoney(k, a, kind, note, ref) {
    const id = rid();
    const url = await makeLink({ t: 'money', k: k.id, id, a, w: kind, n: note, ref: ref || '', c: S().currency, ts: Date.now() }, P().priv);
    k.sent = k.sent || [];
    k.sent.push({ date: todayISO(), a, w: kind, n: note });
    if (kind === 'allowance' && k.al) {
      // move the reminder to the next one
      const tmp = { next: k.al.nx, every: k.al.e, day: Number(k.al.nx.slice(8)) };
      let safety = 0;
      while (tmp.next <= todayISO() && safety++ < 60) tmp.next = Store.stepDate(tmp);
      k.al.nx = tmp.next;
    }
    Store.set('parent', P());
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Send to ${esc(k.name)}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div class="req-card"><span class="b-logo" aria-hidden="true">b</span><div><div class="t2">${KIND[kind]} for ${esc(k.name)}</div><div class="num big-n">${money(a)}</div><div class="t2">${esc(note || '')}</div></div></div>
      <p class="hint" style="text-align:left;margin:0 0 14px">This link is locked to you. ${esc(k.name)}'s Buckly will only accept it once.</p>
      <button class="btn btn-p btn-w" id="sh">${ic('share')}Send link to ${esc(k.name)}</button>
      <button class="btn btn-g btn-w" id="cp">Copy link</button>`, root => {
      root.querySelector('#sh').addEventListener('click', () => App.shareLink(url, `${S().name || 'Your parent'} sent you ${mText(a)} on Buckly 🎉`));
      root.querySelector('#cp').addEventListener('click', async () => { try { await App.copyText(url); App.notify('Link copied'); } catch (e) {} });
    });
  }

  // parent home: allowance reminders
  function dueAllowances() {
    if (!P() || !P().kids) return [];
    return P().kids.filter(k => k.al && k.al.nx <= todayISO());
  }

  // ---------- incoming family links ----------
  async function handle(code) {
    const p = parse(code);
    if (!p) { App.notify('That link doesn\'t look right'); return; }
    const x = p.inner;

    if (x.t === 'pair') {
      if (!isKid()) {
        App.openSheet(`<div class="grab"></div><div class="sh"><h2>Pairing link</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
          <p class="hint" style="text-align:left">This link is for <b>${esc(x.kn || 'a kid')}'s</b> Buckly. Open it on their phone, in a Kid profile.</p>
          <button class="btn btn-g btn-w" data-action="close">OK</button>`);
        return;
      }
      pairWith(x);
      return;
    }

    if (x.t === 'money' || x.t === 'setup') {
      if (!isKid()) { App.notify('That link is for a kid\'s Buckly'); return; }
      const k = kid();
      if (!k.pk || k.kidId !== x.k) { App.notify('This Buckly isn\'t paired with whoever sent that. Pair first.'); return; }
      if (!(await verify(k.pk, p.raw, p.sig))) { App.notify('That link isn\'t real. It wasn\'t signed by your parent.'); return; }
      if (x.t === 'setup') {
        if (x.ts && k.setupTs && x.ts <= k.setupTs) { App.notify('You already have these settings'); return; }
        k.setupTs = x.ts || Date.now();
        k.chores = (x.ch || []).map(c => ({ id: String(c.id), n: String(c.n).slice(0, 40), a: Math.round(c.a), st: (k.chores.find(o => o.id === c.id) || {}).st || 'todo', paidAt: (k.chores.find(o => o.id === c.id) || {}).paidAt || '' }));
        k.match = { ...(k.match || {}), p: Number(x.m && x.m.p) || 0, c: Number(x.m && x.m.c) || 0 };
        k.al = x.al || null;
        Store.set('kid', k);
        App.notify('Got new chores and allowance from ' + (k.parentName || 'your parent'));
        Inbox.add('New chores and allowance from ' + (k.parentName || 'your parent'), { kind: 'family', go: { tab: 'home' } });
        return;
      }
      k.used = k.used || [];
      if (k.used.includes(x.id)) { App.notify('You already got this money'); return; }
      k.used.push(x.id);
      if (k.used.length > 300) k.used = k.used.slice(-300);
      if (x.ref) { const a = (k.asks || []).find(q => q.id === x.ref); if (a) a.st = 'paid'; }
      giveMoney(Math.round(x.a), x.w, x.n, x.ref && k.chores.some(c => c.id === x.ref) ? x.ref : '');
      Inbox.add(`${k.parentName || 'Your parent'} sent you ${moneyText(Math.round(x.a))}${x.n ? ' for ' + x.n : ''} 🎉`, { kind: 'money', go: { tab: 'activity' } });
      App.openSheet(`<div class="grab"></div><div class="sh"><h2>Money in! 🎉</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
        <div class="req-card"><span class="av" style="background:var(--green)">${esc((k.parentName || 'P')[0])}</span>
          <div><div class="t2">${esc(k.parentName || 'Your parent')} sent you</div><div class="num big-n">${money(Math.round(x.a))}</div><div class="t2">${KIND[x.w] || 'Money'}${x.n ? ' · ' + esc(x.n) : ''}</div></div></div>
        <p class="hint" style="text-align:left">Tip: Buck Yourself some of it before you spend 😉</p>
        <button class="btn btn-p btn-w" data-action="buck">Buck Yourself</button>
        <button class="btn btn-g btn-w" data-action="close">Nice</button>`);
      App.cheer('goal');
      return;
    }

    if (x.t === 'ask' || x.t === 'done') {
      const k = findKid(x.k);
      if (!k) { App.notify('That\'s from a kid who isn\'t added in your Buckly. Add them in More, then Your kids.'); return; }
      const what = x.t === 'ask' ? `${esc(x.kn || k.name)} is asking for` : `${esc(x.kn || k.name)} finished a chore`;
      Inbox.add(x.t === 'ask' ? `${x.kn || k.name} asked for ${moneyText(Math.round(x.a))}${x.n ? ' for ' + x.n : ''}` : `${x.kn || k.name} finished "${x.n || 'a chore'}" (${moneyText(Math.round(x.a))})`, { kind: 'family', key: 'kid:' + x.id, go: { a: 'kids' } });
      App.openSheet(`<div class="grab"></div><div class="sh"><h2>${x.t === 'ask' ? 'Money ask' : 'Chore done'}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
        <div class="req-card"><span class="av" style="background:var(--purple)">${esc((k.name || '?')[0])}</span>
          <div><div class="t2">${what}</div><div class="num big-n">${money(Math.round(x.a))}</div><div class="t2">${esc(x.n || '')}</div></div></div>
        <button class="btn btn-p btn-w" id="yes">${x.t === 'ask' ? 'Send it' : 'Pay for it'}</button>
        <button class="btn btn-g btn-w" data-action="close">Not now</button>`, root => {
        root.querySelector('#yes').addEventListener('click', () => sendMoney(k, Math.round(x.a), x.t === 'ask' ? 'gift' : 'chore', x.n, x.id));
      });
      return;
    }
    App.notify('That link doesn\'t look right');
  }

  function pairWith(x) {
    const k = kid();
    if (!x || !x.pk || !x.k) { App.notify('That pairing link is broken'); return false; }
    k.mode = 'paired';
    k.pk = x.pk;
    k.kidId = x.k;
    k.parentName = String(x.pn || 'Parent').slice(0, 24);
    k.parentUser = String(x.pu || '').slice(0, 15);
    Store.set('kid', k);
    App.notify('Paired with ' + k.parentName + ' 🎉');
    Inbox.add('Paired with ' + k.parentName + ' 🎉 Money they send shows up here', { kind: 'family' });
    return true;
  }

  // what to show on the iphone/android "open in Buckly" page
  function peek(code) {
    const p = parse(code);
    if (!p) return null;
    const x = p.inner;
    const T = { pair: ['Pair with ' + (x.pn || 'your parent'), 'Pairing link'], money: [(KIND[x.w] || 'Money') + ' for you', 'Money link'], setup: ['New chores + allowance', 'Settings link'], ask: [(x.kn || 'Your kid') + ' is asking', 'Money ask'], done: [(x.kn || 'Your kid') + ' finished a chore', x.n || 'Chore'] };
    const t = T[x.t];
    return t ? { title: t[0], sub: t[1], amount: x.a ? Math.round(x.a) : 0 } : null;
  }

  // ---------- kid setup (inside first time setup) ----------
  function newKidState() {
    return { mode: 'device', pinH: '', pinS: '', pk: null, kidId: '', parentName: '', chores: [], asks: [], match: { p: 0, c: 0, used: {} }, badges: [], lessons: [], used: [], choresPaid: 0 };
  }

  // kid spends: can fix mistakes for 10 mins, after that its locked
  function canEditTx(t) {
    if (!isKid()) return true;
    if (t.type === 'in') return false;
    return Date.now() - (t.created || 0) < 10 * 60000;
  }

  return {
    isKid, kid, mode, parentGate, openParentPanel, pp, openAsk, choreDone, applyMatch, badgeCheck, openBadges, openLessons, openLesson,
    openKids, openKid, sendMoneyForm, dueAllowances, findKid, handle, peek, extract, pairWith, parse, newKidState, setParentPin, canEditTx,
    BADGES, earned, KIND
  };
})();