// Buckly - © 2026 Buckly. All rights reserved.
// app lock: pin + face id / fingerprint
// saved apart from the money data so backups dont carry ur pin to another device

const Lock = (() => {
  const KEY = Profiles.current().lockKey;
  const AUTO_MS = 60000; // lock again after 1 min away
  let cfg = load();
  let unlocked = !cfg;
  let hiddenAt = 0;
  let screen = null;

  function load() {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null');
      return c && c.hash && c.salt ? c : null;
    } catch (e) { return null; }
  }
  function save() {
    try {
      if (cfg) localStorage.setItem(KEY, JSON.stringify(cfg));
      else localStorage.removeItem(KEY);
    } catch (e) {}
  }

  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rand = n => crypto.getRandomValues(new Uint8Array(n));

  async function hash(pin, salt) {
    if (crypto.subtle) {
      const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
      return b64(d);
    }
    let h = 7;
    for (const c of salt + pin) h = (h * 31 + c.charCodeAt(0)) | 0;
    return String(h);
  }

  async function setPin(pin) {
    const salt = b64(rand(16));
    cfg = { hash: await hash(pin, salt), salt, bio: cfg ? cfg.bio : '', fails: 0, until: 0 };
    save();
  }
  async function check(pin) { return !!cfg && (await hash(pin, cfg.salt)) === cfg.hash; }
  function off() { cfg = null; unlocked = true; save(); }
  const isOn = () => !!cfg;
  const hasBio = () => !!(cfg && cfg.bio);

  async function bioAvailable() {
    try {
      return !!(window.PublicKeyCredential && window.isSecureContext &&
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch (e) { return false; }
  }

  async function enableBio() {
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge: rand(32),
        rp: { name: 'Buckly' },
        user: { id: rand(16), name: 'Buckly', displayName: 'Buckly' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        timeout: 60000
      }
    });
    cfg.bio = b64(cred.rawId);
    save();
  }
  function disableBio() { if (cfg) { cfg.bio = ''; save(); } }

  async function bioCheck() {
    await navigator.credentials.get({
      publicKey: {
        challenge: rand(32),
        allowCredentials: [{ type: 'public-key', id: unb64(cfg.bio) }],
        userVerification: 'required',
        timeout: 60000
      }
    });
    return true;
  }

  // number pad, used on the lock screen and when setting a pin
  function pad(el, opts) {
    let val = '';
    el.innerHTML = `
      <div class="pin-title">${opts.title}</div>
      <div class="pin-sub" aria-live="assertive">${opts.sub || ''}</div>
      <div class="pin-dots" aria-hidden="true">${'<i></i>'.repeat(4)}</div>
      <div class="sr-only" aria-live="polite" id="pinLive"></div>
      <div class="pin-keys">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('')}
        ${opts.bio ? '<button type="button" data-k="bio" class="pk-bio" aria-label="Use Face ID or fingerprint"><svg viewBox="0 0 24 24"><path d="M7 3.5H5A1.5 1.5 0 0 0 3.5 5v2M17 3.5h2A1.5 1.5 0 0 1 20.5 5v2M7 20.5H5A1.5 1.5 0 0 1 3.5 19v-2M17 20.5h2a1.5 1.5 0 0 0 1.5-1.5v-2M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 16c1.5 1 3.5 1 5 0"/></svg></button>' : '<span></span>'}
        <button type="button" data-k="0">0</button>
        <button type="button" data-k="del" class="pk-del" aria-label="Delete">⌫</button>
      </div>
      ${opts.foot || ''}`;
    const dots = el.querySelectorAll('.pin-dots i');
    const sub = el.querySelector('.pin-sub');
    let busy = false;
    let queue = [];
    const live = el.querySelector('#pinLive');
    const paint = () => { dots.forEach((d, i) => d.classList.toggle('on', i < val.length)); if (live) live.textContent = val.length + ' of 4 digits entered'; };
    async function press(k) {
      // fast typers: keep keys pressed while we check the pin
      if (busy) { if (k !== 'bio') queue.push(k); return; }
      if (k === 'bio') { opts.bio(); return; }
      if (k === 'del') { val = val.slice(0, -1); paint(); return; }
      if (val.length >= 4) return;
      val += k;
      paint();
      if (val.length === 4) {
        busy = true;
        const v = val;
        await new Promise(r => setTimeout(r, 120));
        const ok = await opts.done(v);
        busy = false;
        if (!ok) {
          el.querySelector('.pin-dots').classList.remove('shake');
          void el.offsetWidth;
          el.querySelector('.pin-dots').classList.add('shake');
          if (navigator.vibrate) try { navigator.vibrate(80); } catch (e) {}
        }
        val = '';
        paint();
        const q = queue;
        queue = [];
        for (const x of q) await press(x);
      }
    }
    el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
    const key = e => {
      if (!document.contains(el)) { document.removeEventListener('keydown', key); return; }
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); press('del'); }
    };
    document.addEventListener('keydown', key);
    return {
      setSub(t) { sub.textContent = t; },
      stop() { document.removeEventListener('keydown', key); }
    };
  }

  // the lock screen
  function show(onUnlock) {
    if (screen) return;
    unlocked = false;
    document.documentElement.classList.add('locked');
    screen = document.createElement('div');
    screen.className = 'lock-screen';
    screen.innerHTML = '<div class="lock-in"></div>';
    document.body.appendChild(screen);
    const box = screen.querySelector('.lock-in');
    let p = null;

    const done = () => {
      if (p) p.stop();
      screen.remove();
      screen = null;
      unlocked = true;
      if (cfg) { cfg.fails = 0; cfg.until = 0; save(); }
      document.documentElement.classList.remove('locked');
      if (onUnlock) onUnlock();
    };

    const bio = hasBio() ? async () => {
      try { await bioCheck(); done(); } catch (e) { if (p) p.setSub('Use your PIN instead'); }
    } : null;

    function showPad() {
      const me = Profiles.current();
      box.innerHTML = `${Profiles.avatarHTML(me, 'big')}<div class="lock-pad"></div>`;
      p = pad(box.querySelector('.lock-pad'), {
        title: 'Hey ' + (me.name ? me.name.replace(/[<>&"]/g, '') : 'there'),
        sub: 'Enter your PIN',
        bio,
        foot: '<button type="button" class="pin-forgot">Forgot PIN?</button>' + (Profiles.all().length > 1 ? '<button type="button" class="pin-forgot pin-switch">Switch profile</button>' : ''),
        done: async v => {
          const wait = cfg.until - Date.now();
          if (wait > 0) { p.setSub('Too many tries. Wait ' + Math.ceil(wait / 1000) + 's'); return false; }
          if (await check(v)) { done(); return true; }
          cfg.fails = (cfg.fails || 0) + 1;
          if (cfg.fails >= 5) { cfg.until = Date.now() + 30000; cfg.fails = 0; p.setSub('Too many tries. Wait 30s'); }
          else p.setSub('Wrong PIN');
          save();
          return false;
        }
      });
      box.querySelector('.pin-forgot').addEventListener('click', showForgot);
      const sw = box.querySelector('.pin-switch');
      if (sw) sw.addEventListener('click', () => { p.stop(); screen.remove(); screen = null; Flow.picker(); });
    }

    // forgot pin = wipe everything (theres no other way in, its all on the device)
    // u have to type ERASE so u cant do it by accident
    function showForgot() {
      if (p) { p.stop(); p = null; }
      box.innerHTML = `
        ${Profiles.avatarHTML(Profiles.current(), 'big')}
        <div class="pin-title">Forgot your PIN?</div>
        <p class="forgot-txt">Buckly keeps everything on this device, so the only way back in without your PIN is to delete this account and make a new one.</p>
        <p class="forgot-txt">Your transactions, savings, pots, receipts and cards will be deleted. If you have a backup file you can restore it after.</p>
        ${bio ? '<button type="button" class="btn btn-g btn-w" id="fBio">Try Face ID / fingerprint</button>' : ''}
        <label class="field forgot-field"><span class="fl">Type ERASE to confirm</span>
          <input id="fWord" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ERASE"></label>
        <button type="button" class="btn btn-d btn-w" id="fGo" disabled>Delete account</button>
        <button type="button" class="btn btn-p btn-w" id="fBack">Back to PIN</button>`;
      const word = box.querySelector('#fWord');
      const go = box.querySelector('#fGo');
      const ok = () => ['ERASE', 'EFFACER'].includes(word.value.trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
      word.addEventListener('input', () => { go.disabled = !ok(); });
      go.addEventListener('click', () => {
        if (!ok()) return;
        Flow.deleteAccount();
      });
      box.querySelector('#fBack').addEventListener('click', showPad);
      const fb = box.querySelector('#fBio');
      if (fb) fb.addEventListener('click', bio);
    }

    showPad();
    if (bio) setTimeout(bio, 350);
  }

  // relock after being away (only if theres a pin)
  function init() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (cfg && unlocked && hiddenAt && Date.now() - hiddenAt > AUTO_MS) show();
    });
  }

  return { isOn, hasBio, setPin, check, off, bioAvailable, enableBio, disableBio, bioCheck, pad, init, show, isUnlocked: () => unlocked };
})();