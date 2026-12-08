// Buckly - © 2026 Buckly. All rights reserved.
// the backup & move screens: back up now, move to another device, restore

const Move = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const DEV = () => (Flow.isMobile ? 'phone' : 'device');
  const PEND = 'buckme:move';
  const mb = n => (n / 1048576 >= 0.1 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  const copy = (t, msg) => App.copyText(t).then(() => App.notify(msg)).catch(() => App.notify('Couldn\'t copy. Press and hold to copy it instead'));
  const fileName = () => 'Buckly Backup ' + todayISO() + '.buckly';

  function pwFields(required) {
    return `
      <label class="field"><span class="fl">Password${required ? '' : ' (recommended)'}</span>
        <div class="pw-wrap"><input name="pw" type="password" autocomplete="new-password" minlength="6" maxlength="64" placeholder="At least 6 characters"><button type="button" class="pw-eye" data-eye aria-label="Show password">${ic('eye')}</button></div></label>
      <label class="field"><span class="fl">Type it again</span><input name="pw2" type="password" autocomplete="new-password" maxlength="64"></label>
      <p class="hint" style="text-align:left;margin:-4px 0 14px">${ic('lock')} Write it down somewhere safe. We can't reset it, because we never see it.</p>`;
  }
  function wireEye(root) {
    root.querySelectorAll('[data-eye]').forEach(btn => btn.addEventListener('click', () => {
      const f = btn.closest('form');
      const show = f.pw.type === 'password';
      f.pw.type = f.pw2.type = show ? 'text' : 'password';
    }));
  }
  function checkPw(form, required) {
    const a = form.pw.value, b = form.pw2.value;
    if (!a && !b && !required) return { pw: '' };
    if (a.length < 6) return { err: 'Password needs at least 6 characters' };
    if (a !== b) return { err: 'Passwords don\'t match' };
    return { pw: a };
  }
  function err(root, msg) { const p = $('.err', root); p.textContent = msg; p.hidden = !msg; }

  // ---------- main sheet ----------
  function open() {
    const s = Store.state;
    const kid = !!s.kid;
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Backup &amp; move</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div class="bk-status">
        <div class="bk-row"><span class="bk-ic ${s.backupAt ? 'ok' : 'warn'}">${ic(s.backupAt ? 'check' : 'save')}</span>
          <div><b>${s.backupAt ? 'Last backup ' + Backup.ago(s.backupAt) : 'Never backed up'}</b><span>${s.backupAt ? new Date(s.backupAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Your Buckly only lives on this ' + DEV() + ' right now'}</span></div></div>
        <div class="bk-row" id="bkProt"><span class="bk-ic">${ic('shield')}</span><div><b>Checking storage…</b><span></span></div></div>
      </div>
      <div class="list sheet-list">
        <button class="row" data-mv="backup"><span class="ri">${ic('save')}</span><div class="rt"><div class="t1">Back up now</div><div class="t2">Save a locked backup file to Files, iCloud, Google Drive or your computer</div></div>${CHEV}</button>
        ${kid ? '' : `<button class="row" data-mv="move"><span class="ri">${ic('phone')}</span><div class="rt"><div class="t1">Move to another device</div><div class="t2">Phone to PC, PC to phone or to a new phone</div></div>${CHEV}</button>
        <button class="row" data-mv="restore"><span class="ri">${ic('open')}</span><div class="rt"><div class="t1">Restore</div><div class="t2">From a backup file or a move link</div></div>${CHEV}</button>`}
      </div>
      <p class="hint" style="text-align:left;margin:14px 2px 0">Backups and move links are locked with your password and never go through our servers. PINs aren't included, so set a new one after you restore.</p>`, root => {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-mv]');
        if (!b) return;
        const a = b.dataset.mv;
        if (a === 'backup') backupNow();
        else if (a === 'move') move();
        else if (a === 'restore') { if (Family.isKid()) Family.parentGate(restoreMenu); else restoreMenu(); }
      });
      protection(root);
    });
  }

  async function protection(root) {
    const box = $('#bkProt', root);
    if (!box) return;
    let ok = await Backup.persisted();
    if (!ok) ok = await Backup.protect();
    if (!document.contains(box)) return;
    const iosSafari = Flow.isIOS && !Flow.isInstalled();
    box.innerHTML = ok
      ? `<span class="bk-ic ok">${ic('shield')}</span><div><b>Protected on this ${DEV()}</b><span>Your browser won't clear Buckly to free up space</span></div>`
      : iosSafari
        ? `<span class="bk-ic warn">${ic('shield')}</span><div><b>Not protected yet</b><span>Safari can clear websites you don't open for a while. Add Buckly to your Home Screen to keep it safe.</span></div>`
        : `<span class="bk-ic warn">${ic('shield')}</span><div><b>Not fully protected</b><span>Your browser might clear Buckly if space runs low. ${Flow.isInstalled() ? 'Back up regularly to be safe.' : 'Installing Buckly helps keep it safe.'}</span></div>`;
  }

  // ---------- back up now ----------
  async function backupNow() {
    const info = await Backup.receiptsInfo();
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Back up now</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <form id="bf" novalidate>
        <label class="agree-check bk-toggle"><input type="checkbox" name="lock" checked><span class="ac-box"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></span><span>Lock it with a password</span></label>
        <div id="pwBox">${pwFields(false)}</div>
        ${info.n ? `<label class="agree-check bk-toggle"><input type="checkbox" name="rc" ${info.size < 30 * 1048576 ? 'checked' : ''}><span class="ac-box"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></span><span>Include ${info.n} receipt ${info.n === 1 ? 'photo' : 'photos'} (${mb(info.size)})</span></label>` : ''}
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">Make backup</button>
      </form>`, root => {
      const f = $('#bf', root);
      wireEye(root);
      f.lock.addEventListener('change', () => { $('#pwBox', root).hidden = !f.lock.checked; });
      f.addEventListener('submit', async e => {
        e.preventDefault();
        let pw = '';
        if (f.lock.checked) {
          const c = checkPw(f, true);
          if (c.err) return err(root, c.err);
          pw = c.pw;
        }
        const btn = f.querySelector('button[type=submit]');
        btn.disabled = true; btn.textContent = 'Locking it up…';
        try {
          const text = await Backup.pack(await Backup.build(!!(f.rc && f.rc.checked)), pw);
          ready(new Blob([text], { type: 'application/octet-stream' }), !!pw);
        } catch (x) {
          btn.disabled = false; btn.textContent = 'Make backup';
          err(root, 'Something went wrong making the backup. Try again.');
        }
      });
    });
  }

  // second tap saves it (phones only allow the share sheet right after a tap)
  function ready(blob, locked) {
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Backup ready</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div class="bk-ready"><span class="bk-file">${ic('save')}</span><b>${esc(fileName())}</b><span>${mb(blob.size)}${locked ? ' · locked with your password' : ' · not locked'}</span></div>
      <p class="hint" style="text-align:left;margin:0 0 14px">${Flow.isMobile ? 'Tap Save, then pick <b>Save to Files</b> (iCloud Drive or Google Drive is best), or AirDrop it to your computer.' : 'It goes to your Downloads folder. Keep a copy somewhere safe, like a cloud drive or USB stick.'}</p>
      <button class="btn btn-p btn-w" id="sv">Save backup</button>`, root => {
      $('#sv', root).addEventListener('click', async () => {
        const r = await Share.send(blob, fileName(), 'My Buckly backup');
        if (r === 'cancel') return;
        Backup.done();
        App.closeSheet();
        App.notify('Backup saved 💾');
      });
    });
  }

  // ---------- move to another device ----------
  function move() {
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Move to another device</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <p class="hint" style="text-align:left;margin:-6px 0 14px">This makes a private link with your Buckly inside it, locked with a password. Open it on your other device and type the password. The link works for ${Backup.LINK_HOURS} hours.</p>
      <form id="mf" novalidate>
        ${pwFields(true)}
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">Make move link</button>
      </form>`, root => {
      const f = $('#mf', root);
      wireEye(root);
      f.addEventListener('submit', async e => {
        e.preventDefault();
        const c = checkPw(f, true);
        if (c.err) return err(root, c.err);
        const btn = f.querySelector('button[type=submit]');
        btn.disabled = true; btn.textContent = 'Locking it up…';
        try { showLink(await Backup.makeLink(c.pw)); }
        catch (x) { btn.disabled = false; btn.textContent = 'Make move link'; err(root, 'Something went wrong. Try again.'); }
      });
    });
  }

  function showLink(url) {
    const qr = Backup.qrSVG(url);
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Your move link</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      ${qr ? `<div class="mv-qr">${qr}<span>Scan this with your other phone's camera</span></div>` : ''}
      <div class="mv-btns">
        <button class="btn btn-p btn-w" id="shL">${ic('share')} Send link to your other device</button>
        <button class="btn btn-g btn-w" id="cpL">Copy link</button>
      </div>
      <div class="mv-steps">
        <b>On your other device:</b>
        <ol>
          <li>${qr ? 'Scan the code, or open' : 'Open'} the link (AirDrop, Messages, email it to yourself...)</li>
          <li>Using the Buckly app on a phone? Copy the link, open Buckly and tap <b>Paste link</b> at the top (or <b>Restore your Buckly</b> if it's brand new)</li>
          <li>Type your password and you're done</li>
        </ol>
      </div>
      <p class="hint" style="text-align:left;margin:10px 0 0">${qr ? '' : 'Too much data for a QR code, so send the link instead. '}Receipt photos don't fit in a link. To move those too, use Back up now and open the file on your other device.</p>`, root => {
      $('#shL', root).addEventListener('click', async () => {
        if (navigator.share) { try { await navigator.share({ title: 'Move my Buckly', url }); Backup.done(); return; } catch (e) { if (e.name === 'AbortError') return; } }
        copy(url, 'Link copied. Paste it on your other device');
        Backup.done();
      });
      $('#cpL', root).addEventListener('click', () => { copy(url, 'Link copied'); Backup.done(); });
    });
  }

  // ---------- restore ----------
  // works anywhere (in the app, during setup, on the landing page)
  function restoreMenu() {
    if (typeof App !== 'undefined') App.closeSheet();
    screen(`
      <span class="mv-lock">${ic('open')}</span>
      <h2>Restore your Buckly</h2>
      <p>Bring your Buckly over from another device or a backup.</p>
      <button class="btn btn-p btn-w" id="rsFile">${ic('save')} Choose a backup file</button>
      <div class="mv-or"><span>or paste a move link</span></div>
      <form id="rsLink" novalidate>
        <input name="link" class="mv-in" autocomplete="off" placeholder="https://...#move=..." aria-label="Move link">
        <p class="err" hidden></p>
        <button class="btn btn-g btn-w" type="submit">Continue</button>
      </form>`, el => {
      $('#rsFile', el).addEventListener('click', pickFile);
      const f = $('#rsLink', el);
      f.link.addEventListener('focus', async () => {
        if (f.link.value) return;
        try { const t = await navigator.clipboard.readText(); if (Backup.extract(t)) f.link.value = t; } catch (e) {}
      }, { once: true });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const code = Backup.extract(f.link.value);
        if (!code) return err(el, 'That doesn\'t look like a Buckly move link');
        receive(code, 'pasted');
      });
    });
  }

  function pickFile() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.hidden = true;
    document.body.appendChild(inp);
    inp.addEventListener('change', () => {
      const file = inp.files[0];
      inp.remove();
      if (!file) return;
      const r = new FileReader();
      r.onload = () => receive(String(r.result), 'file');
      r.readAsText(file);
    }, { once: true });
    inp.click();
  }

  // full screen, so it also works during setup and before login
  let ov = null;
  function close() { if (ov) { ov.remove(); ov = null; } }
  function screen(html, wire) {
    close();
    ov = document.createElement('div');
    ov.className = 'lock-screen mv-screen';
    ov.innerHTML = `<div class="mv-box"><button class="x mv-x" aria-label="Close">✕</button>${html}</div>`;
    document.body.appendChild(ov);
    ov.querySelector('.mv-x').addEventListener('click', close);
    wire && wire(ov);
  }

  function receive(text, from) {
    // phone browser but buckly is installed as an app? it has to happen inside the app
    if (from === 'link' && Flow.isMobile && !Flow.isInstalled()) return openInApp(text);
    if (Backup.isLocked(text)) return askPw(text);
    Backup.unpack(text).then(preview).catch(e => fail(e.message));
  }

  function openInApp(text) {
    const url = stash() || location.href;
    screen(`
      <span class="b-logo huge" aria-hidden="true">b</span>
      <h2>Move your Buckly here</h2>
      <p>To put it in the Buckly app on this phone:</p>
      <ol class="mv-ol">
        <li>Tap <b>Copy link</b></li>
        <li>${Flow.isIOS ? 'Add Buckly to your Home Screen (Share, then Add to Home Screen) if you haven\'t yet' : 'Install Buckly if you haven\'t yet'}</li>
        <li>Open Buckly and tap <b>Moving from another device?</b> (or <b>Paste link</b>)</li>
      </ol>
      <button class="btn btn-p btn-w" id="mvCopy">Copy link</button>
      <button class="pin-forgot" id="mvHere">Use it in this browser instead</button>`, el => {
      $('#mvCopy', el).addEventListener('click', () => copy(url, 'Link copied. Now open Buckly'));
      $('#mvHere', el).addEventListener('click', () => { if (Backup.isLocked(text)) askPw(text); else Backup.unpack(text).then(preview).catch(e => fail(e.message)); });
    });
  }

  function askPw(text) {
    screen(`
      <span class="mv-lock">${ic('lock')}</span>
      <h2>Enter your password</h2>
      <p>This Buckly is locked. Type the password you picked when you made it.</p>
      <form id="pwf" novalidate>
        <div class="pw-wrap"><input name="pw" type="password" autocomplete="current-password" maxlength="64" placeholder="Password"><button type="button" class="pw-eye" data-eye1 aria-label="Show password">${ic('eye')}</button></div>
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">Unlock</button>
      </form>`, el => {
      const f = $('#pwf', el);
      $('[data-eye1]', el).addEventListener('click', () => { f.pw.type = f.pw.type === 'password' ? 'text' : 'password'; });
      setTimeout(() => f.pw.focus(), 60);
      f.addEventListener('submit', async e => {
        e.preventDefault();
        const btn = f.querySelector('button[type=submit]');
        btn.disabled = true; btn.textContent = 'Unlocking…';
        try { preview(await Backup.unpack(text, f.pw.value)); }
        catch (x) {
          btn.disabled = false; btn.textContent = 'Unlock';
          if (x.message === 'badpw') { err(el, 'Wrong password. Try again.'); f.pw.select(); }
          else fail(x.message);
        }
      });
    });
  }

  function fail(code) {
    screen(`
      <span class="mv-lock warn">${ic('close')}</span>
      <h2>${code === 'expired' ? 'This link expired' : 'Can\'t open that'}</h2>
      <p>${code === 'expired' ? 'Move links only work for ' + Backup.LINK_HOURS + ' hours. Make a new one on your other device.' : 'That isn\'t a Buckly backup, or it got cut off. Try making a new one.'}</p>
      <button class="btn btn-p btn-w" id="mvOk">OK</button>`, el => $('#mvOk', el).addEventListener('click', close));
  }

  function preview(b) {
    const d = b.data || {};
    const pr = b.profile || {};
    const name = pr.name || d.name || 'Your Buckly';
    const nTx = Array.isArray(d.tx) ? d.tx.length : 0;
    const nRc = Object.keys(b.receipts || {}).length;
    const me = Profiles.current();
    const fresh = !me.setup;
    const av = Profiles.avatarHTML({ name, avatar: pr.avatar || { color: '#8b3dff' } }, 'mv-av');
    const isKidHere = Family.isKid();
    screen(`
      ${av}
      <h2>${esc(name)}${pr.username ? `<small>@${esc(pr.username)}</small>` : ''}</h2>
      <div class="mv-sum">
        <div><b>${nTx}</b><span>transactions</span></div>
        <div><b>${money(Number(d.savings) || 0)}</b><span>Family Savings</span></div>
        <div><b>${Array.isArray(d.pots) ? d.pots.length : 0}</b><span>pots</span></div>
      </div>
      <p>${b.created ? 'From ' + new Date(b.created).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + '. ' : ''}${nRc ? nRc + ' receipt photos included.' : ''}</p>
      ${fresh
        ? `<button class="btn btn-p btn-w" data-ap="replace">Restore it here</button>`
        : isKidHere
          ? `<p class="err">Kid profiles can't restore. Ask a parent to do it from their profile.</p>`
          : `<button class="btn btn-p btn-w" data-ap="new">Add as a new profile</button>
             <button class="btn btn-g btn-w" data-ap="replace" style="margin-top:8px">Replace ${esc(me.name || 'this profile')}'s data</button>
             <p class="hint" style="margin-top:10px">Add as a new profile keeps everything that's already here.</p>`}
      <button class="pin-forgot" id="mvCancel">Cancel</button>`, el => {
      $('#mvCancel', el).addEventListener('click', close);
      el.addEventListener('click', async e => {
        const btn = e.target.closest('[data-ap]');
        if (!btn) return;
        const mode = btn.dataset.ap;
        if (mode === 'replace' && !fresh && btn.dataset.sure !== '1') {
          btn.dataset.sure = '1';
          btn.classList.add('btn-danger');
          btn.textContent = 'Tap again to replace everything';
          return;
        }
        el.querySelectorAll('button').forEach(x => { x.disabled = true; });
        btn.textContent = 'Restoring…';
        try { clearPending(); await Backup.apply(b, mode); }
        catch (x) { fail('bad'); }
      });
    });
  }

  // ---------- links that arrive with the page ----------
  // the #move= part is taken off the address right away so it doesnt sit in history
  function stash() { try { return sessionStorage.getItem(PEND); } catch (e) { return null; } }
  function clearPending() { try { sessionStorage.removeItem(PEND); } catch (e) {} }
  function fromURL() {
    if (!/^#move=/.test(location.hash)) return;
    try { sessionStorage.setItem(PEND, location.href); } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search);
  }
  // called when its safe to show (after login, during setup, or on the landing page)
  function checkPending() {
    const link = stash();
    if (!link || ov) return false;
    const code = Backup.extract(link);
    if (!code) { clearPending(); return false; }
    receive(code, 'link');
    return true;
  }

  return { open, backupNow, move, restoreMenu, pickFile, receive, fromURL, checkPending, close };
})();