// Buckly - © 2026 Buckly. All rights reserved.
// landing page, install gate, first time setup, login, profiles

const Flow = (() => {
  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);
  const isMobile = isIOS || isAndroid || /mobile/i.test(ua);
  const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const inAppBrowser = (() => {
    const m = ua.match(/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Snapchat|Line\/|Twitter|LinkedInApp|Discord/i);
    if (!m) return '';
    const n = m[0].toLowerCase();
    return n.startsWith('fb') ? 'Facebook' : n.includes('tiktok') || n.includes('musical') || n.includes('bytedance') ? 'TikTok'
      : n.includes('insta') ? 'Instagram' : n.includes('snap') ? 'Snapchat' : n.includes('twitter') ? 'X' : n.includes('discord') ? 'Discord' : 'this app\'s';
  })();
  const ss = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { sessionStorage.removeItem(k); } catch (e) {} }
  };
  let ready = () => {};

  function unhide() { document.documentElement.classList.remove('locked'); }
  function overlay(cls, html) {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    document.body.appendChild(el);
    return el;
  }

  // ---------- where to go when the app opens ----------
  function begin(opts) {
    ready = opts.ready || ready;
    // just deleted their account: show the landing page so they can make a new one
    if (ss.get('buckme:landing') === '1') { ss.del('buckme:landing'); Landing.show(); return; }
    const browserOK = ss.get('buckme:browser') === '1';
    if (isMobile && !isInstalled() && !browserOK) {
      if (opts.code) App.handoff(opts.code, () => { ss.set('buckme:browser', '1'); enterApp(); }, opts.fam);
      else Landing.show();
      return;
    }
    if (!isMobile && !isInstalled() && !Profiles.current().setup && ss.get('buckme:open') !== '1') { Landing.show(); return; }
    enterApp();
  }

  function enterApp() {
    const me = Profiles.current();
    if (Profiles.all().length > 1 && ss.get('buckme:picked') !== me.id) { picker(); return; }
    if (!me.setup) { Setup.show(); return; }
    if (Lock.isOn()) { Lock.show(done); return; }
    welcome();
  }

  function done() {
    // everyone has to agree to the terms + privacy policy (asks again if they change)
    if (!Legal.agreed()) { Legal.ask(done); return; }
    unhide();
    ready();
    ready = () => {};
  }

  // ---------- login screen when theres no pin ----------
  function welcome() {
    const me = Profiles.current();
    const el = overlay('lock-screen', `
      <div class="lock-in">
        ${Profiles.avatarHTML(me, 'big')}
        <div class="pin-title">Welcome back${me.name ? ', ' + esc(me.name) : ''}</div>
        ${me.username ? `<div class="pin-sub">@${esc(me.username)}</div>` : ''}
        <button class="btn btn-p btn-w wel-go" id="welGo">Open Buckly</button>
        ${Profiles.all().length > 1 ? '<button class="pin-forgot" id="welSw">Switch profile</button>' : ''}
      </div>`);
    const go = () => { document.removeEventListener('keydown', key); el.remove(); done(); };
    const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    document.addEventListener('keydown', key);
    el.querySelector('#welGo').addEventListener('click', go);
    const sw = el.querySelector('#welSw');
    if (sw) sw.addEventListener('click', () => { document.removeEventListener('keydown', key); el.remove(); picker(); });
  }

  // ---------- who's using buckly ----------
  function picker() {
    document.documentElement.classList.add('locked');
    const me = Profiles.current();
    const el = overlay('lock-screen', `
      <div class="lock-in picker">
        <div class="pin-title" style="font-size:24px;margin-bottom:22px">Who's using Buckly?</div>
        <div class="pick-grid">
          ${Profiles.all().map(p => `<button class="pick" data-id="${esc(p.id)}">${Profiles.avatarHTML(p, 'mid')}
            <span class="pick-n">${esc(p.name || 'New profile')}</span>${p.kind === 'kid' ? '<span class="pick-k">Kid</span>' : ''}${Profiles.hasPin(p) ? '<span class="pick-l">🔒</span>' : ''}</button>`).join('')}
          <button class="pick" data-id="__add"><span class="pav mid pav-add">+</span><span class="pick-n">Add profile</span></button>
        </div>
      </div>`);
    el.addEventListener('click', e => {
      const b = e.target.closest('.pick');
      if (!b) return;
      const id = b.dataset.id;
      if (id === '__add') { const p = Profiles.add(); Profiles.switchTo(p.id); return; }
      if (id === me.id) { ss.set('buckme:picked', id); el.remove(); enterApp(); return; }
      Profiles.switchTo(id);
    });
  }

  // wipes this profile completely, then back to the landing page (or the profile picker if others are left)
  function deleteAccount() {
    const me = Profiles.current();
    try { if (window.Receipts) Receipts.clear().catch(() => {}); } catch (e) {}
    Profiles.remove(me.id);
    ss.del('buckme:picked');
    ss.del('buckme:open');
    ss.del('buckme:browser');
    const left = Profiles.all().filter(p => p.setup);
    if (!left.length) ss.set('buckme:landing', '1');
    try { localStorage.removeItem('buckme:active'); } catch (e) {}
    history.replaceState(null, '', location.pathname + '#home');
    location.reload();
  }

  function logout() {
    App.closeSheet();
    ss.del('buckme:picked');
    document.documentElement.classList.add('locked');
    window.scrollTo(0, 0);
    ready = () => App.render();
    enterApp();
  }

  // ---------- avatar picker (setup + edit profile) ----------
  function avatarEditor(box, draft, onChange) {
    function paint() {
      box.innerHTML = `
        <div class="av-prev">${Profiles.avatarHTML({ name: draft.name, avatar: draft.avatar }, 'big')}</div>
        <div class="av-row">${Profiles.COLORS.map(c => `<button type="button" class="av-col ${draft.avatar.color === c && !draft.avatar.photo ? 'on' : ''}" data-col="${c}" style="background:${c}" aria-label="Colour"></button>`).join('')}</div>
        <div class="av-row">
          <button type="button" class="av-emo ${!draft.avatar.emoji && !draft.avatar.photo ? 'on' : ''}" data-emo="" aria-label="Use my first letter">Aa</button>
          ${Profiles.EMOJIS.map(e => `<button type="button" class="av-emo ${draft.avatar.emoji === e && !draft.avatar.photo ? 'on' : ''}" data-emo="${e}">${e}</button>`).join('')}
        </div>
        <label class="av-up">${ic('cam')}<span>${draft.avatar.photo ? 'Change photo' : 'Use a photo'}</span><input type="file" accept="image/*" hidden></label>
        ${draft.avatar.photo ? '<button type="button" class="link av-rm">Remove photo</button>' : ''}`;
      box.querySelector('input[type=file]').addEventListener('change', async e => {
        const f = e.target.files[0];
        if (!f) return;
        try { draft.avatar.photo = await Profiles.photoFrom(f); paint(); onChange && onChange(); }
        catch (err) { App.notify('Couldn\'t use that photo'); }
      });
    }
    box.addEventListener('click', e => {
      const c = e.target.closest('[data-col]');
      const m = e.target.closest('[data-emo]');
      if (c) { draft.avatar.color = c.dataset.col; draft.avatar.photo = ''; }
      else if (m) { draft.avatar.emoji = m.dataset.emo; draft.avatar.photo = ''; }
      else if (e.target.closest('.av-rm')) draft.avatar.photo = '';
      else return;
      paint();
      onChange && onChange();
    });
    paint();
    return { refresh: paint };
  }

  // name + username fields, username max 15
  function nameFields(draft) {
    return `
      <label class="field"><span class="fl">Name</span><input name="pname" maxlength="24" placeholder="e.g. Alex" value="${esc(draft.name)}" autocomplete="off"></label>
      <label class="field"><span class="fl">Username <span class="u-count" id="uCount">${draft.username.length}/${Profiles.USER_MAX}</span></span>
        <div class="u-wrap"><span>@</span><input name="puser" maxlength="${Profiles.USER_MAX}" placeholder="alex" value="${esc(draft.username)}" autocomplete="off" autocapitalize="none" spellcheck="false"></div>
        <span class="u-hint">Letters, numbers, _ and . only. Shows on request links.</span></label>
      <p class="name-taken" id="nTaken" hidden></p>`;
  }

  function wireNameFields(root, draft, onChange) {
    const n = root.querySelector('input[name=pname]');
    const u = root.querySelector('input[name=puser]');
    const count = root.querySelector('#uCount');
    const taken = root.querySelector('#nTaken');
    let touched = !!draft.username;
    // say right away if the name or username isnt allowed
    const live = () => {
      const bad = Profiles.reserved(draft.name, 'name') || Profiles.reserved(draft.username, 'user');
      taken.textContent = bad;
      taken.hidden = !bad;
      n.classList.toggle('bad', !!Profiles.reserved(draft.name, 'name'));
      u.closest('.u-wrap').classList.toggle('bad', !!Profiles.reserved(draft.username, 'user'));
      const e = root.querySelector('.err'); if (e && !bad) e.hidden = true;
    };
    n.addEventListener('input', () => {
      draft.name = n.value;
      if (!touched) { draft.username = Profiles.cleanUser(n.value); u.value = draft.username; count.textContent = draft.username.length + '/' + Profiles.USER_MAX; }
      live();
      onChange && onChange();
    });
    u.addEventListener('input', () => {
      touched = true;
      const c = Profiles.cleanUser(u.value);
      if (c !== u.value) u.value = c;
      draft.username = c;
      count.textContent = c.length + '/' + Profiles.USER_MAX;
      live();
    });
    live();
  }

  function checkNames(draft) {
    if (!draft.name.trim()) return 'Add your name';
    if (draft.username.length < 3) return 'Username needs at least 3 characters';
    return Profiles.reserved(draft.name, 'name') || Profiles.reserved(draft.username, 'user');
  }

  // ---------- edit profile (in More) ----------
  function editProfile() {
    const me = Profiles.current();
    const draft = { name: me.name, username: me.username, avatar: { ...me.avatar } };
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Edit profile</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div id="avEd"></div>
      <form id="pf" novalidate>
        ${nameFields(draft)}
        <p class="err" hidden></p>
        <button class="btn btn-p btn-w" type="submit">Save</button>
      </form>`, root => {
      const ed = avatarEditor(root.querySelector('#avEd'), draft);
      wireNameFields(root, draft, () => ed.refresh());
      root.querySelector('#pf').addEventListener('submit', e => {
        e.preventDefault();
        const bad = checkNames(draft);
        if (bad) { const p = root.querySelector('.err'); p.textContent = bad; p.hidden = false; return; }
        Profiles.update({ name: draft.name, username: draft.username, avatar: draft.avatar });
        Store.set('name', draft.name.trim().slice(0, 24));
        App.closeSheet();
        App.notify('Profile saved');
      });
    });
  }

  // ---------- profiles list (in More) ----------
  function manageProfiles() {
    const me = Profiles.current();
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Profiles</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <p class="hint" style="margin:0 0 14px;text-align:left">Everyone sharing this device can have their own Buckly with their own money and PIN.</p>
      <div class="list sheet-list">
        ${Profiles.all().map(p => `
          <div class="prof-row">
            ${Profiles.avatarHTML(p, 'sm')}
            <div class="rt"><div class="t1">${esc(p.name || 'New profile')}${p.id === me.id ? ' <span class="tag">You</span>' : ''}</div><div class="t2">${p.username ? '@' + esc(p.username) : 'Not set up yet'}</div></div>
            ${p.id === me.id ? '' : `<button class="btn btn-g mini" data-pswitch="${esc(p.id)}">Switch</button><button class="btn btn-d mini" data-pdel="${esc(p.id)}">Delete</button>`}
          </div>`).join('')}
      </div>
      <div style="height:12px"></div>
      <button class="btn btn-p btn-w" id="addP">Add a profile</button>`, root => {
      root.querySelector('#addP').addEventListener('click', () => { const p = Profiles.add(); Profiles.switchTo(p.id); });
      root.addEventListener('click', e => {
        const s = e.target.closest('[data-pswitch]');
        const d = e.target.closest('[data-pdel]');
        if (s) Profiles.switchTo(s.dataset.pswitch);
        if (d) {
          if (!d.dataset.armed) {
            d.dataset.armed = '1';
            d.textContent = 'Tap again';
            d.classList.add('armed');
            setTimeout(() => { if (document.contains(d)) { delete d.dataset.armed; d.textContent = 'Delete'; d.classList.remove('armed'); } }, 3000);
            return;
          }
          Profiles.remove(d.dataset.pdel);
          App.notify('Profile deleted');
          manageProfiles();
        }
      });
    });
  }

  return { begin, enterApp, picker, logout, deleteAccount, welcome, editProfile, manageProfiles, avatarEditor, nameFields, wireNameFields, checkNames, done,
    isMobile, isIOS, isAndroid, isInstalled, inAppBrowser, ss };
})();


