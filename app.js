// Buckly - © 2026 Buckly. All rights reserved.
const App = (() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const view = $('#view');
  const sheet = $('#sheet');
  const backdrop = $('#backdrop');
  const notifEl = $('#notif');
  const TABS = ['home', 'activity', 'savings', 'more', 'learn'];

  let tab = 'home';
  let lastFocus = null;
  let notifTimer = null;
  let installPrompt = null;
  const activity = { q: '', filter: 'all' };

  // install app
  const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
  window.addEventListener('appinstalled', () => { installPrompt = null; notify('Buckly installed'); render(); });

  async function install() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice.catch(() => null);
      installPrompt = null;
      render();
      return;
    }
    // iphone etc dont have the popup so just tell them how
    let steps;
    if (isIOS) steps = '<li>Open this page in <b>Safari</b></li><li>Tap <b>Share</b></li><li>Tap <b>Add to Home Screen</b></li>';
    else if (/android/i.test(navigator.userAgent)) steps = '<li>Tap the <b>⋮</b> menu in Chrome</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b></li>';
    else steps = '<li><b>Chrome / Edge:</b> click the install icon on the right of the address bar</li><li><b>Safari on Mac:</b> File, then <b>Add to Dock</b></li>';
    openSheet(`${head('Install Buckly')}<ol class="steps">${steps}</ol>
      <button class="btn btn-p btn-w" data-action="close">Got it</button>`);
  }

  // tabs
  function route() {
    const t = location.hash.slice(1).split('/')[0];
    tab = TABS.includes(t) ? t : 'home';
    closeSheet();
    render();
    window.scrollTo(0, 0);
  }

  // if a screen fails to draw, show the crash screen instead of a blank page
  function render() {
    try { draw(); } catch (e) { if (window.BucklyCrash) BucklyCrash.show(e); else throw e; }
  }
  function draw() {
    document.querySelectorAll('#tabs a').forEach(a => {
      const on = a.dataset.tab === tab || (tab === 'learn' && a.dataset.tab === 'more' && !matchMedia('(min-width: 1024px)').matches);
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    view.innerHTML = Views[tab]() + Views.footer(tab);
    // every screen gets a heading. on pc home + savings show it as a big greeting at the top
    if (!view.querySelector('h1')) view.insertAdjacentHTML('afterbegin', pageHead());
    sideMe();
    a11y(view);
    if (tab === 'activity') {
      listActivity();
      const search = $('#search');
      search.addEventListener('input', () => { activity.q = search.value; listActivity(); });
    }
  }

  function listActivity() {
    const box = $('#activityList');
    if (box) box.innerHTML = Views.activityList();
  }

  Store.subscribe(() => {
    applyTheme();
    Inbox.paint();
    Family.badgeCheck();
    // dont kick them out of the search box
    if (tab === 'activity' && document.activeElement && document.activeElement.id === 'search') listActivity();
    else render();
    const hit = Store.takeNewMilestones();
    if (hit.length) {
      const m = hit[hit.length - 1];
      setTimeout(() => { notify(`Goal reached: ${m.name}. ${CARDS[m.card].name} card unlocked in Perks`, { label: 'Share', fn: () => shareCard(m.card) }); cheer('goal'); }, 400);
      Inbox.add(`Goal reached: ${m.name} 🎉 The ${CARDS[m.card].name} card is unlocked in Perks`, { kind: 'goal', key: 'ms:' + m.name, go: { tab: 'savings' } });
    }
  });

  // popups
  const head = title => `<div class="grab"></div><div class="sh"><h2>${title}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>`;

  function amountInput(value, label) {
    return `<div class="amount"><span class="cur">${esc(Store.state.currency)}</span>
      <input name="amount" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="${label || 'Amount'}" value="${value || ''}" autofocus></div>`;
  }

  const measureCtx = document.createElement('canvas').getContext('2d');

  // full screen overlays (login, setup, legal, move, wrapped...) act like dialogs for screen readers
  const OVER = ['lock-screen', 'ob', 'legal', 'handoff', 'wrapped', 'photo-view'];
  function label(el) {
    if (!el.classList || !OVER.some(c => el.classList.contains(c))) return;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    const t = el.querySelector('h1, h2, .ob-title, .pin-title, .wel-name');
    el.setAttribute('aria-label', (t && t.textContent.trim()) || 'Buckly');
    a11y(el);
  }
  new MutationObserver(list => {
    for (const m of list) {
      m.addedNodes.forEach(n => { if (n.nodeType === 1) label(n); });
      if (m.type === 'childList' && m.target !== document.body) { const o = m.target.closest && m.target.closest('.' + OVER.join(',.')); if (o) label(o); }
    }
  }).observe(document.body, { childList: true, subtree: true });

  function pageHead() {
    const s = Store.state;
    const first = esc(String(Profiles.current().name || s.name || '').trim().split(' ')[0]);
    const date = new Date().toLocaleDateString(I18N.locale(), { weekday: 'long', month: 'long', day: 'numeric' });
    if (tab === 'home') {
      const h = new Date().getHours();
      const hi = h < 5 ? 'Hey night owl' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
      return `<div class="page-head"><div><h1>${hi}${first ? ', ' + first : ''} 👋</h1><span class="ph-sub">${date}</span></div></div>`;
    }
    const t = { savings: 'Savings', activity: 'Activity', more: 'More' }[tab] || 'Buckly';
    return `<div class="page-head"><div><h1>${t}</h1><span class="ph-sub">${tab === 'savings' ? 'Family Savings, pots and perks' : date}</span></div></div>`;
  }

  // the profile chip at the bottom of the pc sidebar
  function sideMe() {
    const el = document.getElementById('sideMe');
    if (!el) return;
    const p = Profiles.current();
    el.innerHTML = `${Profiles.avatarHTML(p.name ? p : { ...p, name: Store.state.name || 'You' }, 'side-av')}<span class="sm-t"><b>${esc(p.name || Store.state.name || 'You')}</b><span>${p.username ? '@' + esc(p.username) : 'Edit profile'}</span></span>${CHEV}`;
  }

  // on/off switches say if they're on, decorative pictures stay quiet
  function a11y(root) {
    root.querySelectorAll('button .sw').forEach(sw => {
      const b = sw.closest('button');
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', sw.classList.contains('on') ? 'true' : 'false');
    });
    root.querySelectorAll('svg:not([aria-label]):not([role])').forEach(s => { s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); });
  }

  // keep keyboard focus inside the open popup
  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]):not([type=hidden]), select, textarea, [tabindex]:not([tabindex="-1"])';
  function trap(e) {
    if (e.key !== 'Tab' || sheet.hidden) return;
    const els = [...sheet.querySelectorAll(FOCUSABLE)].filter(x => x.offsetParent !== null);
    if (!els.length) { e.preventDefault(); sheet.focus(); return; }
    const a = els[0], z = els[els.length - 1];
    if (e.shiftKey && (document.activeElement === a || document.activeElement === sheet)) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  document.addEventListener('keydown', trap);

  function openSheet(html, onMount) {
    lastFocus = document.activeElement;
    sheet.className = 'sheet';
    sheet.removeAttribute('style');
    // fresh box every time so old tap handlers dont pile up
    sheet.innerHTML = '<div class="sheet-body"></div>';
    const body = sheet.firstChild;
    body.innerHTML = html;
    sheet.hidden = false;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    if (onMount) onMount(body);
    // name the popup after its title, and move focus into it
    const h = sheet.querySelector('h2');
    sheet.removeAttribute('aria-label');
    if (h) { h.id = 'sheetTitle'; sheet.setAttribute('aria-labelledby', 'sheetTitle'); }
    else { sheet.removeAttribute('aria-labelledby'); sheet.setAttribute('aria-label', 'Buckly'); }
    sheet.setAttribute('tabindex', '-1');
    a11y(sheet);
    document.querySelectorAll('header.top, main.main').forEach(x => x.setAttribute('aria-hidden', 'true'));
    setTimeout(() => { if (!sheet.hidden && !sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true }); }, 30);
    // make the big number box grow as u type so the $ stays next to it
    // measures the real text width (phones were cutting numbers off), and shrinks big numbers to fit
    const amt = sheet.querySelector('.amount input');
    if (amt) {
      const BIG = 52;
      const fit = () => {
        const cs = getComputedStyle(amt);
        const txt = amt.value || amt.placeholder || '0';
        measureCtx.font = `${cs.fontWeight} ${BIG}px ${cs.fontFamily}`;
        const w = measureCtx.measureText(txt).width - txt.length * BIG * 0.03;
        const cur = amt.parentElement.querySelector('.cur');
        const room = amt.parentElement.clientWidth - (cur ? cur.offsetWidth : 0) - 16;
        const size = w > room && room > 0 ? Math.max(26, BIG * room / w) : BIG;
        amt.style.fontSize = size + 'px';
        amt.style.width = Math.ceil(w * size / BIG) + 12 + 'px';
        amt.scrollLeft = 0;
      };
      amt.addEventListener('input', fit);
      requestAnimationFrame(fit);
      if (document.fonts) document.fonts.ready.then(fit).catch(() => {});
    }
    const first = sheet.querySelector('[autofocus]');
    if (first) setTimeout(() => first.focus(), 60);
  }

  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    backdrop.hidden = true;
    sheet.innerHTML = '';
    document.querySelectorAll('header.top, main.main').forEach(x => x.removeAttribute('aria-hidden'));
    sheet.className = 'sheet';
    sheet.removeAttribute('style');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
  }

  function err(form, msg) {
    const p = form.querySelector('.err');
    p.textContent = msg;
    p.hidden = false;
  }

  function readAmount(form, max) {
    const a = toCents(form.amount.value);
    if (!Number.isFinite(a) || a <= 0) { err(form, 'Enter an amount'); return null; }
    if (a > Store.MAX) { err(form, 'That\'s too much'); return null; }
    if (max != null && a > max) { err(form, 'You only have ' + moneyText(max)); return null; }
    return a;
  }

  // tap twice to delete
  function twoTap(btn, label, fn) {
    if (btn.dataset.armed) { fn(); return; }
    btn.dataset.armed = '1';
    const old = btn.textContent;
    btn.textContent = label;
    btn.classList.add('armed');
    setTimeout(() => {
      if (!document.contains(btn)) return;
      delete btn.dataset.armed;
      btn.textContent = old;
      btn.classList.remove('armed');
    }, 3000);
  }

  function deleteBtn(root, tx) {
    const del = $('#del', root);
    if (!del) return;
    del.addEventListener('click', () => twoTap(del, 'Tap again to delete', () => {
      const gone = Store.deleteTx(tx.id);
      closeSheet();
      if (gone) notify('Transaction deleted', () => Store.restoreTx(gone));
    }));
  }

  // add cash / spend
  function openTx(type, tx) {
    const editing = !!tx;
    let cat = editing ? tx.cat : CATS[type][0].id;
    const title = editing ? 'Edit transaction' : type === 'in' ? 'Add Cash' : 'Spend';
    openSheet(`
      ${head(title)}
      <form id="f" novalidate>
        ${amountInput(editing ? (tx.amount / 100).toFixed(2) : '')}
        <p class="err" hidden></p>
        <span class="fl">${type === 'in' ? 'Where\'s it from?' : 'What on?'}</span>
        <div class="cats" id="cats"></div>
        <label class="field"><span class="fl">Note</span><input name="note" maxlength="60" placeholder="${type === 'in' ? 'e.g. Weekend shift' : 'e.g. Coffee'}" value="${editing ? esc(tx.note) : ''}"></label>
        <label class="field"><span class="fl">Date</span><input type="date" name="date" value="${editing ? tx.date : todayISO()}"></label>
        <div id="rcpt" class="rcpt"></div>
        <button class="btn btn-p btn-w" type="submit">${editing ? 'Save' : type === 'in' ? 'Add Cash' : 'Add'}</button>
        ${editing ? '<button type="button" class="btn btn-d btn-w" id="del">Delete</button>' : ''}
      </form>`, root => {
      const form = $('#f', root);
      const box = $('#cats', root);
      const paint = () => {
        box.innerHTML = CATS[type].map(c => `<button type="button" class="${c.id === cat ? 'on' : ''}" data-cat="${c.id}"><span class="dot" style="background:${c.color}"></span>${c.label}</button>`).join('');
      };
      paint();
      box.addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; paint(); } });
      const rc = receiptBox(root, tx);
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const amount = readAmount(form);
        if (amount == null) return;
        const date = /^\d{4}-\d{2}-\d{2}$/.test(form.date.value) ? form.date.value : todayISO();
        const data = { type, amount, cat, note: form.note.value.trim().slice(0, 60), date };
        const before = spentNow();
        data.receipt = await rc.save();
        if (editing) { Store.updateTx(tx.id, data); notify(budgetWarn(before) || 'Saved'); }
        else {
          Store.addTx({ ...data, id: rc.id });
          notify(budgetWarn(before) || (type === 'in' ? 'Added ' : 'Spent ') + moneyText(amount));
          cheer(type === 'in' ? 'in' : 'send');
        }
        closeSheet();
      });
      deleteBtn(root, tx);
    });
  }

  // kids cant change money that came in, or old spends
  function openReadOnly(t) {
    const c = catInfo(t.type, t.cat);
    openSheet(`
      ${head(esc(t.note || c.label))}
      <div class="amount"><span class="num" style="font-size:44px;font-weight:800">${money(t.type === 'in' ? t.amount : -t.amount, true)}</span></div>
      <p class="hint">${c.label} · ${dayLabel(t.date)}</p>
      <p class="hint">${t.type === 'in' ? 'Only a parent can change money that came in.' : 'You can only change a spend for 10 minutes after adding it. Ask a parent if something is wrong.'}</p>
      <button class="btn btn-g btn-w" data-action="close">OK</button>`);
  }

  // budget alerts
  function spentNow() { return Store.monthTotals(todayISO().slice(0, 7)).out; }
  function budgetWarn(before) {
    const b = Store.state.budget;
    if (!b) return '';
    const after = spentNow();
    const mk = todayISO().slice(0, 7);
    if (before <= b && after > b) {
      const w = `Over your ${monthName()} budget by ${moneyText(after - b)}`;
      setTimeout(() => Inbox.add(w, { kind: 'budget', key: 'over:' + mk, go: { a: 'set-budget' } }), 0);
      return w;
    }
    if (before < b * 0.8 && after >= b * 0.8) {
      const w = `Heads up: ${Math.floor(after / b * 100)}% of your ${monthName()} budget used. ${moneyText(b - after)} left`;
      setTimeout(() => Inbox.add(w, { kind: 'budget', key: '80:' + mk, go: { a: 'set-budget' } }), 0);
      return w;
    }
    return '';
  }

  // receipt photo bit inside the spend / pay popups
  function receiptBox(root, tx) {
    const box = $('#rcpt', root);
    const id = tx ? tx.id : uid();
    const had = !!(tx && tx.receipt);
    let blob = null, removed = false, url = null;
    function paint(src) {
      if (url) { URL.revokeObjectURL(url); url = null; }
      if (src) {
        url = URL.createObjectURL(src);
        box.innerHTML = `<div class="rc-has"><button type="button" class="rc-img" data-r="view"><img src="${url}" alt="Receipt photo"></button>
          <div><div class="t1">Receipt</div><button type="button" class="link" data-r="view">View</button> · <button type="button" class="link" data-r="del">Remove</button></div></div>`;
      } else {
        box.innerHTML = `<label class="rc-add">${ic('cam')}<span>Add receipt photo</span><input type="file" accept="image/*" hidden></label>`;
        box.querySelector('input').addEventListener('change', async e => {
          const f = e.target.files[0];
          if (!f) return;
          box.innerHTML = '<div class="rc-add"><span>Adding photo...</span></div>';
          try { blob = await Receipts.shrink(f); removed = false; paint(blob); }
          catch (err) { notify('Couldn\'t read that photo'); paint(null); }
        });
      }
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      if (b.dataset.r === 'del') { blob = null; removed = true; paint(null); }
      if (b.dataset.r === 'view' && url) viewPhoto(url);
    });
    if (had) {
      box.innerHTML = '<div class="rc-add"><span>Loading receipt...</span></div>';
      Receipts.get(id).then(b => paint(b || null)).catch(() => paint(null));
    } else paint(null);
    return {
      id,
      async save() {
        try {
          if (blob) { await Receipts.put(id, blob); return true; }
          if (removed) { await Receipts.del(id); return false; }
        } catch (e) { notify('Couldn\'t save the photo'); return had && !removed; }
        return had;
      }
    };
  }

  function viewPhoto(url) {
    const v = document.createElement('div');
    v.className = 'photo-view';
    v.innerHTML = `<img src="${url}" alt="Receipt photo"><button class="x" aria-label="Close">✕</button>`;
    const close = () => { v.remove(); document.removeEventListener('keydown', k, true); };
    const k = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    v.addEventListener('click', close);
    document.addEventListener('keydown', k, true);
    document.body.appendChild(v);
  }

  // savings pots
  function openPotForm(p) {
    const editing = !!p;
    openSheet(`
      ${head(editing ? 'Edit pot' : 'New savings pot')}
      <form id="f" novalidate>
        <label class="field"><span class="fl">Name</span><input name="name" maxlength="30" placeholder="e.g. New car, Summer trip" value="${editing ? esc(p.name) : ''}" autofocus></label>
        <span class="fl">Goal (optional)</span>
        ${amountInput(editing && p.target ? (p.target / 100).toFixed(2) : '', 'Goal amount').replace(' autofocus', '')}
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">${editing ? 'Save' : 'Make pot'}</button>
      </form>`, root => {
      const form = $('#f', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const name = form.name.value.trim();
        if (!name) return err(form, 'Give your pot a name');
        let target = 0;
        if (form.amount.value.trim()) {
          target = toCents(form.amount.value);
          if (!Number.isFinite(target) || target < 0 || target > Store.MAX) return err(form, 'That goal doesn\'t look right');
        }
        if (editing) Store.updatePot(p.id, { name, target });
        else Store.addPot(name, target);
        closeSheet();
        notify(editing ? 'Pot saved' : name + ' pot made');
      });
    });
  }

  function openPot(id) {
    const p = Store.state.pots.find(x => x.id === id);
    if (!p) return;
    const have = Store.checking();
    const pc = p.target ? Math.min(100, Math.floor(p.saved / p.target * 100)) : 0;
    openSheet(`
      ${head(esc(p.name))}
      <div class="pot-hero">
        <div class="num big">${money(p.saved)}</div>
        ${p.target ? `<div class="bar"><i style="width:${pc}%"></i></div><div class="save-meta"><span>${pc}% of ${money(p.target)}</span><span>${p.saved >= p.target ? 'Goal hit' : money(p.target - p.saved) + ' to go'}</span></div>` : ''}
      </div>
      <form id="f" novalidate>
        ${amountInput('', 'Amount').replace(' autofocus', '')}
        <p class="hint">Checking Account: ${money(have)}</p>
        <p class="err" hidden></p>
        <div class="btn-row2">
          <button class="btn btn-p" type="submit">Add to pot</button>
          <button class="btn btn-g" type="button" id="takeP" ${p.saved ? '' : 'disabled'}>Take out</button>
        </div>
      </form>
      <div style="height:8px"></div>
      <button class="btn btn-g btn-w" id="editP">Edit pot</button>
      <button class="btn btn-d btn-w" id="delP">Delete pot</button>`, root => {
      const form = $('#f', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (have <= 0) return err(form, 'Your Checking Account is empty. Add Cash first.');
        const a = readAmount(form, have);
        if (a == null) return;
        const hitBefore = p.target && p.saved >= p.target;
        Store.potMove(p.id, a, true);
        closeSheet();
        const np = Store.state.pots.find(x => x.id === p.id);
        if (np && np.target && !hitBefore && np.saved >= np.target) { notify(p.name + ' goal hit!'); cheer('goal'); Inbox.add(`${p.name} pot goal hit! 🎯 You saved ${moneyText(np.target)}`, { kind: 'goal', go: { tab: 'savings' } }); }
        else { notify(moneyText(a) + ' moved to ' + p.name); cheer('in'); }
      });
      $('#takeP', root).addEventListener('click', () => {
        const a = readAmount(form, p.saved);
        if (a == null) return;
        Store.potMove(p.id, a, false);
        closeSheet();
        notify(moneyText(a) + ' moved back to Checking');
      });
      $('#editP', root).addEventListener('click', () => { closeSheet(); openPotForm(p); });
      const del = $('#delP', root);
      del.addEventListener('click', () => twoTap(del, p.saved ? 'Tap again (money goes back to Checking)' : 'Tap again to delete', () => {
        const back = Store.deletePot(p.id);
        closeSheet();
        notify(p.name + ' deleted' + (back ? '. ' + moneyText(back) + ' back in Checking' : ''));
      }));
    });
  }

  // look
  function openTheme() {
    const cur = Store.state.theme;
    const opts = [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Match device']];
    openSheet(`
      ${head('Theme')}
      <div class="list sheet-list">${opts.map(([k, l]) => `<button class="row pick" data-theme-pick="${k}"><div class="rt"><div class="t1">${l}</div></div>${k === cur ? '<span class="tick">' + CHECK + '</span>' : ''}</button>`).join('')}</div>`, root => {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-theme-pick]');
        if (!b) return;
        Store.set('theme', b.dataset.themePick);
        closeSheet();
      });
    });
  }

  // language: english, french, or follow the phone
  function openLang() {
    const cur = I18N.pref;
    const opts = [['auto', 'Match my phone', I18N.NAMES[navigator.language && /^fr/i.test(navigator.language) ? 'fr' : 'en']], ['en', 'English', ''], ['fr', 'Français', '']];
    openSheet(`
      ${head('Language')}
      <div class="list sheet-list" role="radiogroup" aria-label="Language">${opts.map(([k, l, sub]) => `<button class="row pick" role="radio" aria-checked="${k === cur}" data-lang="${k}"><div class="rt"><div class="t1" lang="${k === 'auto' ? '' : k}">${l}</div>${sub ? `<div class="t2">${sub}</div>` : ''}</div>${k === cur ? '<span class="tick">' + CHECK + '</span>' : ''}</button>`).join('')}</div>`, root => {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-lang]');
        if (!b || b.dataset.lang === cur) return;
        I18N.set(b.dataset.lang);
      });
    });
  }

  function openTextSize() {
    const s = Store.state;
    const opts = [['auto', 'Phone'], ['s', 'A−'], ['m', 'A'], ['l', 'A+'], ['xl', 'A++']];
    const names = { auto: 'Match my phone', s: 'Small', m: 'Default', l: 'Large', xl: 'Extra large' };
    openSheet(`
      ${head('Text size & motion')}
      <div class="ts-preview"><b>$1,250.00 in Checking</b><span>This is how text looks in Buckly. Pick a size that's comfy to read.</span></div>
      <div class="seg ts-seg" role="radiogroup" aria-label="Text size">${opts.map(([k, l]) => `<button type="button" role="radio" aria-checked="${(s.textSize || 'auto') === k}" aria-label="${names[k]}" class="${(s.textSize || 'auto') === k ? 'on' : ''}" data-ts="${k}">${l}</button>`).join('')}</div>
      <p class="hint" style="text-align:left;margin:-4px 0 16px">${names[s.textSize || 'auto']}.${(s.textSize || 'auto') === 'auto' ? ' Uses the text size from your iPhone settings.' : ''}${Flow.isMobile ? '' : ' Tip: Ctrl + and Ctrl − change it too.'}</p>
      <div class="list sheet-list">
        <button class="row" data-calm><span class="ri">${ic('star')}</span><div class="rt"><div class="t1">Reduce motion</div><div class="t2">Turns off slides, bounces and animations</div></div><span class="sw ${s.calm ? 'on' : ''}"></span></button>
      </div>`, root => {
      root.addEventListener('click', e => {
        const t = e.target.closest('[data-ts]');
        if (t) { Store.set('textSize', t.dataset.ts); openTextSize(); setTimeout(() => { const b = sheet.querySelector(`[data-ts="${t.dataset.ts}"]`); if (b) b.focus(); }, 40); return; }
        if (e.target.closest('[data-calm]')) { Store.set('calm', !Store.state.calm); openTextSize(); }
      });
    });
  }

  function openAccent() {
    const cur = Store.state.accent;
    const names = { purple: 'Buckly Purple', pink: 'Sunset Pink', teal: 'Ocean Teal', orange: 'Sunset Orange', blue: 'Ocean Blue', green: 'Money Green' };
    openSheet(`
      ${head('App colour')}
      <div class="accents">${Object.keys(ACCENTS).map(k => `
        <button class="acc ${k === cur ? 'on' : ''}" data-acc="${k}"><span class="acc-dot" style="background:${ACCENTS[k][0]}">${k === cur ? CHECK : ''}</span><span>${names[k]}</span></button>`).join('')}
      </div>`, root => {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-acc]');
        if (!b) return;
        Store.set('accent', b.dataset.acc);
        closeSheet();
        notify('Colour changed to ' + names[b.dataset.acc]);
      });
    });
  }

  // app lock settings
  async function openLockSettings() {
    if (!Lock.isOn()) {
      openSheet(`
        ${head('App lock')}
        <p class="hint" style="text-align:left;margin:0 0 16px">Ask for a PIN every time Buckly opens, and again after you've been away for a minute. You can add Face ID or fingerprint after.</p>
        <p class="hint" style="text-align:left;margin:0 0 16px">If you forget your PIN the only way back in is erasing Buckly, so keep a backup.</p>
        <button class="btn btn-p btn-w" id="setPin">Set a PIN</button>`, root => {
        $('#setPin', root).addEventListener('click', () => openPinSetup());
      });
      return;
    }
    const bioOk = await Lock.bioAvailable();
    openSheet(`
      ${head('App lock')}
      <div class="list sheet-list">
        ${bioOk ? `<button class="row" id="bioT"><span class="ri">${ic('shield')}</span><div class="rt"><div class="t1">Face ID / fingerprint</div><div class="t2">Unlock without typing your PIN</div></div><span class="sw ${Lock.hasBio() ? 'on' : ''}"></span></button>` : ''}
        ${row({ icon: 'lock', action: 'change-pin', t1: 'Change PIN' })}
      </div>
      ${bioOk ? '' : '<p class="hint" style="margin:12px 0 0">Face ID / fingerprint isn\'t available on this device or browser.</p>'}
      <div style="height:14px"></div>
      <button class="btn btn-d btn-w" id="offL">Turn off app lock</button>`, root => {
      const bt = $('#bioT', root);
      if (bt) bt.addEventListener('click', async () => {
        if (Lock.hasBio()) { Lock.disableBio(); notify('Face ID / fingerprint off'); openLockSettings(); return; }
        try { await Lock.enableBio(); notify('Face ID / fingerprint on'); }
        catch (e) { notify('Couldn\'t set up Face ID / fingerprint'); }
        openLockSettings();
      });
      const off = $('#offL', root);
      off.addEventListener('click', () => twoTap(off, 'Tap again to turn off', () => { Lock.off(); closeSheet(); notify('App lock off'); render(); }));
    });
  }

  function openPinSetup() {
    let first = null;
    openSheet(`${head(Lock.isOn() ? 'Change PIN' : 'Set a PIN')}<div class="sheet-pad" id="pp"></div>`, root => {
      const p = Lock.pad($('#pp', root), {
        title: 'Pick a 4 digit PIN',
        sub: 'Don\'t use your bank card PIN',
        done: async v => {
          if (!first) { first = v; p.setSub('Type it one more time'); return true; }
          if (v !== first) { first = null; p.setSub('Didn\'t match. Pick a PIN again'); return false; }
          await Lock.setPin(v);
          closeSheet();
          notify('App lock on');
          render();
          if (!Lock.hasBio() && await Lock.bioAvailable()) setTimeout(openLockSettings, 300);
          return true;
        }
      });
    });
  }

  // share ur card
  async function shareCard(type) {
    type = type || Store.state.card;
    const m = MILESTONES.find(x => x.card === type);
    const headline = type === 'standard' ? 'I\'m on Buckly' : `I unlocked the ${CARDS[type].name} card on Buckly`;
    const sub = m ? m.name + ' reached' : 'Checking, Family Savings and Buck Yourself';
    notify('Making your image...');
    try {
      const blob = await Share.cardImage(type, headline, sub);
      const res = await Share.send(blob, 'buckly-' + type + '-card.png', headline);
      if (res === 'saved') notify('Image saved');
      else notifEl.hidden = true;
    } catch (e) { notify('Couldn\'t make the image'); }
  }

  // updates
  let waitingSW = null;
  let lastCheck = 0;
  function gotUpdate(w) {
    waitingSW = w;
    render();
    notify('A new version of Buckly is ready', { label: 'Update', fn: applyUpdate });
    Inbox.add('A new version of Buckly is ready. Tap to update', { kind: 'update', key: 'sw:' + Date.now().toString().slice(0, 7), go: { a: 'apply-update' } });
  }
  function applyUpdate() {
    if (!waitingSW) { location.reload(); return; }
    let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!done) { done = true; location.reload(); } });
    waitingSW.postMessage('skip');
    setTimeout(() => { if (!done) location.reload(); }, 3000);
  }
  async function checkUpdate(manual) {
    if (!('serviceWorker' in navigator)) { if (manual) notify('Updates need Buckly to be online'); return; }
    const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
    if (!reg) { if (manual) notify('Updates need Buckly to be online'); return; }
    lastCheck = Date.now();
    if (manual) notify('Checking for updates...');
    try { await reg.update(); } catch (e) { if (manual) notify('Couldn\'t check. Are you online?'); return; }
    if (manual) setTimeout(() => { if (!waitingSW) notify('You\'re on the latest version (' + VERSION + ')'); }, 2000);
  }
  function watchSW(reg) {
    if (reg.waiting && navigator.serviceWorker.controller) gotUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (w) w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) gotUpdate(w);
      });
    });
  }

  // ---------- request links ----------
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise((res, rej) => {
      const t = document.createElement('textarea');
      t.value = text;
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); }
      t.remove();
    });
  }

  // phone: share sheet. pc: copy
  async function shareLink(url, text) {
    if (navigator.share) {
      try { await navigator.share({ title: 'Buckly', text, url }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await copyText(text + ' ' + url); notify('Link copied. Paste it in a text or DM'); }
    catch (e) { notify('Couldn\'t copy the link'); }
  }

  // ur name goes in the link so they know who its from
  const nameField = () => Store.state.name ? '' : `
    <label class="field"><span class="fl">Your name (so they know it's you)</span><input name="myname" maxlength="24" placeholder="e.g. Alex" autofocus></label>`;
  function takeName(root) {
    const f = root.querySelector('input[name=myname]');
    if (!f) return true;
    const v = f.value.trim();
    if (!v) { f.focus(); notify('Add your name first'); return false; }
    Store.set('name', v.slice(0, 24));
    Profiles.update({ name: v.slice(0, 24) });
    return true;
  }

  // you -> them: "pay me back"
  function openRequestShare(txId) {
    const t = Store.state.tx.find(x => x.id === txId);
    if (!t) return;
    const what = t.note ? ' for ' + t.note : '';
    openSheet(`
      ${head('Send request')}
      <div class="req-card">
        <span class="b-logo" aria-hidden="true">b</span>
        <div><div class="t2">Request to ${esc(t.to)}</div><div class="num big-n">${money(t.amount)}</div><div class="t2">${esc(t.note || 'Payment')}</div></div>
      </div>
      ${nameField()}
      <button class="btn btn-p btn-w" id="shareR">${ic('share')}Share request link</button>
      <button class="btn btn-g btn-w" id="copyR">Copy link</button>
      <p class="hint" style="margin:14px 0 0">They tap the link and it shows up in their Buckly. On iPhone, if it opens in Safari, they can copy it and tap <b>Paste a request link</b> in the app.</p>`, root => {
      const make = () => {
        const url = Requests.link({ t: 'req', id: t.id, f: Store.state.name, u: Profiles.current().username, a: t.amount, n: t.note, c: Store.state.currency });
        const text = `${Store.state.name} is requesting ${moneyText(t.amount)}${what} on Buckly:`;
        return { url, text };
      };
      $('#shareR', root).addEventListener('click', () => { if (!takeName(root)) return; const { url, text } = make(); shareLink(url, text); });
      $('#copyR', root).addEventListener('click', async () => {
        if (!takeName(root)) return;
        const { url, text } = make();
        try { await copyText(text + ' ' + url); notify('Link copied. Paste it in a text or DM'); } catch (e) { notify('Couldn\'t copy the link'); }
      });
    });
  }

  // them -> you: "i paid you back"
  function openPaidShare(iou) {
    const what = iou.note ? ' for ' + iou.note : '';
    openSheet(`
      ${head('Let ' + esc(iou.from) + ' know')}
      <p class="hint" style="margin:0 0 16px;text-align:left">Send ${esc(iou.from)} this link and their Buckly will mark it as paid back.</p>
      ${nameField()}
      <button class="btn btn-p btn-w" id="shareP">${ic('share')}Share "I paid" link</button>
      <button class="btn btn-g btn-w" id="copyP">Copy link</button>
      <button class="btn btn-g btn-w" data-action="close">Skip</button>`, root => {
      const make = () => ({
        url: Requests.link({ t: 'paid', id: iou.req, f: Store.state.name, u: Profiles.current().username, a: iou.amount, n: iou.note, c: iou.cur }),
        text: `${Store.state.name} paid you back ${moneyText(iou.amount)}${what} on Buckly:`
      });
      $('#shareP', root).addEventListener('click', () => { if (!takeName(root)) return; const { url, text } = make(); shareLink(url, text); });
      $('#copyP', root).addEventListener('click', async () => {
        if (!takeName(root)) return;
        const { url, text } = make();
        try { await copyText(text + ' ' + url); notify('Link copied'); } catch (e) { notify('Couldn\'t copy the link'); }
      });
    });
  }

  // amount in the senders currency symbol
  const theirMoney = (o) => esc((o.cur || Store.state.currency) + (o.amount / 100).toLocaleString(I18N.locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

  // someone opened a link (or pasted one)
  function handleCode(o) {
    if (!o) { notify('That link doesn\'t look like a Buckly request'); return; }
    if (o.t === 'req') {
      const dup = Store.state.iou.find(x => x.req && x.req === o.id);
      openSheet(`
        ${head('Money request')}
        <div class="req-card">
          <span class="av" style="background:var(--purple)">${esc(o.from[0] || '?')}</span>
          <div><div class="t2">${esc(o.from)}${o.user ? ' · @' + esc(o.user) : ''} is requesting</div><div class="num big-n">${theirMoney(o)}</div><div class="t2">${esc(o.note || 'No note')}</div></div>
        </div>
        ${dup ? `<p class="hint">You already added this request${dup.paid ? ' and marked it paid' : ''}.</p>` : `
        <p class="hint" style="text-align:left">This goes in your <b>You owe</b> list so you don't forget. Buckly doesn't send real money, pay them the usual way.</p>
        <button class="btn btn-p btn-w" id="addR">Add to You owe</button>`}
        <button class="btn btn-g btn-w" data-action="close">${dup ? 'OK' : 'Not now'}</button>`, root => {
        const a = $('#addR', root);
        if (a) a.addEventListener('click', () => {
          Store.addIou({ req: o.id, from: o.from, amount: o.amount, note: o.note, cur: o.cur });
          closeSheet();
          notify('Added. You owe ' + o.from + ' ' + (o.cur || Store.state.currency) + (o.amount / 100).toFixed(2));
          Inbox.add(`${o.from} asked you for ${(o.cur || Store.state.currency) + (o.amount / 100).toFixed(2)}${o.note ? ' for ' + o.note : ''}`, { kind: 'money', go: { a: 'you-owe' } });
        });
      });
      return;
    }
    // "i paid" reply
    const t = Store.state.tx.find(x => x.id === o.id);
    const state = !t ? 'missing' : !t.owed ? 'missing' : t.repaid ? 'done' : 'open';
    openSheet(`
      ${head('Paid back')}
      <div class="req-card">
        <span class="av" style="background:var(--green)">${esc(o.from[0] || '?')}</span>
        <div><div class="t2">${esc(o.from)}${o.user ? ' · @' + esc(o.user) : ''} says they paid you</div><div class="num big-n">${theirMoney(o)}</div><div class="t2">${esc(o.note || 'Payment')}</div></div>
      </div>
      ${state === 'open' ? `<p class="hint" style="text-align:left">Make sure the money actually came through, then mark it as paid back.</p>
        <button class="btn btn-p btn-w" id="markP">Mark as paid back</button>`
        : state === 'done' ? '<p class="hint">This one is already marked as paid back.</p>'
        : '<p class="hint">Couldn\'t find this request in this Buckly. It might be on another device, or the app on your home screen if this opened in the browser.</p>'}
      <button class="btn btn-g btn-w" data-action="close">${state === 'open' ? 'Not yet' : 'OK'}</button>`, root => {
      const m = $('#markP', root);
      if (m) m.addEventListener('click', () => {
        Store.paidBack(t.id);
        closeSheet();
        notify(o.from + ' paid you back ' + moneyText(t.amount));
        Inbox.add(`${o.from} paid you back ${moneyText(t.amount)} 💸`, { kind: 'money', go: { tab: 'activity' } });
        cheer('in');
      });
    });
  }

  // the "open this in Buckly" page for iphone safari
  function handoff(code, useHere, fam) {
    if (fam) return handoffFam(code, useHere);
    const o = Requests.decode(code);
    document.documentElement.classList.add('handoff-on');
    const el = document.createElement('div');
    el.className = 'handoff';
    const who = o ? esc(o.from) : '';
    const what = o && o.note ? ' for ' + esc(o.note) : '';
    el.innerHTML = o ? `
      <div class="ho-in">
        <span class="b-logo big" aria-hidden="true">b</span>
        <div class="ho-title">${o.t === 'req' ? who + ' is requesting' : who + ' paid you back'}</div>
        ${o.user ? `<div class="ho-user">@${esc(o.user)}</div>` : ''}
        <div class="ho-amt num">${theirMoney(o)}</div>
        <div class="ho-note">${what ? what.slice(5) : (o.t === 'req' ? 'Money request' : 'Payment')}</div>
        <button class="btn btn-p btn-w ho-copy" id="hoCopy">Copy request</button>
        <ol class="ho-steps">
          <li><b>Tap Copy request</b> above</li>
          <li>Open <b>Buckly</b> from your home screen</li>
          <li>Tap <b>Paste link</b> at the top</li>
        </ol>
        <div class="ho-new">
          <div class="t2">Don't have Buckly yet?</div>
          <button class="btn btn-g btn-w" id="hoAdd">Get Buckly</button>
          <button class="land-skip" id="hoHere">Use it in the browser instead</button>
        </div>
      </div>` : `
      <div class="ho-in">
        <span class="b-logo big" aria-hidden="true">b</span>
        <div class="ho-title">This link doesn't look right</div>
        <div class="ho-note">Ask them to send it again.</div>
        <button class="btn btn-p btn-w" id="hoHere">Open Buckly</button>
      </div>`;
    document.body.appendChild(el);
    const close = () => { el.remove(); document.documentElement.classList.remove('handoff-on'); };
    const copy = el.querySelector('#hoCopy');
    if (copy) copy.addEventListener('click', async () => {
      try {
        await copyText(location.href);
        copy.textContent = 'Copied! Now open Buckly';
        copy.classList.add('done');
        el.querySelector('.ho-steps').classList.add('go');
      } catch (e) { copy.textContent = 'Couldn\'t copy, try again'; }
    });
    el.querySelector('#hoHere').addEventListener('click', () => { close(); useHere(); });
    const add = el.querySelector('#hoAdd');
    if (add) add.addEventListener('click', () => { close(); history.replaceState(null, '', location.pathname + '#home'); Landing.show(); });
  }

  // family links (pairing, allowance...) opened in a phone browser
  function handoffFam(code, useHere) {
    const o = Family.peek(code);
    document.documentElement.classList.add('handoff-on');
    const el = document.createElement('div');
    el.className = 'handoff';
    el.innerHTML = `
      <div class="ho-in">
        <span class="b-logo big" aria-hidden="true">b</span>
        <div class="ho-title">${o ? esc(o.title) : 'This link doesn\'t look right'}</div>
        ${o && o.amount ? `<div class="ho-amt num">${money(o.amount)}</div>` : ''}
        <div class="ho-note">${o ? esc(o.sub) : 'Ask them to send it again.'}</div>
        ${o ? `<button class="btn btn-p btn-w ho-copy" id="hoCopy">Copy link</button>
        <ol class="ho-steps">
          <li><b>Tap Copy link</b> above</li>
          <li>Open <b>Buckly</b> from your home screen</li>
          <li>Tap <b>Paste link</b> at the top</li>
        </ol>
        <div class="ho-new">
          <div class="t2">Don't have Buckly yet?</div>
          <button class="btn btn-g btn-w" id="hoAdd">Get Buckly</button>
          <button class="land-skip" id="hoHere">Use it in the browser instead</button>
        </div>` : '<button class="btn btn-p btn-w" id="hoHere">Open Buckly</button>'}
      </div>`;
    document.body.appendChild(el);
    const close = () => { el.remove(); document.documentElement.classList.remove('handoff-on'); };
    const copy = el.querySelector('#hoCopy');
    if (copy) copy.addEventListener('click', async () => {
      try { await copyText(location.href); copy.textContent = 'Copied! Now open Buckly'; copy.classList.add('done'); el.querySelector('.ho-steps').classList.add('go'); }
      catch (e) { copy.textContent = 'Couldn\'t copy, try again'; }
    });
    el.querySelector('#hoHere').addEventListener('click', () => { close(); useHere(); });
    const add = el.querySelector('#hoAdd');
    if (add) add.addEventListener('click', () => { close(); history.replaceState(null, '', location.pathname + '#home'); Landing.show(); });
  }

  // you owe list
  function openYouOwe() {
    const list = Store.youOwe();
    const total = list.reduce((a, x) => a + x.amount, 0);
    openSheet(`
      ${head('You owe')}
      ${list.length ? `<p class="hint" style="margin:0 0 14px">${money(total)} in total. Tap I paid once you've paid them.</p>
      <div class="list sheet-list">${list.map(x => `
        <div class="owe-group">
          <div class="owe-head"><span class="av" style="background:var(--purple)">${esc(x.from[0] || '?')}</span>
            <div class="rt"><div class="t1">${esc(x.from)}</div><div class="t2">${esc(x.note || 'Request')} · ${dayLabel(x.date)}</div></div>
            <b class="num">${theirMoney(x)}</b></div>
          <div class="owe-item"><span></span>
            <button class="btn btn-g mini" data-action="iou-remove" data-id="${esc(x.id)}">Remove</button>
            <button class="btn btn-p mini" data-action="iou-paid" data-id="${esc(x.id)}">I paid</button></div>
        </div>`).join('')}</div>` : '<div class="empty">You don\'t owe anyone. Nice.<br>When a friend sends you a Buckly request link, it shows up here.</div>'}
      <div style="height:12px"></div>
      <button class="btn btn-g btn-w" data-action="paste-request">Paste a request link</button>`);
  }

  function openIPaid(id) {
    const x = Store.state.iou.find(i => i.id === id);
    if (!x) return;
    let alsoTx = true;
    openSheet(`
      ${head('Paid ' + esc(x.from) + '?')}
      <div class="req-card"><span class="av" style="background:var(--purple)">${esc(x.from[0] || '?')}</span>
        <div><div class="t2">${esc(x.note || 'Request')}</div><div class="num big-n">${theirMoney(x)}</div></div></div>
      <button type="button" class="toggle-row" id="txT">
        <div><div class="t1">Add to my transactions</div><div class="t2">As a Pay Someone, so it comes out of Checking</div></div>
        <span class="sw on"></span>
      </button>
      <button class="btn btn-p btn-w" id="yes">Yes, I paid</button>`, root => {
      const t = $('#txT', root);
      t.addEventListener('click', () => { alsoTx = !alsoTx; t.querySelector('.sw').classList.toggle('on', alsoTx); });
      $('#yes', root).addEventListener('click', () => {
        const done = Store.payIou(x.id, alsoTx);
        if (!done) return;
        cheer('send');
        if (done.req) openPaidShare(done);
        else { closeSheet(); notify('Marked as paid'); }
      });
    });
  }

  async function openPaste() {
    // try reading the clipboard first (phones ask for permission)
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const txt = await navigator.clipboard.readText();
        const mv = Backup.extract(txt);
        if (mv) { closeSheet(); Move.receive(mv, 'link'); return; }
        const fc = Family.extract(txt);
        if (fc && Family.parse(fc)) { closeSheet(); Family.handle(fc); return; }
        const o = Requests.extract(txt);
        if (o) { handleCode(o); return; }
      }
    } catch (e) {}
    openSheet(`
      ${head('Paste a request link')}
      <form id="f">
        <label class="field"><span class="fl">Paste the link someone sent you</span><input name="link" autocomplete="off" placeholder="https://..." autofocus></label>
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">Open</button>
      </form>`, root => {
      const form = $('#f', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const mv = Backup.extract(form.link.value);
        if (mv) { closeSheet(); Move.receive(mv, 'link'); return; }
        const fc = Family.extract(form.link.value);
        if (fc && Family.parse(fc)) { closeSheet(); Family.handle(fc); return; }
        const o = Requests.extract(form.link.value);
        if (!o) return err(form, 'That doesn\'t look like a Buckly link');
        handleCode(o);
      });
    });
  }

  // pay someone
  function openPay(tx) {
    const editing = !!tx;
    let owed = editing ? tx.owed : false;
    const locked = editing && tx.repaid;
    openSheet(`
      ${head(editing ? 'Edit payment' : 'Pay Someone')}
      <form id="f" novalidate>
        ${amountInput(editing ? (tx.amount / 100).toFixed(2) : '')}
        <p class="err" hidden></p>
        <label class="field"><span class="fl">To</span><input name="to" maxlength="30" placeholder="Name" value="${editing ? esc(tx.to) : ''}" list="people"></label>
        <datalist id="people">${people().map(p => `<option value="${esc(p)}">`).join('')}</datalist>
        <label class="field"><span class="fl">For</span><input name="note" maxlength="60" placeholder="e.g. Rent, pizza, gas money" value="${editing ? esc(tx.note) : ''}"></label>
        <label class="field"><span class="fl">Date</span><input type="date" name="date" value="${editing ? tx.date : todayISO()}"></label>
        <div id="rcpt" class="rcpt"></div>
        <button type="button" class="toggle-row" id="owedT" ${locked ? 'disabled' : ''}>
          <div><div class="t1">They'll pay me back</div><div class="t2">${locked ? 'Already paid back' : 'Shows up in Owed to you'}</div></div>
          <span class="sw ${owed ? 'on' : ''}"></span>
        </button>
        <button class="btn btn-p btn-w" type="submit">${editing ? 'Save' : 'Pay'}</button>
        ${editing && tx.owed && !tx.repaid ? '<button type="button" class="btn btn-g btn-w" id="reqB">Send request link</button><button type="button" class="btn btn-g btn-w" id="back">Mark as paid back</button>' : ''}
        ${editing ? '<button type="button" class="btn btn-d btn-w" id="del">Delete</button>' : ''}
      </form>`, root => {
      const form = $('#f', root);
      const t = $('#owedT', root);
      t.addEventListener('click', () => { if (locked) return; owed = !owed; t.querySelector('.sw').classList.toggle('on', owed); });
      const rc = receiptBox(root, tx);
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const amount = readAmount(form);
        if (amount == null) return;
        const to = form.to.value.trim();
        if (!to) return err(form, 'Who are you paying?');
        const date = /^\d{4}-\d{2}-\d{2}$/.test(form.date.value) ? form.date.value : todayISO();
        const data = { type: 'out', cat: 'pay', amount, to, note: form.note.value.trim().slice(0, 60), date, owed };
        const before = spentNow();
        data.receipt = await rc.save();
        if (editing) { Store.updateTx(tx.id, data); notify(budgetWarn(before) || 'Saved'); }
        else {
          Store.addTx({ ...data, id: rc.id });
          const warn = budgetWarn(before);
          if (owed && !warn) notify('Paid ' + to + ' ' + moneyText(amount) + '. Added to Owed to you', { label: 'Request', fn: () => openRequestShare(rc.id) });
          else notify(warn || 'Paid ' + to + ' ' + moneyText(amount));
          cheer('send');
        }
        closeSheet();
      });
      const reqB = $('#reqB', root);
      if (reqB) reqB.addEventListener('click', () => openRequestShare(tx.id));
      const back = $('#back', root);
      if (back) back.addEventListener('click', () => { Store.paidBack(tx.id); closeSheet(); notify(tx.to + ' paid you back ' + moneyText(tx.amount)); cheer('in'); });
      deleteBtn(root, tx);
    });
  }

  // names u paid before so u dont retype them
  function people() {
    const seen = new Map();
    for (const t of Store.sortedTx()) if (t.to && !seen.has(t.to.toLowerCase())) seen.set(t.to.toLowerCase(), t.to);
    return [...seen.values()].slice(0, 30);
  }

  // owed to you
  function openOwed() {
    const list = Store.owed();
    const groups = new Map();
    for (const t of list) {
      const k = t.to.trim().toLowerCase();
      if (!groups.has(k)) groups.set(k, { name: t.to.trim(), items: [] });
      groups.get(k).items.push(t);
    }
    const total = list.reduce((a, t) => a + t.amount, 0);
    openSheet(`
      ${head('Owed to you')}
      ${list.length ? `<p class="hint" style="margin:0 0 14px">${money(total)} in total. Tap Paid when they pay you back.</p>
      <div class="list sheet-list">${[...groups.values()].map(g => {
        const sum = g.items.reduce((a, t) => a + t.amount, 0);
        return `<div class="owe-group">
          <div class="owe-head"><span class="av" style="background:#8b3dff">${esc(g.name[0] || '?')}</span>
            <div class="rt"><div class="t1">${esc(g.name)}</div><div class="t2">${g.items.length} ${g.items.length === 1 ? 'payment' : 'payments'}</div></div>
            <b class="num">${money(sum)}</b></div>
          ${g.items.map(t => `<div class="owe-item"><span>${esc(t.note || 'Payment')} · ${dayLabel(t.date)}</span>
            <span class="num">${money(t.amount)}</span>
            <button class="btn btn-g mini icon-mini" data-action="send-request" data-id="${esc(t.id)}" aria-label="Send request">${ic('share')}</button>
            <button class="btn btn-g mini" data-action="paid-back" data-id="${esc(t.id)}">Paid</button></div>`).join('')}
        </div>`;
      }).join('')}</div>` : '<div class="empty">Nobody owes you anything right now.<br>When you Pay Someone, turn on "They\'ll pay me back".</div>'}
      ${list.length ? '<p class="hint" style="margin:12px 0 0">Tap the share button to send them a request link.</p>' : ''}
      <div style="height:12px"></div>
      <button class="btn btn-p btn-w" data-action="pay">Pay Someone</button>
      <button class="btn btn-g btn-w" data-action="paste-request">Paste a request link</button>`);
  }

  // repeats
  function openRepeats() {
    const list = Store.state.repeats.slice().sort((a, b) => (a.next < b.next ? -1 : 1));
    openSheet(`
      ${head('Repeats')}
      <p class="hint" style="margin:0 0 14px;text-align:left">Bills, paychecks and subscriptions get added by themselves on the day they're due, next time you open Buckly.</p>
      ${list.length ? `<div class="list sheet-list">${list.map(r => `
        <button class="tx" data-action="edit-repeat" data-id="${esc(r.id)}">
          <span class="av" style="background:${r.kind === 'pay' ? '#8b3dff' : catInfo(r.kind, r.cat).color}">${esc((repeatName(r).replace(/^Pay /, '')[0]) || '?')}</span>
          <div class="rt"><div class="t1">${esc(repeatName(r))}</div><div class="t2">${repeatWhen(r)}</div></div>
          <span class="amt num ${r.kind === 'in' ? 'pos' : ''}">${money(r.kind === 'in' ? r.amount : -r.amount, true)}</span>
        </button>`).join('')}</div><div style="height:12px"></div>` : ''}
      <button class="btn btn-p btn-w" data-action="new-repeat">Add a repeat</button>`);
  }

  function openRepeatForm(r) {
    const editing = !!r;
    let kind = editing ? r.kind : 'out';
    let cat = editing ? r.cat : 'bills';
    let every = editing ? r.every : 'month';
    openSheet(`
      ${head(editing ? 'Edit repeat' : 'New repeat')}
      <form id="f" novalidate>
        <div class="seg seg3" id="kind">
          <button type="button" data-k="out">Bill</button><button type="button" data-k="pay">Pay someone</button><button type="button" data-k="in">Money in</button>
        </div>
        ${amountInput(editing ? (r.amount / 100).toFixed(2) : '')}
        <p class="err" hidden></p>
        <div id="kindFields"></div>
        <span class="fl">How often</span>
        <div class="seg seg3" id="every">
          <button type="button" data-e="week">Weekly</button><button type="button" data-e="2week">Every 2 weeks</button><button type="button" data-e="month">Monthly</button>
        </div>
        <label class="field" style="margin-top:14px"><span class="fl">${editing ? 'Next one' : 'First one'}</span><input type="date" name="next" value="${editing ? r.next : todayISO()}"></label>
        <button class="btn btn-p btn-w" type="submit">${editing ? 'Save' : 'Add repeat'}</button>
        ${editing ? '<button type="button" class="btn btn-d btn-w" id="delR">Delete repeat</button>' : ''}
      </form>`, root => {
      const form = $('#f', root);
      const fields = $('#kindFields', root);
      let note = editing ? r.note : '', to = editing ? r.to : '';
      function paint() {
        root.querySelectorAll('#kind button').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
        root.querySelectorAll('#every button').forEach(b => b.classList.toggle('on', b.dataset.e === every));
        if (kind !== 'pay') {
          const list = CATS[kind];
          if (!list.some(c => c.id === cat)) cat = kind === 'in' ? 'paycheck' : 'bills';
          fields.innerHTML = `
            <label class="field"><span class="fl">Name</span><input name="note" maxlength="60" placeholder="${kind === 'in' ? 'e.g. Paycheck' : 'e.g. Phone bill, Netflix'}" value="${esc(note)}"></label>
            <div class="cats">${list.map(c => `<button type="button" class="${c.id === cat ? 'on' : ''}" data-cat="${c.id}"><span class="dot" style="background:${c.color}"></span>${c.label}</button>`).join('')}</div>`;
        } else {
          fields.innerHTML = `
            <label class="field"><span class="fl">To</span><input name="to" maxlength="30" placeholder="Name" value="${esc(to)}"></label>
            <label class="field"><span class="fl">For</span><input name="note" maxlength="60" placeholder="e.g. Rent" value="${esc(note)}"></label>`;
        }
      }
      paint();
      fields.addEventListener('input', e => { if (e.target.name === 'note') note = e.target.value; if (e.target.name === 'to') to = e.target.value; });
      fields.addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; paint(); } });
      $('#kind', root).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { kind = b.dataset.k; paint(); } });
      $('#every', root).addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { every = b.dataset.e; paint(); } });
      form.addEventListener('submit', e => {
        e.preventDefault();
        const amount = readAmount(form);
        if (amount == null) return;
        if (kind === 'pay' && !to.trim()) return err(form, 'Who are you paying?');
        if (kind !== 'pay' && !note.trim()) return err(form, 'Give it a name');
        const next = /^\d{4}-\d{2}-\d{2}$/.test(form.next.value) ? form.next.value : todayISO();
        const data = { kind, amount, cat: kind === 'pay' ? 'pay' : cat, note: note.trim().slice(0, 60), to: kind === 'pay' ? to.trim().slice(0, 30) : '', every, next, day: Number(next.slice(8)) };
        if (editing) Store.updateRepeat(r.id, data); else Store.addRepeat(data);
        const added = Store.runRepeats();
        closeSheet();
        notify((editing ? 'Repeat saved' : 'Repeat added') + (added ? '. Added ' + added + ' that ' + (added === 1 ? 'was' : 'were') + ' due' : ''));
      });
      const del = $('#delR', root);
      if (del) del.addEventListener('click', () => twoTap(del, 'Tap again to delete', () => {
        Store.deleteRepeat(r.id);
        closeSheet();
        notify('Repeat deleted. Past ones stay in your transactions');
      }));
    });
  }

  // whats new
  const VERSION = '4.8.2';
  function openWhatsNew() {
    openSheet(`
      ${head('What\'s new in Buckly ' + VERSION)}
      <p class="hint" style="margin:0 0 14px;text-align:left">New in 4.8: Buckly Learn. Plus everything from before:</p>
      <div class="list sheet-list">
        ${[
          ['book', 'Buckly Learn', 'Courses on banking, saving, interest, credit, loans, smart buying, taxes, investing, TFSA and RRSP, scams and more, with quizzes and calculators. For kids and grown-ups. More, then Learn.'],
          ['phone', 'New look on PC', 'A sidebar with everything one click away, a greeting at the top, Ask Buckly and your profile always in reach, and a new footer.'],
          ['bell', 'Notifications', 'Tap the bell in the top corner to see goals, money alerts, budget warnings and reminders. Read all or clear all any time.'],
          ['eye', 'Text size & motion', 'Make text bigger or smaller (or match your iPhone), and turn off animations. More, then Text size & motion. Works with screen readers and keyboards too.'],
          ['share', 'Share Buckly', 'Invite friends with a QR code card, a link or a story image. More, then Share Buckly.'],
          ['save', 'Backup & move', 'Password-locked backups, a reminder when it\'s been a while, and move links with a QR code to go from phone to PC or a new phone. More, then Backup & move.'],
          ['chat', 'Smarter Ask Buckly', 'Chat about anything money: savings plans ("how long to save $300 at $20 a week"), quick math, tips, money lessons, jokes and follow ups like "what about last month?"'],
          ['star', 'Kid mode', 'Kids learn to earn and save. Parents give allowance, set chores and add a savings match. Kids can\'t add money themselves.'],
          ['user', 'Your profile', 'Name, @username and a profile picture. Edit it at the top of More.'],
          ['lock', 'Login screen', 'Buckly greets you every time it opens. Add a PIN or Face ID to lock it.'],
          ['owe', 'Profiles', 'Sharing a phone or PC? Everyone gets their own Buckly. More, then Profiles.'],
          ['cal', 'Next 7 days', 'See your bills and paychecks coming up and what you\'ll have left. Uses your Repeats.'],
          ['share', 'Request money by link', 'Pay Someone with "They\'ll pay me back" on, then send them a request link. It shows up in their Buckly.'],
          ['owe', 'You owe', 'Requests friends send you land here. Tap I paid and it lets them know.'],
          ['shield', 'App lock', 'PIN, Face ID or fingerprint. Turn it on in More.'],
          ['pots', 'Savings pots', 'Save for other stuff on the side, like a new whip or a trip.'],
          ['chart', 'Budget alerts', 'Buckly warns you at 80% of your monthly budget and when you go over.'],
          ['cam', 'Receipt photos', 'Add a photo when you Spend or Pay Someone.'],
          ['gift', 'Buckly Wrapped', 'Your month or year in money, on Home.'],
          ['share', 'Share your card', 'Unlocked a new card? Share it to X, TikTok or your friends.'],
          ['palette', 'Light mode + colours', 'Pick a theme and app colour in More.'],
          ['update', 'Updates', 'Buckly now tells you when a new version is ready.']
        ].map(([i, a, b]) => `<div class="row"><span class="ri">${ic(i)}</span><div class="rt"><div class="t1">${a}</div><div class="t2">${b}</div></div></div>`).join('')}
      </div>
      <div style="height:14px"></div>
      <button class="btn btn-p btn-w" data-action="close">Let's go</button>`);
  }

  // cha-ching + buzz
  let audio = null;
  function cheer(kind) {
    if (!Store.state.sound) return;
    try { if (navigator.vibrate) navigator.vibrate(kind === 'goal' ? [40, 60, 40, 60, 80] : 35); } catch (e) {}
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const now = audio.currentTime;
      const notes = kind === 'goal' ? [784, 988, 1175, 1568] : kind === 'send' ? [880, 660] : [1319, 1760];
      notes.forEach((f, i) => {
        const o = audio.createOscillator();
        const g = audio.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        const t0 = now + i * (kind === 'goal' ? 0.11 : 0.08);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
        o.connect(g).connect(audio.destination);
        o.start(t0);
        o.stop(t0 + 0.3);
      });
    } catch (e) {}
  }

  function exportCSV() {
    const url = URL.createObjectURL(new Blob(['﻿' + Store.exportCSV()], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'buckly-transactions-' + todayISO() + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    notify('Spreadsheet downloaded');
  }

  // buck yourself (checking -> family savings)
  function openBuck() {
    const have = Store.checking();
    openSheet(`
      ${head('Buck Yourself')}
      <form id="f" novalidate>
        ${amountInput('', 'Amount to save')}
        <p class="hint">Checking Account: ${money(have)}</p>
        <p class="err" hidden></p>
        ${Store.state.lockSavings ? '<p class="hint">Family Savings is locked. Money that goes in stays in.</p>' : ''}
        <button class="btn btn-p btn-w" type="submit">Move to Family Savings</button>
      </form>`, root => {
      const form = $('#f', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (have <= 0) return err(form, 'Your Checking Account is empty. Add Cash first.');
        const amount = readAmount(form, have);
        if (amount == null) return;
        Store.buckYourself(amount);
        closeSheet();
        const m = Family.applyMatch(amount);
        notify(moneyText(amount) + ' moved to Family Savings' + (m ? '. Parent match +' + moneyText(m) + ' 🎉' : ''));
        cheer(m ? 'goal' : 'in');
        if (!Store.state.target) setTimeout(openTarget, 300);
      });
    });
  }

  function openTakeOut() {
    const have = Store.state.savings;
    openSheet(`
      ${head('Take out')}
      <form id="f" novalidate>
        ${amountInput('', 'Amount to take out')}
        <p class="hint">Family Savings: ${money(have)}</p>
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">Move to Checking</button>
      </form>`, root => {
      const form = $('#f', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const amount = readAmount(form, have);
        if (amount == null) return;
        Store.takeOut(amount);
        closeSheet();
        notify(moneyText(amount) + ' moved to Checking');
      });
    });
  }

  // buck yourself / take out rows can only be deleted, not edited
  function openSavingsTx(tx) {
    openSheet(`
      ${head(tx.cat === 'savings' ? 'Buck Yourself' : 'From Family Savings')}
      <div class="amount"><span class="num" style="font-size:44px;font-weight:800">${money(tx.amount)}</span></div>
      <p class="hint">${dayLabel(tx.date)}. Deleting this also ${tx.cat === 'savings' ? 'takes it back out of' : 'puts it back in'} Family Savings.</p>
      <button type="button" class="btn btn-d btn-w" id="del">Delete</button>`, root => deleteBtn(root, tx));
  }

  function openTarget() {
    const t = Store.state.target;
    openSheet(`
      ${head('Family Savings goal')}
      <form id="f" novalidate>
        <p class="hint" style="margin:0 0 4px">How much do you want to save in total? You unlock a new card every 25%.</p>
        ${amountInput(t ? (t / 100).toFixed(2) : '', 'Savings goal')}
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">Save goal</button>
      </form>`, root => {
      const form = $('#f', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const v = readAmount(form);
        if (v == null) return;
        Store.set('target', v);
        closeSheet();
        notify('Savings goal set to ' + moneyText(v));
      });
    });
  }

  // settings
  function openName() {
    openSheet(`
      ${head('Name on card')}
      <form id="f">
        <label class="field"><input name="name" maxlength="24" placeholder="e.g. Alex" value="${esc(Store.state.name)}" autofocus></label>
        <button class="btn btn-p btn-w" type="submit">Save</button>
      </form>`, root => {
      $('#f', root).addEventListener('submit', e => {
        e.preventDefault();
        Store.set('name', e.target.name.value.trim().slice(0, 24));
        closeSheet();
      });
    });
  }

  function openCurrency() {
    const list = ['$', '€', '£', '¥', '₹', '₦', 'R$', '₩', '₱', 'zł', 'kr', 'CHF'];
    const cur = Store.state.currency;
    openSheet(`
      ${head('Currency')}
      <div class="curs">${list.map(c => `<button type="button" class="${c === cur ? 'on' : ''}" data-cur="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <form id="f">
        <label class="field"><span class="fl">Or type your own</span><input name="cur" maxlength="4" placeholder="e.g. A$" value="${list.includes(cur) ? '' : esc(cur)}"></label>
        <button class="btn btn-g btn-w" type="submit">Use this</button>
      </form>`, root => {
      root.querySelector('.curs').addEventListener('click', e => {
        const b = e.target.closest('[data-cur]');
        if (!b) return;
        Store.set('currency', b.dataset.cur);
        closeSheet();
      });
      $('#f', root).addEventListener('submit', e => {
        e.preventDefault();
        const v = e.target.cur.value.trim();
        if (!v) return;
        Store.set('currency', v.slice(0, 4));
        closeSheet();
      });
    });
  }

  function openBudget() {
    const b = Store.state.budget;
    openSheet(`
      ${head('Monthly budget')}
      <form id="f" novalidate>
        <p class="hint" style="margin:0 0 4px">Most you want to spend each month. Buck Yourself doesn't count.</p>
        ${amountInput(b ? (b / 100).toFixed(2) : '', 'Monthly budget')}
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">Save</button>
        ${b ? '<button type="button" class="btn btn-g btn-w" id="off">Turn off</button>' : ''}
      </form>`, root => {
      const form = $('#f', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const v = readAmount(form);
        if (v == null) return;
        Store.set('budget', v);
        closeSheet();
      });
      const off = $('#off', root);
      if (off) off.addEventListener('click', () => { Store.set('budget', 0); closeSheet(); });
    });
  }

  function openReset() {
    const me = Profiles.current();
    openSheet(`
      ${head('Delete account?')}
      <div class="req-card">${Profiles.avatarHTML(me, 'sm')}<div><div class="t1" style="font-weight:800">${esc(me.name || 'Your account')}</div><div class="t2">${me.username ? '@' + esc(me.username) : ''}</div></div></div>
      <p class="hint" style="text-align:left;margin:0 0 16px">This deletes your Buckly account on this ${Flow.isMobile ? 'phone' : 'device'}: transactions, Family Savings, pots, receipts, cards, PIN and profile. It can't be undone. Back up first if you might want it back (receipt photos aren't in backups).</p>
      <button class="btn btn-g btn-w" data-action="export">Back Up first</button>
      <button class="btn btn-d btn-w" id="go">Delete account</button>`, root => {
      const go = $('#go', root);
      go.addEventListener('click', () => twoTap(go, 'Tap again to delete forever', () => Flow.deleteAccount()));
    });
  }

  // backup
  function exportData() {
    const url = URL.createObjectURL(new Blob([Store.exportJSON()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'buckly-backup-' + todayISO() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    notify('Backup downloaded');
  }

  const fileIn = $('#importFile');
  fileIn.addEventListener('change', () => {
    const file = fileIn.files[0];
    fileIn.value = '';
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try { Store.importJSON(r.result); notify('Backup restored'); }
      catch (e) { notify('That file isn\'t a Buckly backup'); }
    };
    r.readAsText(file);
  });

  // phone style notification
  // action can be an undo function or { label, fn }
  function notify(msg, action) {
    clearTimeout(notifTimer);
    const act = typeof action === 'function' ? { label: 'Undo', fn: action } : action;
    notifEl.innerHTML = `<span class="b-logo" aria-hidden="true">b</span><div class="nt"><div class="n1">Buckly · now</div><div class="n2"></div></div>`;
    notifEl.querySelector('.n2').textContent = msg;
    if (act) {
      const b = document.createElement('button');
      b.textContent = act.label;
      b.addEventListener('click', () => { notifEl.hidden = true; act.fn(); });
      notifEl.appendChild(b);
    }
    notifEl.hidden = false;
    notifTimer = setTimeout(() => { notifEl.hidden = true; }, act ? 6000 : 3000);
  }

  // all the buttons
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    switch (el.dataset.action) {
      case 'add-cash': closeSheet(); if (Family.isKid()) Family.openAsk(); else openTx('in'); break;
      case 'kid-chore': Family.choreDone(el.dataset.id); break;
      case 'kid-badges': Family.openBadges(); break;
      case 'kid-lessons': Family.openLessons(); break;
      case 'kid-parent': Family.parentGate(Family.openParentPanel, 'Parent controls'); break;
      case 'kid-pair': openPaste(); break;
      case 'kid-paired': {
        const k = Family.kid();
        openSheet(`${head('Paired')}<p class="hint" style="text-align:left">This Buckly is paired with <b>${esc(k.parentName)}</b>${k.parentUser ? ' (@' + esc(k.parentUser) + ')' : ''}. Money, chores and allowance only count when they come from them.</p>
          <button class="btn btn-g btn-w" data-action="paste-request">Paste a link from ${esc(k.parentName)}</button>`);
        break;
      }
      case 'kids': Family.openKids(); break;
      case 'kid-allow': {
        const k = Family.findKid(el.dataset.id);
        if (k) Family.sendMoneyForm(k, { a: k.al.a, kind: 'allowance', n: 'Allowance' });
        break;
      }
      case 'pp-give': case 'pp-chores': case 'pp-allowance': case 'pp-match': case 'pp-pin': case 'pp-off':
        Family.pp(el.dataset.action); break;
      case 'spend': closeSheet(); openTx('out'); break;
      case 'pay': closeSheet(); openPay(); break;
      case 'buck': closeSheet(); openBuck(); break;
      case 'take-out': openTakeOut(); break;
      case 'edit-tx': {
        const t = Store.state.tx.find(x => x.id === el.dataset.id);
        if (!t) break;
        if (!Family.canEditTx(t) && !MOVES.includes(t.cat)) { openReadOnly(t); break; }
        if (t.cat === 'pay') openPay(t);
        else if (t.cat === 'savings' || t.cat === 'from_savings') openSavingsTx(t);
        else openTx(t.type, t);
        break;
      }
      case 'filter': activity.filter = el.dataset.filter; render(); break;
      case 'pick-card':
        if (Store.state.unlocked.includes(el.dataset.card)) {
          Store.set('card', el.dataset.card);
          notify(CARDS[el.dataset.card].name + ' card in use');
        }
        break;
      case 'set-target': openTarget(); break;
      case 'set-name': openName(); break;
      case 'set-currency': openCurrency(); break;
      case 'set-budget': openBudget(); break;
      case 'toggle-lock':
        Store.set('lockSavings', !Store.state.lockSavings);
        notify(Store.state.lockSavings ? 'Family Savings locked' : 'Family Savings unlocked');
        break;
      case 'install': install(); break;
      case 'export': case 'backup': Move.open(); break;
      case 'backup-now': Move.backupNow(); break;
      case 'invite': Invite.open(); break;
      case 'learn': closeSheet(); location.hash = '#learn'; break;
      case 'inbox': Inbox.open(); break;
      case 'backup-later': Backup.snooze(); render(); notify('OK, I\'ll remind you next week'); break;
      case 'import': if (Family.isKid()) { Family.parentGate(() => Move.restoreMenu()); break; } Move.restoreMenu(); break;
      case 'reset': if (Family.isKid()) { Family.parentGate(() => { openReset(); }); break; } openReset(); break;
      case 'close': closeSheet(); break;
      case 'owed': openOwed(); break;
      case 'you-owe': openYouOwe(); break;
      case 'edit-profile': Flow.editProfile(); break;
      case 'profiles': if (Family.isKid()) { Family.parentGate(() => { Flow.manageProfiles(); }); break; } Flow.manageProfiles(); break;
      case 'logout': Flow.logout(); break;
      case 'ask': closeSheet(); Ask.open(openSheet); break;
      case 'send-request': openRequestShare(el.dataset.id); break;
      case 'paste-request': openPaste(); break;
      case 'iou-paid': openIPaid(el.dataset.id); break;
      case 'iou-remove': {
        const x = Store.state.iou.find(i => i.id === el.dataset.id);
        if (!x) break;
        Store.removeIou(x.id);
        notify('Removed', () => Store.addIou({ ...x, paid: false }));
        if (Store.youOwe().length) openYouOwe(); else closeSheet();
        break;
      }
      case 'paid-back': {
        const t = Store.state.tx.find(x => x.id === el.dataset.id);
        if (!t) break;
        Store.paidBack(t.id);
        notify(t.to + ' paid you back ' + moneyText(t.amount));
        cheer('in');
        if (Store.owed().length) openOwed(); else closeSheet();
        break;
      }
      case 'repeats': if (Family.isKid()) { Family.parentGate(() => { openRepeats(); }); break; } openRepeats(); break;
      case 'new-repeat': if (Family.isKid()) { Family.parentGate(() => { openRepeatForm(); }); break; } openRepeatForm(); break;
      case 'edit-repeat': {
        const r = Store.state.repeats.find(x => x.id === el.dataset.id);
        if (r) openRepeatForm(r);
        break;
      }
      case 'toggle-bal': Store.set('hideBal', !Store.state.hideBal); break;
      case 'toggle-sound':
        Store.set('sound', !Store.state.sound);
        if (Store.state.sound) cheer('in');
        break;
      case 'export-csv': exportCSV(); break;
      case 'whats-new': openWhatsNew(); break;
      case 'new-pot': openPotForm(); break;
      case 'open-pot': openPot(el.dataset.id); break;
      case 'set-theme': openTheme(); break;
      case 'set-textsize': openTextSize(); break;
      case 'set-lang': openLang(); break;
      case 'set-accent': openAccent(); break;
      case 'lock-settings': openLockSettings(); break;
      case 'change-pin': openPinSetup(); break;
      case 'share-card': shareCard(); break;
      case 'wrapped': closeSheet(); Wrapped.open('month'); break;
      case 'apply-update': applyUpdate(); break;
      case 'check-update': if (waitingSW) applyUpdate(); else checkUpdate(true); break;
    }
  });

  backdrop.addEventListener('click', closeSheet);

  // no zooming (iphone ignores the viewport setting so we block pinch here too)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || !['+', '=', '-', '_', '0'].includes(e.key)) return;
    e.preventDefault();
    const order = ['s', 'm', 'l', 'xl'];
    let cur = Store.state.textSize === 'auto' ? 'm' : Store.state.textSize;
    let i = order.indexOf(cur);
    if (e.key === '0') i = 1; else if (e.key === '-' || e.key === '_') i = Math.max(0, i - 1); else i = Math.min(order.length - 1, i + 1);
    Store.set('textSize', order[i]);
    notify('Text size: ' + { s: 'Small', m: 'Default', l: 'Large', xl: 'Extra large' }[order[i]]);
  });

  // pc shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSheet(); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (typing || e.ctrlKey || e.metaKey || e.altKey || !sheet.hidden) return;
    const k = e.key.toLowerCase();
    if (k === 'a') { e.preventDefault(); if (Family.isKid()) Family.openAsk(); else openTx('in'); }
    else if (k === 's') { e.preventDefault(); openTx('out'); }
    else if (k === 'p') { e.preventDefault(); openPay(); }
    else if (k === 'b') { e.preventDefault(); openBuck(); }
    else if (['1', '2', '3', '4'].includes(k)) location.hash = '#' + TABS[Number(k) - 1];
    else if (k === '/' && tab === 'activity') { e.preventDefault(); $('#search').focus(); }
  });

  // start
  // android / chrome install popup. returns false if the browser doesnt have one
  async function promptInstall() {
    if (!installPrompt) return false;
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    return true;
  }

  function start() {
    // a move link (#move=...) gets put aside before anything reads the address
    Move.fromURL();
    window.addEventListener('hashchange', route);
    route();

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(watchSW).catch(() => {}));
    }

    const params = new URLSearchParams(location.search);
    const code = params.get('r');
    const fcode = params.get('f');
    const shortcut = params.get('new');

    // runs once theyre in (after landing / setup / login)
    const ready = () => {
      render();
      if (code) {
        history.replaceState(null, '', location.pathname + (location.hash || '#home'));
        setTimeout(() => handleCode(Requests.decode(code)), 300);
      } else if (fcode) {
        history.replaceState(null, '', location.pathname + (location.hash || '#home'));
        setTimeout(() => Family.handle(fcode), 300);
      } else if (shortcut) {
        history.replaceState(null, '', location.pathname + location.hash);
        if (shortcut === 'in' && Family.isKid()) Family.openAsk();
        else if (shortcut === 'in' || shortcut === 'out') openTx(shortcut);
        else if (shortcut === 'buck') openBuck();
        else if (shortcut === 'ask') Ask.open(openSheet);
      }
      // add any repeats that are due
      const due = Store.runRepeats();
      if (due) { setTimeout(() => notify(due + (due === 1 ? ' repeat was' : ' repeats were') + ' added'), 500); Inbox.add(due + (due === 1 ? ' repeat was' : ' repeats were') + ' added to your transactions', { kind: 'repeat', go: { tab: 'activity' } }); }
      Inbox.check();
      // show whats new once (only for people who already used it)
      // just restored from a backup or move link
      let restored = false;
      try { restored = sessionStorage.getItem('buckme:restored') === '1'; sessionStorage.removeItem('buckme:restored'); } catch (e) {}
      if (restored) {
        Store.set('seen', 10);
        setTimeout(() => notify('Welcome back! Your Buckly is restored 🎉', Lock.isOn() ? null : { label: 'Add a PIN', fn: () => openLockSettings() }), 400);
        Inbox.add('Your Buckly was restored 🎉' + (Lock.isOn() ? '' : ' Tap to add a PIN'), { kind: 'backup', go: Lock.isOn() ? null : { a: 'lock-settings' } });
      }
      // a move link is waiting
      if (!code && !fcode && !restored && Move.checkPending()) return;
      if (Store.state.seen < 10) {
        const old = Store.state.tx.length > 0;
        Store.set('seen', 10);
        if (old && !code && !fcode && !shortcut) setTimeout(() => { if (sheet.hidden) openWhatsNew(); }, 700);
      }
    };

    Lock.init();
    Legal.fromURL();
    Flow.begin({ code: code || fcode, fam: !code && !!fcode, ready });

    // phone home screen app gets a paste button at the top
    if (Flow.isMobile && isInstalled()) $('#pasteTop').hidden = false;
    Receipts.cleanup();
    matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (Store.state.theme === 'auto') applyTheme(); });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden || document.documentElement.classList.contains('locked')) return;
      const n = Store.runRepeats();
      if (n) { notify(n + (n === 1 ? ' repeat was' : ' repeats were') + ' added'); Inbox.add(n + (n === 1 ? ' repeat was' : ' repeats were') + ' added to your transactions', { kind: 'repeat', go: { tab: 'activity' } }); }
      Inbox.check();
      if (sheet.hidden) render();
      // look for updates every 30 mins or so
      if (Date.now() - lastCheck > 30 * 60000) checkUpdate(false);
    });
  }

  // run a button action from code (the notification center uses this)
  function run(action, id) {
    const b = document.createElement('button');
    b.hidden = true;
    b.dataset.action = action;
    if (id) b.dataset.id = id;
    document.body.appendChild(b);
    b.click();
    b.remove();
  }

  return { activity, isInstalled, start, VERSION, run, hasUpdate: () => !!waitingSW,
    openSheet, closeSheet, notify, render, handoff, promptInstall, cheer, shareLink, copyText };
})();

try {
  App.start();
  if (window.BucklyCrash) BucklyCrash.ready();
} catch (e) {
  if (window.BucklyCrash) BucklyCrash.show(e); else throw e;
}