// Buckly - © 2026 Buckly. All rights reserved.
// notification center: the bell in the top corner keeps the important stuff
// (goals, money in, budget alerts, reminders) so nothing gets missed if the pop up disappears

const Inbox = (() => {
  const MAX = 60;
  const DAY = 864e5;
  // what each kind looks like
  const KIND = {
    goal: { ic: 'star', c: '#f2b632' },
    money: { ic: 'owe', c: 'var(--green)' },
    budget: { ic: 'chart', c: '#ff9a3d' },
    bill: { ic: 'cal', c: '#3d9bff' },
    repeat: { ic: 'repeat', c: '#3d9bff' },
    backup: { ic: 'save', c: '#ff9a3d' },
    family: { ic: 'user', c: '#ff4f9a' },
    update: { ic: 'update', c: 'var(--acc-hi)' },
    hello: { ic: 'gift', c: 'var(--acc-hi)' },
    info: { ic: 'bell', c: 'var(--acc-hi)' }
  };
  const list = () => Store.state.inbox || [];
  const unread = () => list().filter(x => !x.read).length;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // add one. key stops the same reminder showing up twice
  function add(msg, o = {}) {
    if (!msg) return;
    const l = list().slice();
    if (o.key && l.some(x => x.key === o.key)) return;
    l.unshift({ id: uid(), t: Date.now(), msg: String(msg).slice(0, 160), kind: KIND[o.kind] ? o.kind : 'info', read: false, key: o.key || '', go: o.go || null });
    Store.set('inbox', l.slice(0, MAX));
    ring();
  }
  function read(id) { Store.set('inbox', list().map(x => (!id || x.id === id ? { ...x, read: true } : x))); }
  function remove(id) { Store.set('inbox', id ? list().filter(x => x.id !== id) : []); }

  // ---------- the bell ----------
  function paint() {
    const b = document.getElementById('bell');
    if (!b) return;
    const n = unread();
    const badge = b.querySelector('.bell-n');
    badge.textContent = n > 99 ? '99+' : String(n);
    badge.hidden = !n;
    b.classList.toggle('has', n > 0);
    b.setAttribute('aria-label', n ? `Notifications, ${n} unread` : 'Notifications');
    // the number on the home screen icon too (android, pc, iphone 16.4+)
    try {
      if (navigator.setAppBadge) { if (n) navigator.setAppBadge(n).catch(() => {}); else navigator.clearAppBadge().catch(() => {}); }
    } catch (e) {}
  }
  function ring() {
    const b = document.getElementById('bell');
    if (!b) return;
    b.classList.remove('ring');
    void b.offsetWidth;
    b.classList.add('ring');
  }

  // ---------- reminders worked out when the app opens ----------
  function check() {
    const s = Store.state;
    const today = todayISO();
    // first time
    if (!list().length && !s.inboxStarted) {
      Store.set('inboxStarted', true);
      add('Welcome to Buckly 💜 This is where your goals, money alerts and reminders show up.', { kind: 'hello', key: 'hello', go: { a: 'whats-new' } });
    }
    // just updated
    if (s.inboxVer && s.inboxVer !== App.VERSION) add(`Buckly updated to ${App.VERSION}. See what's new`, { kind: 'update', key: 'ver:' + App.VERSION, go: { a: 'whats-new' } });
    if (s.inboxVer !== App.VERSION) Store.set('inboxVer', App.VERSION);
    // backup
    const why = typeof Backup !== 'undefined' && Backup.due();
    if (why) add(`Back up your Buckly. ${why}`, { kind: 'backup', key: 'backup:' + Math.floor(Date.now() / (7 * DAY)), go: { a: 'backup-now' } });
    // bills and paychecks coming up tomorrow
    const tmr = new Date(); tmr.setDate(tmr.getDate() + 1);
    const t = todayISO(tmr);
    for (const r of s.repeats || []) {
      if (r.next !== t) continue;
      const name = r.note || r.to || (r.kind === 'in' ? 'Paycheck' : 'Bill');
      add(r.kind === 'in' ? `Payday tomorrow: ${name}, ${moneyText(r.amount)} 🎉` : `Due tomorrow: ${name}, ${moneyText(r.amount)}`, { kind: 'bill', key: 'bill:' + r.id + ':' + t, go: { a: 'repeats' } });
    }
    // allowance a parent needs to send
    if (!s.kid && typeof Family !== 'undefined') {
      for (const k of Family.dueAllowances()) add(`Allowance due for ${k.name}: ${moneyText(k.al.a)}`, { kind: 'family', key: 'allow:' + k.id + ':' + today, go: { a: 'kid-allow', id: k.id } });
    }
    // old ones fade out after 60 days
    const old = Date.now() - 60 * DAY;
    if (list().some(x => x.t < old)) Store.set('inbox', list().filter(x => x.t >= old));
    paint();
  }

  // ---------- the list ----------
  function ago(t) {
    const m = Math.floor((Date.now() - t) / 60000);
    if (m < 1) return 'now';
    if (m < 60) return m + 'm';
    const h = Math.floor(m / 60);
    if (h < 24) return h + 'h';
    const d = Math.floor(h / 24);
    if (d < 7) return d + 'd';
    return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function group(t) {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    if (t >= start.getTime()) return 'Today';
    if (t >= start.getTime() - 6 * DAY) return 'This week';
    return 'Earlier';
  }

  function itemHTML(x) {
    const k = KIND[x.kind] || KIND.info;
    return `<div class="nc-item ${x.read ? '' : 'new'}">
      <button class="nc-main" data-nc="open" data-id="${esc(x.id)}">
        <span class="nc-ic" style="--c:${k.c}">${ic(k.ic)}</span>
        <span class="nc-txt"><span class="nc-msg">${esc(x.msg)}</span><span class="nc-time">${ago(x.t)}${x.read ? '' : '<span class="sr-only">, unread</span>'}</span></span>
        ${x.read ? '' : '<span class="nc-dot" aria-hidden="true"></span>'}
      </button>
      <button class="nc-x" data-nc="del" data-id="${esc(x.id)}" aria-label="Remove notification">${ic('close')}</button>
    </div>`;
  }

  function body() {
    const l = list();
    if (!l.length) return `<div class="nc-empty"><span>${ic('bell')}</span><b>You're all caught up</b><p>Goals, money alerts and reminders will show up here.</p></div>`;
    let h = '', last = '';
    for (const x of l) {
      const g = group(x.t);
      if (g !== last) { h += `<div class="nc-group">${g}</div>`; last = g; }
      h += itemHTML(x);
    }
    return h;
  }

  function open() {
    const n = unread();
    App.openSheet(`
      <div class="grab"></div>
      <div class="sh"><h2>Notifications${n ? ` <span class="nc-count">${n} new</span>` : ''}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      ${list().length ? `<div class="nc-bar">
        <button class="btn btn-g mini" data-nc="readall" ${n ? '' : 'disabled'}>${ic('check')} Read all</button>
        <button class="btn btn-g mini" data-nc="clear">${ic('trash')} Clear all</button>
      </div>` : ''}
      <div class="nc-list" id="ncList">${body()}</div>`, root => {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-nc]');
        if (!b) return;
        const a = b.dataset.nc, id = b.dataset.id;
        if (a === 'readall') { read(); open(); App.notify('All marked as read'); return; }
        if (a === 'clear') {
          if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.classList.add('btn-danger'); b.innerHTML = 'Tap again to clear'; return; }
          remove(); open(); App.notify('Notifications cleared');
          return;
        }
        if (a === 'del') { remove(id); open(); return; }
        if (a === 'open') {
          const x = list().find(q => q.id === id);
          if (!x) return;
          read(id);
          if (x.go && x.go.a) { App.closeSheet(); App.run(x.go.a, x.go.id); }
          else if (x.go && x.go.tab) { App.closeSheet(); location.hash = '#' + x.go.tab; }
          else open();
        }
      });
    });
  }

  return { add, read, remove, open, paint, check, unread };
})();