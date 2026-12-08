const App = (() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const view = $('#view');
  const sheet = $('#sheet');
  const backdrop = $('#backdrop');
  const notifEl = $('#notif');
  const TABS = ['home', 'activity', 'savings', 'more'];

  let tab = 'home';
  let lastFocus = null;
  let notifTimer = null;
  let installPrompt = null;
  const activity = { q: '', filter: 'all' };

  // install app
  const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
  window.addEventListener('appinstalled', () => { installPrompt = null; notify('BuckMe installed'); render(); });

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
    openSheet(`${head('Install BuckMe')}<ol class="steps">${steps}</ol>
      <button class="btn btn-p btn-w" data-action="close">Got it</button>`);
  }

  // tabs
  function route() {
    const t = location.hash.slice(1);
    tab = TABS.includes(t) ? t : 'home';
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    document.querySelectorAll('#tabs a').forEach(a => {
      const on = a.dataset.tab === tab;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    view.innerHTML = Views[tab]();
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
    // dont kick them out of the search box
    if (tab === 'activity' && document.activeElement && document.activeElement.id === 'search') listActivity();
    else render();
    const hit = Store.takeNewMilestones();
    if (hit.length) {
      const m = hit[hit.length - 1];
      setTimeout(() => notify(`Goal reached: ${m.name}. ${CARDS[m.card].name} card unlocked in Perks`), 400);
    }
  });

  // popups
  const head = title => `<div class="grab"></div><div class="sh"><h2>${title}</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>`;

  function amountInput(value, label) {
    return `<div class="amount"><span class="cur">${esc(Store.state.currency)}</span>
      <input name="amount" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="${label || 'Amount'}" value="${value || ''}" autofocus></div>`;
  }

  function openSheet(html, onMount) {
    lastFocus = document.activeElement;
    sheet.innerHTML = html;
    sheet.hidden = false;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    if (onMount) onMount(sheet);
    // make the big number box grow as u type so the $ stays next to it
    const amt = sheet.querySelector('.amount input');
    if (amt) {
      const fit = () => { amt.style.width = Math.max(1, (amt.value || amt.placeholder).length) * 0.62 + 0.3 + 'em'; };
      amt.addEventListener('input', fit);
      fit();
    }
    const first = sheet.querySelector('[autofocus]');
    if (first) setTimeout(() => first.focus(), 60);
  }

  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    backdrop.hidden = true;
    sheet.innerHTML = '';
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
        <label class="field"><span class="fl">Note</span><input name="note" maxlength="60" placeholder="${type === 'in' ? 'e.g. Weekend shift' : 'e.g. Cluckin\' Bell'}" value="${editing ? esc(tx.note) : ''}"></label>
        <label class="field"><span class="fl">Date</span><input type="date" name="date" value="${editing ? tx.date : todayISO()}"></label>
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
      form.addEventListener('submit', e => {
        e.preventDefault();
        const amount = readAmount(form);
        if (amount == null) return;
        const date = /^\d{4}-\d{2}-\d{2}$/.test(form.date.value) ? form.date.value : todayISO();
        const data = { type, amount, cat, note: form.note.value.trim().slice(0, 60), date };
        if (editing) { Store.updateTx(tx.id, data); notify('Saved'); }
        else { Store.addTx(data); notify((type === 'in' ? 'Added ' : 'Spent ') + moneyText(amount)); }
        closeSheet();
      });
      deleteBtn(root, tx);
    });
  }

  // pay someone
  function openPay(tx) {
    const editing = !!tx;
    openSheet(`
      ${head(editing ? 'Edit payment' : 'Pay Someone')}
      <form id="f" novalidate>
        ${amountInput(editing ? (tx.amount / 100).toFixed(2) : '')}
        <p class="err" hidden></p>
        <label class="field"><span class="fl">To</span><input name="to" maxlength="30" placeholder="Name" value="${editing ? esc(tx.to) : ''}"></label>
        <label class="field"><span class="fl">For</span><input name="note" maxlength="60" placeholder="e.g. Rent, pizza, gas money" value="${editing ? esc(tx.note) : ''}"></label>
        <label class="field"><span class="fl">Date</span><input type="date" name="date" value="${editing ? tx.date : todayISO()}"></label>
        <button class="btn btn-p btn-w" type="submit">${editing ? 'Save' : 'Pay'}</button>
        ${editing ? '<button type="button" class="btn btn-d btn-w" id="del">Delete</button>' : ''}
      </form>`, root => {
      const form = $('#f', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const amount = readAmount(form);
        if (amount == null) return;
        const to = form.to.value.trim();
        if (!to) return err(form, 'Who are you paying?');
        const date = /^\d{4}-\d{2}-\d{2}$/.test(form.date.value) ? form.date.value : todayISO();
        const data = { type: 'out', cat: 'pay', amount, to, note: form.note.value.trim().slice(0, 60), date };
        if (editing) { Store.updateTx(tx.id, data); notify('Saved'); }
        else { Store.addTx(data); notify('Paid ' + to + ' ' + moneyText(amount)); }
        closeSheet();
      });
      deleteBtn(root, tx);
    });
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
        notify(moneyText(amount) + ' moved to Family Savings');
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
        <label class="field"><input name="name" maxlength="24" placeholder="e.g. Lucia" value="${esc(Store.state.name)}" autofocus></label>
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
    openSheet(`
      ${head('Reset BuckMe?')}
      <p class="hint" style="text-align:left;margin:0 0 16px">This wipes your transactions, Family Savings and cards on this device. Back up first if you might want it.</p>
      <button class="btn btn-g btn-w" data-action="export">Back Up first</button>
      <button class="btn btn-d btn-w" id="go">Reset everything</button>`, root => {
      const go = $('#go', root);
      go.addEventListener('click', () => twoTap(go, 'Tap again to wipe it', () => {
        Store.reset();
        closeSheet();
        notify('BuckMe reset');
        location.hash = '#home';
      }));
    });
  }

  // backup
  function exportData() {
    const url = URL.createObjectURL(new Blob([Store.exportJSON()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'buckme-backup-' + todayISO() + '.json';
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
      catch (e) { notify('That file isn\'t a BuckMe backup'); }
    };
    r.readAsText(file);
  });

  // phone style notification
  function notify(msg, undo) {
    clearTimeout(notifTimer);
    notifEl.innerHTML = `<span class="b-logo">b</span><div class="nt"><div class="n1">BuckMe · now</div><div class="n2"></div></div>`;
    notifEl.querySelector('.n2').textContent = msg;
    if (undo) {
      const b = document.createElement('button');
      b.textContent = 'Undo';
      b.addEventListener('click', () => { undo(); notifEl.hidden = true; });
      notifEl.appendChild(b);
    }
    notifEl.hidden = false;
    notifTimer = setTimeout(() => { notifEl.hidden = true; }, undo ? 5000 : 2800);
  }

  // all the buttons
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    switch (el.dataset.action) {
      case 'add-cash': closeSheet(); openTx('in'); break;
      case 'spend': closeSheet(); openTx('out'); break;
      case 'pay': closeSheet(); openPay(); break;
      case 'buck': closeSheet(); openBuck(); break;
      case 'take-out': openTakeOut(); break;
      case 'edit-tx': {
        const t = Store.state.tx.find(x => x.id === el.dataset.id);
        if (!t) break;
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
      case 'export': exportData(); break;
      case 'import': fileIn.click(); break;
      case 'reset': openReset(); break;
      case 'close': closeSheet(); break;
    }
  });

  backdrop.addEventListener('click', closeSheet);

  // pc shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSheet(); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (typing || e.ctrlKey || e.metaKey || e.altKey || !sheet.hidden) return;
    const k = e.key.toLowerCase();
    if (k === 'a') { e.preventDefault(); openTx('in'); }
    else if (k === 's') { e.preventDefault(); openTx('out'); }
    else if (k === 'p') { e.preventDefault(); openPay(); }
    else if (k === 'b') { e.preventDefault(); openBuck(); }
    else if (['1', '2', '3', '4'].includes(k)) location.hash = '#' + TABS[Number(k) - 1];
    else if (k === '/' && tab === 'activity') { e.preventDefault(); $('#search').focus(); }
  });

  // start
  function start() {
    window.addEventListener('hashchange', route);
    route();

    // long press app icon shortcuts
    const p = new URLSearchParams(location.search).get('new');
    if (p === 'in' || p === 'out') {
      openTx(p);
      history.replaceState(null, '', location.pathname + location.hash);
    } else if (p === 'buck') {
      openBuck();
      history.replaceState(null, '', location.pathname + location.hash);
    }

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    }

    // so today/yesterday updates
    document.addEventListener('visibilitychange', () => { if (!document.hidden && sheet.hidden) render(); });
  }

  return { activity, isInstalled, start };
})();

App.start();