// ---------- first time setup ----------
const Setup = (() => {
  let el = null;
  let step = 0;
  let draft = null;
  let applied = false;
  // adults: money step. kids: parent step instead
  const order = () => ['welcome', 'who', 'profile', 'look', draft.kind === 'kid' ? 'parent' : 'money', 'lock', 'done'];
  const STEPS = 7;
  const at = () => order()[step];

  function show() {
    const me = Profiles.current();
    const s = Store.state;
    draft = {
      kind: me.kind || (s.kid ? 'kid' : 'adult'),
      name: me.name || s.name || '', username: me.username || '', avatar: { ...(me.avatar || {}) },
      start: '', payAmt: '', payEvery: 'month', payNext: '', goal: '', budget: '',
      kidMode: 'device', ppin: '', pair: null, kidStart: ''
    };
    step = 0;
    applied = false;
    el = document.createElement('div');
    el.className = 'ob';
    document.body.appendChild(el);
    paint();
  }

  function head(title, sub) {
    return `<div class="ob-head">
      ${step > 0 && at() !== 'done' ? '<button class="ob-back" data-ob="back" aria-label="Back">‹</button>' : '<span></span>'}
      <div class="ob-dots">${Array.from({ length: STEPS }, (_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>
      <span></span>
    </div>
    <div class="ob-title">${title}</div>${sub ? `<div class="ob-sub">${sub}</div>` : ''}`;
  }

  function paint() {
    let html = '';
    const kid = draft.kind === 'kid';
    const cur = esc(Store.state.currency);
    switch (at()) {
      case 'welcome':
        html = `<div class="ob-hero">
          <span class="b-logo huge" aria-hidden="true">b</span>
          <div class="ob-title">Welcome to Buckly</div>
          <div class="ob-sub">Let's set up your account. It takes a minute, and everything stays on this ${Flow.isMobile ? 'phone' : 'device'}. No email, no sign up.</div>
          ${Legal.checkboxHTML()}
          <button class="btn btn-p btn-w ob-next" data-ob="next" id="obStart" ${draft.agree ? '' : 'disabled'}>Get started</button>
          <button class="pin-forgot ob-move" data-ob="restore">Moving from another device? <b>Restore your Buckly</b></button>
          <button class="pin-forgot ob-lang" data-setlang="${I18N.lang() === 'fr' ? 'en' : 'fr'}" lang="${I18N.lang() === 'fr' ? 'en' : 'fr'}">${I18N.lang() === 'fr' ? 'Switch to English' : 'Passer au français'}</button>
          ${Profiles.all().length > 1 ? '<button class="pin-forgot" data-ob="profiles">Switch profile</button>' : ''}
        </div>`;
        break;
      case 'who':
        html = `${head('Who\'s this Buckly for?')}
          <button class="who ${!kid ? 'on' : ''}" data-who="adult"><span class="who-i">🧑</span><div><div class="t1">Me</div><div class="t2">Track my own money</div></div></button>
          <button class="who ${kid ? 'on' : ''}" data-who="kid"><span class="who-i">🧒</span><div><div class="t1">A kid</div><div class="t2">Kid mode: learn to earn and save. Only a parent can add money.</div></div></button>
          <button class="btn btn-p btn-w ob-next" data-ob="next">Continue</button>`;
        break;
      case 'profile':
        html = `${head(kid ? 'Kid\'s profile' : 'Your profile', 'This is how you show up on your card and on request links.')}
          <div id="avEd"></div>
          <form id="obF" novalidate>${Flow.nameFields(draft)}<p class="err" hidden></p>
            <button class="btn btn-p btn-w ob-next" type="submit">Continue</button></form>`;
        break;
      case 'look': {
        const s = Store.state;
        const curs = ['$', '€', '£', '¥', '₹', '₦', 'R$', '₩'];
        html = `${head('Make it yours', 'You can change these any time in More.')}
          <span class="fl">App colour</span>
          <div class="ob-acc">${Object.keys(ACCENTS).map(k => `<button type="button" class="av-col ${s.accent === k ? 'on' : ''}" data-acc="${k}" style="background:${ACCENTS[k][0]}" aria-label="${k}"></button>`).join('')}</div>
          <span class="fl">Theme</span>
          <div class="seg seg3" id="obTheme">${[['dark', 'Dark'], ['light', 'Light'], ['auto', 'Match device']].map(([k, l]) => `<button type="button" class="${s.theme === k ? 'on' : ''}" data-th="${k}">${l}</button>`).join('')}</div>
          <span class="fl" style="margin-top:16px;display:block">Currency</span>
          <div class="curs">${curs.map(c => `<button type="button" class="${s.currency === c ? 'on' : ''}" data-cur="${esc(c)}">${esc(c)}</button>`).join('')}</div>
          <button class="btn btn-p btn-w ob-next" data-ob="next">Continue</button>`;
        break;
      }
      case 'money':
        html = `${head('Your money', 'All optional. Skip anything you want.')}
          <form id="obF" novalidate>
            <label class="field"><span class="fl">How much do you have right now?</span><div class="u-wrap"><span>${cur}</span><input name="start" inputmode="decimal" placeholder="0.00" value="${esc(draft.start)}"></div></label>
            <label class="field"><span class="fl">How much do you get paid?</span><div class="u-wrap"><span>${cur}</span><input name="payAmt" inputmode="decimal" placeholder="0.00" value="${esc(draft.payAmt)}"></div></label>
            <div class="seg seg3" id="obEvery">${[['week', 'Weekly'], ['2week', 'Every 2 weeks'], ['month', 'Monthly']].map(([k, l]) => `<button type="button" class="${draft.payEvery === k ? 'on' : ''}" data-ev="${k}">${l}</button>`).join('')}</div>
            <label class="field" style="margin-top:12px"><span class="fl">Next payday</span><input type="date" name="payNext" value="${esc(draft.payNext)}"></label>
            <label class="field"><span class="fl">Savings goal (Family Savings)</span><div class="u-wrap"><span>${cur}</span><input name="goal" inputmode="decimal" placeholder="0.00" value="${esc(draft.goal)}"></div></label>
            <label class="field"><span class="fl">Monthly spending budget</span><div class="u-wrap"><span>${cur}</span><input name="budget" inputmode="decimal" placeholder="0.00" value="${esc(draft.budget)}"></div></label>
            <p class="err" hidden></p>
            <button class="btn btn-p btn-w ob-next" type="submit">Continue</button>
            <button class="btn btn-g btn-w" type="button" data-ob="skip">Skip</button>
          </form>`;
        break;
      case 'parent':
        html = `${head('Parent setup', 'A parent controls the money in Kid mode. Kids can\'t add money themselves.')}
          <div class="seg" id="kmode"><button type="button" class="${draft.kidMode === 'device' ? 'on' : ''}" data-km="device">Parent uses this ${Flow.isMobile ? 'phone' : 'device'}</button><button type="button" class="${draft.kidMode === 'paired' ? 'on' : ''}" data-km="paired">Kid has own phone</button></div>
          <div style="height:14px"></div>
          ${draft.kidMode === 'device' ? (draft.ppin ? `
            <div class="ob-ok">✓ Parent PIN set</div>
            <label class="field"><span class="fl">Starting money (optional)</span><div class="u-wrap"><span>${cur}</span><input name="kidStart" inputmode="decimal" placeholder="0.00" value="${esc(draft.kidStart)}"></div></label>
            <p class="hint" style="text-align:left;margin:0 0 14px">Chores, allowance and parent match are in <b>Parent controls</b> once you're in.</p>
            <button class="btn btn-p btn-w ob-next" data-ob="next">Continue</button>
            <button class="btn btn-g btn-w" data-ob="reppin">Change Parent PIN</button>`
          : `<p class="hint" style="text-align:left;margin:0 0 6px"><b>Parent:</b> pick a Parent PIN. Your kid shouldn't know it. It's needed to give money or change settings.</p>
            <div class="sheet-pad" id="ppPad"></div>`)
          : (draft.pair ? `
            <div class="ob-ok">✓ Paired with ${esc(draft.pair.pn || 'parent')}</div>
            <button class="btn btn-p btn-w ob-next" data-ob="next">Continue</button>`
          : `<ol class="get-steps small" style="margin:0 0 16px">
              <li><span class="gs-n">1</span><div><b>Parent:</b> in your Buckly go to More, then <b>Your kids</b>, then <b>Add a kid</b></div></li>
              <li><span class="gs-n">2</span><div>Send the pairing link to this phone</div></li>
              <li><span class="gs-n">3</span><div>Copy it and paste it here</div></li>
            </ol>
            <label class="field"><span class="fl">Pairing link</span><input name="pairLink" autocomplete="off" placeholder="https://..."></label>
            <p class="err" hidden></p>
            <button class="btn btn-p btn-w" data-ob="pair">Pair</button>
            <button class="btn btn-g btn-w" data-ob="pastepair">Paste from clipboard</button>
            <button class="land-skip" data-ob="next">Pair later</button>`)}`;
        break;
      case 'lock':
        html = `${head(kid ? 'Lock it?' : 'Lock it?', kid ? 'Your own PIN to open Buckly (different from the Parent PIN). Optional.' : 'Set a PIN so nobody else can open your Buckly. Optional.')}
          ${Lock.isOn() ? `<div class="ob-ok">✓ PIN set</div><div id="obBio"></div>
            <button class="btn btn-p btn-w ob-next" data-ob="next">Continue</button>
            <button class="btn btn-g btn-w" data-ob="nopin">Remove PIN</button>`
          : `<div class="sheet-pad" id="obPad"></div><button class="btn btn-g btn-w" data-ob="next">Skip for now</button>`}`;
        break;
      default:
        html = `<div class="ob-hero">
          <div class="confetti">${Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.12}s;background:${['#8b3dff', '#ff3d8b', '#ffc23d', '#12c2ad', '#3d7bff'][i % 5]}"></i>`).join('')}</div>
          <div class="ob-title">You're all set${draft.name ? ', ' + esc(draft.name.trim()) : ''}! 🎉</div>
          <div class="ob-sub">${kid ? 'Here\'s your Buckly Junior card. Do chores, save up and unlock new cards!' : 'Here\'s your card.'}</div>
          <div class="ob-card">${cardHTML(Store.state.card)}</div>
          <button class="btn btn-p btn-w ob-next" data-ob="finish">Open Buckly</button>
        </div>`;
    }
    el.innerHTML = `<div class="ob-in">${html}</div>`;
    el.scrollTop = 0;
    wire();
  }

  function err(msg) { const p = el.querySelector('.err'); if (p) { p.textContent = msg; p.hidden = false; } }

  function readMoney(form) {
    for (const k of ['start', 'payAmt', 'goal', 'budget']) draft[k] = form[k].value.trim();
    draft.payNext = form.payNext.value;
    for (const k of ['start', 'payAmt', 'goal', 'budget']) {
      if (draft[k] && !(toCents(draft[k]) >= 0)) return 'Check the amounts, something doesn\'t look right';
    }
    if (draft.payAmt && toCents(draft.payAmt) > 0 && !draft.payNext) return 'When\'s your next payday?';
    return '';
  }

  function tryPair(text) {
    const code = Family.extract(text);
    const p = code && Family.parse(code);
    if (!p || p.inner.t !== 'pair' || !p.inner.pk) { err('That doesn\'t look like a pairing link. Ask your parent to send it again.'); return; }
    draft.pair = p.inner;
    paint();
  }

  function go(n) {
    // leaving the last step before "done" saves everything
    if (at() === 'lock' && n > 0) apply();
    step += n;
    paint();
  }

  function wire() {
    el.onclick = async e => {
      const b = e.target.closest('[data-ob]');
      if (b) {
        const a = b.dataset.ob;
        if (a === 'next') go(1);
        else if (a === 'back') go(-1);
        else if (a === 'skip') { draft.start = draft.payAmt = draft.goal = draft.budget = ''; go(1); }
        else if (a === 'finish') finish();
        else if (a === 'profiles') { el.remove(); el = null; Flow.picker(); }
        else if (a === 'restore') Move.restoreMenu();
        else if (a === 'nopin') { Lock.off(); paint(); }
        else if (a === 'reppin') { draft.ppin = ''; paint(); }
        else if (a === 'pair') tryPair(el.querySelector('input[name=pairLink]').value);
        else if (a === 'pastepair') {
          try { tryPair(await navigator.clipboard.readText()); } catch (er) { err('Couldn\'t read the clipboard. Paste it in the box instead.'); }
        }
        return;
      }
      const w = e.target.closest('[data-who]');
      if (w) { draft.kind = w.dataset.who; paint(); return; }
      const km = e.target.closest('[data-km]');
      if (km) { const ks = el.querySelector('input[name=kidStart]'); if (ks) draft.kidStart = ks.value; draft.kidMode = km.dataset.km; paint(); return; }
      const acc = e.target.closest('[data-acc]');
      if (acc) { Store.state.accent = acc.dataset.acc; applyTheme(); paint(); return; }
      const th = e.target.closest('[data-th]');
      if (th) { Store.state.theme = th.dataset.th; applyTheme(); paint(); return; }
      const cu = e.target.closest('[data-cur]');
      if (cu) { Store.state.currency = cu.dataset.cur; paint(); return; }
      const ev = e.target.closest('[data-ev]');
      if (ev) {
        const f = el.querySelector('#obF');
        if (f) readMoney(f);
        draft.payEvery = ev.dataset.ev;
        paint();
      }
    };
    el.oninput = e => { if (e.target.name === 'kidStart') draft.kidStart = e.target.value; };
    if (at() === 'welcome') setTimeout(() => Move.checkPending(), 300);
    const box = el.querySelector('#agreeBox');
    if (box) {
      box.checked = !!draft.agree;
      box.addEventListener('change', () => { draft.agree = box.checked; el.querySelector('#obStart').disabled = !box.checked; });
    }

    const st = at();
    if (st === 'profile') {
      const ed = Flow.avatarEditor(el.querySelector('#avEd'), draft);
      Flow.wireNameFields(el, draft, () => ed.refresh());
      el.querySelector('#obF').addEventListener('submit', e => {
        e.preventDefault();
        const bad = Flow.checkNames(draft);
        if (bad) return err(bad);
        go(1);
      });
      if (!Flow.isMobile) setTimeout(() => { const i = el && el.querySelector('input[name=pname]'); if (i) i.focus(); }, 60);
    }
    if (st === 'money') {
      el.querySelector('#obF').addEventListener('submit', e => {
        e.preventDefault();
        const bad = readMoney(e.target);
        if (bad) return err(bad);
        go(1);
      });
    }
    if (st === 'parent' && draft.kidMode === 'device' && !draft.ppin) {
      let first = null;
      const p = Lock.pad(el.querySelector('#ppPad'), {
        title: 'Parent PIN',
        sub: 'Pick 4 digits',
        done: async v => {
          if (!first) { first = v; p.setSub('One more time'); return true; }
          if (v !== first) { first = null; p.setSub('Didn\'t match, try again'); return false; }
          p.stop();
          draft.ppin = v;
          paint();
          return true;
        }
      });
    }
    if (st === 'lock') {
      const padBox = el.querySelector('#obPad');
      if (padBox) {
        let first = null;
        const p = Lock.pad(padBox, {
          title: 'Pick a 4 digit PIN',
          sub: draft.kind === 'kid' ? 'Not the same as the Parent PIN' : 'Don\'t use your bank card PIN',
          done: async v => {
            if (!first) { first = v; p.setSub('Type it one more time'); return true; }
            if (v !== first) { first = null; p.setSub('Didn\'t match. Pick a PIN again'); return false; }
            p.stop();
            await Lock.setPin(v);
            paint();
            return true;
          }
        });
      } else {
        Lock.bioAvailable().then(ok => {
          const box = el && el.querySelector('#obBio');
          if (!ok || !box) return;
          box.innerHTML = Lock.hasBio() ? '<div class="ob-ok">✓ Face ID / fingerprint on</div>'
            : '<button class="btn btn-g btn-w" id="obBioB" style="margin-bottom:10px">Turn on Face ID / fingerprint</button>';
          const bb = box.querySelector('#obBioB');
          if (bb) bb.addEventListener('click', async () => {
            try { await Lock.enableBio(); paint(); } catch (e) { App.notify('Couldn\'t set up Face ID / fingerprint'); }
          });
        });
      }
    }
  }

  // save everything (runs right before the "all set" card so it shows ur real name + balance)
  function apply() {
    if (applied) return;
    applied = true;
    const name = draft.name.trim().slice(0, 24);
    const kid = draft.kind === 'kid';
    Profiles.update({ name, username: draft.username, avatar: draft.avatar, setup: true, kind: kid ? 'kid' : 'adult' });
    Legal.markAgreed();
    const s = Store.state;
    s.name = name;
    const mk = (type, cat, amount, note) => s.tx.push({ id: uid(), created: Date.now(), type, cat, amount, note, to: '', date: todayISO(), owed: false, repaid: false, rep: '', of: '', pot: '', receipt: false });
    if (kid) {
      s.kid = Family.newKidState();
      s.kid.mode = draft.kidMode;
      const ks = toCents(draft.kidStart);
      if (draft.kidMode === 'device' && ks > 0) mk('in', 'gift', ks, 'Starting money');
    } else {
      const start = toCents(draft.start);
      if (start > 0) mk('in', 'deposit', start, 'Starting balance');
      const pay = toCents(draft.payAmt);
      if (pay > 0 && draft.payNext) s.repeats.push({ id: uid(), kind: 'in', amount: pay, cat: 'paycheck', note: 'Paycheck', to: '', every: draft.payEvery, next: draft.payNext, day: Number(draft.payNext.slice(8)) });
      const goal = toCents(draft.goal);
      if (goal > 0) s.target = goal;
      const budget = toCents(draft.budget);
      if (budget > 0) s.budget = budget;
    }
    s.seen = 99;
    Store.set('name', name);
    if (kid && draft.kidMode === 'device' && draft.ppin) Family.setParentPin(draft.ppin);
    if (kid && draft.kidMode === 'paired' && draft.pair) Family.pairWith(draft.pair);
    Store.runRepeats();
  }

  function finish() {
    apply();
    const name = Profiles.current().name;
    el.remove();
    el = null;
    Flow.done();
    App.notify('Welcome to Buckly, ' + name + ' 💜');
  }

  return { show };
})();


// ---------- landing page ----------
const Landing = (() => {
  const C = cls => `<div class="card ${cls}"><div class="card-top"><span class="b-logo" aria-hidden="true">b</span><span class="card-tier">${CARDS[cls === 'standard' ? 'standard' : cls].tier}</span></div><div class="card-bot"><span></span><span>•••• 4471</span></div></div>`;

  function phoneMock() {
    return `<div class="mock">
      <div class="mock-in">
        <div class="mock-top"><span class="b-logo" aria-hidden="true">b</span><b>Buckly</b></div>
        <div class="card"><div class="card-top"><span class="b-logo" aria-hidden="true">b</span><span class="card-tier">Standard Checking</span></div>
          <div class="card-bal"><div class="label">Checking Account</div><div class="num">$2,450.00</div></div>
          <div class="card-bot"><span>ALEX</span><span>•••• 4471</span></div></div>
        <div class="mock-acts"><i>Add Cash</i><i>Spend</i><i>Pay</i><i class="on">Buck Yourself</i></div>
        <div class="mock-row"><span>Family Savings</span><b>$1,200</b></div>
        <div class="mock-bar"><i></i></div>
        <div class="mock-row"><span>Next 7 days</span><b class="pos">+$1,500</b></div>
        <div class="mock-chat"><span>will i be broke before payday</span><span class="bot">Nope, you're good 👍</span></div>
      </div>
    </div>`;
  }

  const GRID = [
    ['vault', 'Checking + Family Savings', 'See every buck in and out, and move money into savings with one tap.'],
    ['pots', 'Savings pots', 'Save for the car, the trip or the new phone, each with its own goal.'],
    ['repeat', 'Repeats', 'Bills, paychecks and subscriptions add themselves when they\'re due.'],
    ['cal', 'Next 7 days', 'See what\'s coming and what you\'ll have left before payday.'],
    ['chart', 'Budget alerts', 'A heads up at 80% of your budget, and another if you go over.'],
    ['cam', 'Receipt photos', 'Snap a receipt and keep it with the purchase.'],
    ['share', 'Request money', 'Send a link. It lands in their Buckly. They tap I paid, you\'re notified.'],
    ['owe', 'Who owes who', 'Track what friends owe you and what you owe them.'],
    ['gift', 'Buckly Wrapped', 'Your month or year in money, as swipeable cards.'],
    ['chat', 'Ask Buckly', 'Ask anything about your money in plain words.'],
    ['sheet', 'Export anytime', 'Download everything as a spreadsheet for Excel or Google Sheets.'],
    ['palette', 'Make it yours', 'Dark or light mode, six app colours and unlockable card designs.']
  ];

  const FAQ = [
    ['Is Buckly a bank?', 'No. Buckly is a money tracking app. It doesn\'t hold, move or store real money. You add what comes in and goes out, and Buckly keeps score, plans ahead and helps you save.'],
    ['Is it really free?', 'Yes. No subscriptions, no ads and nothing to unlock with a credit card.'],
    ['Where is my data stored?', 'Only on your device. There\'s no account server, so nothing you enter is uploaded, shared or sold. You can download a backup any time.'],
    ['Does it work on iPhone, Android and PC?', 'Yes. Install it to your home screen on iPhone or Android, or use it on any computer. It works offline once installed.'],
    ['Can my kids use it?', 'Yes. Kid mode lets kids track chores, allowance and savings, while only a parent can add money, either on the same device with a Parent PIN or from the parent\'s own phone.'],
    ['What happens if I get a new phone?', 'Use Back Up in Buckly to download a backup file, then Restore it on your new phone.']
  ];

  // phone browser = install first. pc or already installed = just make an account
  const needInstall = () => Flow.isMobile && !Flow.isInstalled() && Flow.ss.get('buckme:browser') !== '1';

  function getSection() {
    if (!needInstall()) {
      return `<div class="get-box">
        <div class="get-t">Create your account</div>
        <p>${Flow.isMobile ? 'Takes about a minute.' : 'Buckly works right here on your computer. Or open this page on your phone to install it there.'} No email needed.</p>
        <button class="btn btn-p btn-w" data-land="open">Create account</button>
      </div>`;
    }
    if (Flow.inAppBrowser) {
      return `<div class="get-box warn">
        <div class="get-t">Open this in ${Flow.isIOS ? 'Safari' : 'Chrome'} first</div>
        <p>You're in the ${Flow.inAppBrowser} browser, which can't install apps. Tap <b>•••</b> and choose <b>Open in ${Flow.isIOS ? 'Safari' : 'browser'}</b>, or copy the link and paste it there.</p>
        <button class="btn btn-p btn-w" data-land="copy">Copy link</button>
      </div>`;
    }
    if (Flow.isIOS) {
      return `<div class="get-box">
        <div class="get-t">Add Buckly to your Home Screen</div>
        <ol class="get-steps">
          <li><span class="gs-n">1</span><div>Tap the <b>Share</b> button <span class="ios-share">${ic('share')}</span> at the bottom of Safari</div></li>
          <li><span class="gs-n">2</span><div>Scroll down and tap <b>Add to Home Screen</b> <span class="ios-add">＋</span></div></li>
          <li><span class="gs-n">3</span><div>Tap <b>Add</b>, then open <b>Buckly</b> from your Home Screen</div></li>
        </ol>
      </div>`;
    }
    return `<div class="get-box">
      <div class="get-t">Install Buckly</div>
      <p>Installs like a normal app, no app store needed.</p>
      <button class="btn btn-p btn-w" data-land="install">Install Buckly</button>
      <ol class="get-steps small" id="manualSteps" hidden>
        <li><span class="gs-n">1</span><div>Tap the <b>⋮</b> menu in your browser</div></li>
        <li><span class="gs-n">2</span><div>Tap <b>Install app</b> or <b>Add to Home screen</b></div></li>
        <li><span class="gs-n">3</span><div>Open <b>Buckly</b> from your home screen</div></li>
      </ol>
    </div>`;
  }

  const check = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  const bullets = list => `<ul class="lp-list">${list.map(x => `<li>${check}<span>${x}</span></li>`).join('')}</ul>`;

  function show() {
    document.documentElement.classList.add('locked');
    const ctaAct = needInstall() ? 'get' : 'open';
    const ctaTxt = needInstall() ? 'Get Buckly' : 'Create account';
    const el = document.createElement('div');
    el.className = 'landing';
    el.innerHTML = `
      <header class="land-nav">
        <div class="brand"><span class="b-logo" aria-hidden="true">b</span><span class="brand-name">Buckly</span></div>
        <nav class="lp-links"><a data-go="features">Features</a><a data-go="families">Families</a><a data-go="privacy">Privacy</a><a data-go="faq">FAQ</a></nav>
        <button class="lang-sw" data-setlang="${I18N.lang() === 'fr' ? 'en' : 'fr'}" lang="${I18N.lang() === 'fr' ? 'en' : 'fr'}" aria-label="${I18N.lang() === 'fr' ? 'Switch to English' : 'Passer au français'}">${I18N.lang() === 'fr' ? 'EN' : 'FR'}</button>
        <button class="btn btn-p land-cta" data-land="${ctaAct}">${needInstall() ? 'Get the app' : 'Create account'}</button>
      </header>

      <main id="lpMain">
      <section class="land-hero">
        <div class="land-copy">
          ${Invite.inviter() ? `<div class="lp-pill lp-invite"><span>👋</span>${esc(Invite.inviter())} invited you to Buckly</div>` : '<div class="lp-pill"><span>New</span>Buckly Learn is here: free money lessons for everyone</div>'}
          <h1 class="land-h1">Spend smarter.<br><span>Save harder.</span></h1>
          <p class="land-p">Buckly is the free money app that makes saving feel like a game. Track every buck, grow your Family Savings, unlock new cards and teach your kids to save. No sign-up needed.</p>
          <div class="land-btns">
            <button class="btn btn-p" data-land="${ctaAct}">${ctaTxt}</button>
            <button class="btn btn-g" data-go="features">See features</button>
          </div>
          <div class="lp-trust">${['Free forever', 'No sign-up', 'No ads', 'Works offline'].map(x => `<span>${check}${x}</span>`).join('')}</div>
        </div>
        ${phoneMock()}
      </section>

      <section class="lp-band">
        <div><b>$0</b><span>Forever free</span></div>
        <div><b>0</b><span>Ads or trackers</span></div>
        <div><b>100%</b><span>On your device</span></div>
        <div><b>3</b><span>iPhone · Android · PC</span></div>
      </section>

      <section class="lp-sec lp-split" id="features">
        <div class="lp-copy">
          <div class="lp-kick">Family Savings</div>
          <h2>Save like it's a game.</h2>
          <p>Tap <b>Buck Yourself</b> to move money into Family Savings. Hit your goals to unlock Silver, Gold, Sunset and Premium cards, then show them off.</p>
          ${bullets(['Set one big savings goal', 'Unlock a new card every 25%', 'Separate pots for everything else'])}
        </div>
        <div class="lp-vis lp-cards">${C('gold')}${C('vice')}${C('black')}</div>
      </section>

      <section class="lp-sec lp-split rev">
        <div class="lp-copy">
          <div class="lp-kick">Ask Buckly</div>
          <h2>Just ask.</h2>
          <p>"How much did I spend on food?" "Who owes me?" "Will I be broke before payday?" Ask in your own words, typos and all, and get a straight answer.</p>
          ${bullets(['Spending by category, person or date', 'Bills and paydays coming up', 'Savings, budget and who owes who'])}
        </div>
        <div class="lp-vis"><div class="lp-chat">
          <div class="m me">how much i spend on food this month</div>
          <div class="m bot"><span class="b-logo" aria-hidden="true">b</span><p>You spent <b>$142.50</b> on Food this month, 31% of your spending.</p></div>
          <div class="m me">will i be broke before payday</div>
          <div class="m bot"><span class="b-logo" aria-hidden="true">b</span><p>Nope, you're good 👍 The lowest you'll get is <b>$320.52</b> on Friday.</p></div>
        </div></div>
      </section>

      <section class="lp-sec lp-split">
        <div class="lp-copy">
          <div class="lp-kick">Plan ahead</div>
          <h2>Know what's coming.</h2>
          <p>Add your bills and paycheck once. Buckly adds them when they're due, shows your next 7 days, and warns you before you go over budget.</p>
          ${bullets(['Weekly, every 2 weeks or monthly', 'Low balance warnings', 'Budget alerts at 80% and 100%'])}
        </div>
        <div class="lp-vis"><div class="lp-panel">
          <div class="lp-ph">Next 7 days</div>
          <div class="lp-r"><span>Thu</span><b>Rent</b><i class="neg">−$900.00</i></div>
          <div class="lp-r"><span>Fri</span><b>Phone bill</b><i class="neg">−$45.00</i></div>
          <div class="lp-r"><span>Sun</span><b>Paycheck</b><i class="pos">+$1,500.00</i></div>
          <div class="lp-end"><span>In a week you'll have</span><b>$1,820.52</b></div>
        </div></div>
      </section>

      <section class="lp-sec lp-split rev">
        <div class="lp-copy">
          <div class="lp-kick">Request money</div>
          <h2>Split it. Send a link.</h2>
          <p>Paid for pizza? Send a request link. It shows up in their Buckly, and when they pay you back they send one back. No awkward reminders.</p>
          ${bullets(['Works over text, DMs or anything', 'Tracks who owes you and who you owe', 'Nothing to sign up for'])}
        </div>
        <div class="lp-vis"><div class="lp-req">
          <span class="av" style="background:#ff3d8b">J</span>
          <div><div class="t2">Jordan · @jordan is requesting</div><div class="num">$25.00</div><div class="t2">Pizza</div></div>
          <div class="lp-req-btn">Add to You owe</div>
        </div></div>
      </section>

      <section class="lp-sec">
        <div class="lp-head"><div class="lp-kick">Everything you need</div><h2>Small app. Big features.</h2></div>
        <div class="land-feats">${GRID.map(([i, t, d]) => `<div class="feat"><span class="ri">${ic(i)}</span><div class="t1">${t}</div><div class="t2">${d}</div></div>`).join('')}</div>
      </section>

      <section class="lp-sec lp-split lp-fam" id="families">
        <div class="lp-copy">
          <div class="lp-kick">Buckly for families</div>
          <h2>Teach them to earn, save and spend smart.</h2>
          <p>Kid mode turns Buckly into a first money app. Parents stay in control of the money, kids learn by doing.</p>
          ${bullets(['Chores with prices, approved by you', 'Allowance on autopilot', 'Parent match to reward saving', 'Kids can\'t add money themselves', 'Money links from you can\'t be faked', 'Badges and bite-size money tips'])}
        </div>
        <div class="lp-vis"><div class="lp-panel">
          <div class="lp-ph">Chores</div>
          <div class="lp-r"><span>✅</span><b>Clean room</b><i>Paid</i></div>
          <div class="lp-r"><span>⏳</span><b>Take out trash</b><i>Waiting</i></div>
          <div class="lp-r"><span>⭐</span><b>Walk the dog</b><i class="pos">$4.00</i></div>
          <div class="lp-badges"><span>🐣</span><span>💵</span><span>🧹</span><span class="off">💰</span><span class="off">🎯</span></div>
        </div></div>
      </section>

      <section class="lp-sec lp-priv" id="privacy">
        <div class="lp-head"><div class="lp-kick">Privacy</div><h2>Your money is nobody else's business.</h2>
          <p>Buckly has no account server. What you enter stays on your device, full stop.</p></div>
        <div class="lp-priv-grid">
          ${[['shield', 'No account, no email', 'Make a profile in a minute. We never ask for your email or phone number.'],
             ['phone', 'Stays on your device', 'Nothing is uploaded, shared or sold. There\'s nothing to leak.'],
             ['lock', 'App lock', 'PIN, Face ID or fingerprint, and it locks again when you leave.'],
             ['owe', 'Profiles', 'Everyone sharing a device gets their own Buckly and PIN.'],
             ['save', 'Your backup, your call', 'Download a backup or a spreadsheet whenever you want.'],
             ['star', 'No ads, ever', 'No ad trackers, no selling your habits.']]
            .map(([i, t, d]) => `<div class="feat"><span class="ri">${ic(i)}</span><div class="t1">${t}</div><div class="t2">${d}</div></div>`).join('')}
        </div>
      </section>

      <section class="lp-sec">
        <div class="lp-head"><div class="lp-kick">Get started</div><h2>Up and running in a minute.</h2></div>
        <div class="lp-steps">
          <div><span class="gs-n">1</span><b>Get the app</b><p>Add Buckly to your home screen, or open it on your computer.</p></div>
          <div><span class="gs-n">2</span><b>Make your profile</b><p>Name, @username and a picture. No email, no password to forget.</p></div>
          <div><span class="gs-n">3</span><b>Start bucking</b><p>Add what you have, set a goal and Buck Yourself.</p></div>
        </div>
      </section>

      <section class="land-get" id="get">${getSection()}
        ${needInstall() ? '<button class="land-skip" data-land="browser">Can\'t install? Use it in the browser</button>' : ''}
      </section>

      <section class="lp-sec lp-faq" id="faq">
        <div class="lp-head"><div class="lp-kick">FAQ</div><h2>Questions? Answers.</h2></div>
        <div class="list faq">${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
      </section>

      <section class="lp-final">
        <h2>Ready to buck yourself?</h2>
        <p>Free, private and ready in a minute.</p>
        <button class="btn btn-p" data-land="${ctaAct}">${ctaTxt}</button>
      </section>

      </main>
      <footer class="lp-foot">
        <div class="lp-foot-top">
          <div><div class="brand"><span class="b-logo" aria-hidden="true">b</span><span class="brand-name">Buckly</span></div><p>Spend smarter. Save harder.</p></div>
          <div class="lp-foot-cols">
            <div><b>Product</b><a data-go="features">Features</a><a data-go="families">Families</a><a data-go="privacy">Privacy</a><a data-go="faq">FAQ</a></div>
            <div><b>Legal</b><a data-legal="terms">Terms of Use</a><a data-legal="privacy">Privacy Policy</a><a data-legal="licenses">Licenses</a></div>
            <div><b>Follow</b><a href="https://x.com/BucklyOfficial" target="_blank" rel="noopener">X · @BucklyOfficial</a><a href="https://www.tiktok.com/@bucklyapp" target="_blank" rel="noopener">TikTok · @bucklyapp</a></div>
            <div><b>Contact</b><a href="mailto:hellobuckly@gmail.com">hellobuckly@gmail.com</a></div>
          </div>
        </div>
        <div class="lp-foot-bot">
          <span>© 2026 Buckly. All rights reserved. · <a data-legal="terms">Terms</a> · <a data-legal="privacy">Privacy</a></span>
          <span>Buckly is a money tracking app, not a bank. It doesn't hold or move real money.</span>
        </div>
      </footer>`;
    document.body.appendChild(el);
    setTimeout(() => Move.checkPending(), 400);

    el.addEventListener('click', async e => {
      const g = e.target.closest('[data-go]');
      if (g) { const t = el.querySelector('#' + g.dataset.go); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const b = e.target.closest('[data-land]');
      if (!b) return;
      const a = b.dataset.land;
      if (a === 'get') el.querySelector('#get').scrollIntoView({ behavior: 'smooth', block: 'center' });
      else if (a === 'open') { Flow.ss.set('buckme:open', '1'); el.remove(); Flow.enterApp(); }
      else if (a === 'browser') { Flow.ss.set('buckme:browser', '1'); el.remove(); Flow.enterApp(); }
      else if (a === 'copy') {
        try { await navigator.clipboard.writeText(location.origin + location.pathname); b.textContent = 'Copied! Paste it in ' + (Flow.isIOS ? 'Safari' : 'Chrome'); }
        catch (err) { b.textContent = location.host + location.pathname; }
      } else if (a === 'install') {
        const shown = await App.promptInstall();
        if (!shown) el.querySelector('#manualSteps').hidden = false;
      }
    });
  }

  return { show };
})();