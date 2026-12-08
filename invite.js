// Buckly - © 2026 Buckly. All rights reserved.
// share buckly with friends: a qr card (like instagram's share profile), quick share buttons and a story image

const Invite = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  // card colours. tap the card to change it
  const LOOKS = [
    { id: 'purple', g: ['#a66bff', '#6a22e0'], ink: '#6a22e0' },
    { id: 'sunset', g: ['#ff4f9a', '#ff8c42'], ink: '#e8357f' },
    { id: 'gold', g: ['#f7dc8c', '#c39030'], ink: '#8a5f12', dark: true },
    { id: 'teal', g: ['#45dcc9', '#0a8f80'], ink: '#0a8f80' },
    { id: 'blue', g: ['#71a0ff', '#1f55d6'], ink: '#1f55d6' },
    { id: 'night', g: ['#3a3446', '#0b0812'], ink: '#17131f' }
  ];
  let look = 0, showName = true;

  const me = () => Profiles.current();
  const first = () => String(me().name || Store.state.name || '').trim().split(' ')[0].slice(0, 24);
  const base = () => location.origin + location.pathname;
  function link() {
    const n = first();
    return base() + (showName && n ? '?from=' + encodeURIComponent(n) : '');
  }
  const pitch = () => 'I use Buckly to keep track of my money and save more. It\'s free, private and there\'s no sign up 💜';

  // qr as an svg, drawn in the card colour (rounded dots, like instagram)
  function qr(text, color) {
    try {
      const q = qrcode(0, 'M');
      q.addData(text);
      q.make();
      const n = q.getModuleCount();
      const eye = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
      let dots = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c) && !eye(r, c)) dots += `<rect x="${c + .08}" y="${r + .08}" width=".84" height=".84" rx=".38"/>`;
      const e = (x, y) => `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx=".7" fill="none" stroke="${color}" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".35"/>`;
      // corner squares only slightly rounded, so every phone camera can still find them
      return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" class="iv-qr" role="img" aria-label="QR code for Buckly"><g fill="${color}">${dots}${e(0, 0)}${e(n - 7, 0)}${e(0, n - 7)}</g></svg>`;
    } catch (e) { return ''; }
  }

  const I = {
    share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
    save: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    x: '<path d="M5 4.5h3.6l10.9 15H15.9zM19 4.5l-5.6 6.4M5 19.5l5.6-6.4"/>',
    wa: '<path d="M4.5 19.5l1.2-3.6A7.8 7.8 0 1 1 8.4 18.6z"/><path d="M9.3 8.6c.3 2.6 2.4 4.9 5.2 5.6l1-1.3-1.8-.9-.8.8c-1-.5-1.8-1.3-2.3-2.3l.8-.8-.9-1.8z"/>',
    sms: '<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.5 3.5v-3.5h0a2 2 0 0 1-2-2z"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/>'
  };
  const svg = n => `<svg viewBox="0 0 24 24">${I[n]}</svg>`;

  function cardHTML() {
    const L = LOOKS[look];
    const n = first(), u = me().username;
    return `
      <div class="iv-card ${L.dark ? 'dark-ink' : ''}" style="--g1:${L.g[0]};--g2:${L.g[1]}" data-iv="look" role="button" tabindex="0"><span class="sr-only">Change the card colour. </span>
        <div class="iv-top"><span class="iv-logo" style="color:${L.ink}">b</span><span>Buckly</span></div>
        <div class="iv-white">
          ${qr(link(), L.ink)}
          <div class="iv-who" style="color:${L.ink}">${showName && n ? esc(n) + ' invited you' : 'Get Buckly'}</div>
          <div class="iv-sub">${showName && u ? '@' + esc(u) + ' · ' : ''}Scan to get the app</div>
        </div>
        <div class="iv-tag">Spend smarter. Save harder.</div>
      </div>`;
  }

  function open() {
    showName = !Store.state.kid;
    App.openSheet(`
      <div class="grab"></div><div class="sh"><h2>Share Buckly</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div id="ivCard">${cardHTML()}</div>
      <p class="iv-hint">Tap the card to change its colour</p>
      ${first() ? `<label class="agree-check bk-toggle iv-toggle"><input type="checkbox" id="ivName" ${showName ? 'checked' : ''}><span class="ac-box"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></span><span>Show my name on the invite</span></label>` : ''}
      <div class="iv-acts">
        ${[['share', 'Share'], ['copy', 'Copy link'], ['save', 'Save image'], ['x', 'X'], ['wa', 'WhatsApp'], ['sms', 'Messages'], ['mail', 'Email']]
          .map(([k, t]) => `<button class="iv-act" data-iv="${k}"><span>${svg(k)}</span>${t}</button>`).join('')}
      </div>
      <p class="hint" style="margin:14px 0 0">Your invite link only holds your first name if you leave it on. Nothing else about you is shared.</p>`, root => {
      const paint = () => { $('#ivCard', root).innerHTML = cardHTML(); };
      const nb = $('#ivName', root);
      if (nb) nb.addEventListener('change', () => { showName = nb.checked; paint(); });
      root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-iv=look]')) { look = (look + 1) % LOOKS.length; paint(); } });
      root.addEventListener('click', async e => {
        const b = e.target.closest('[data-iv]');
        if (!b) return;
        const a = b.dataset.iv;
        const url = link();
        const text = pitch();
        if (a === 'look') { look = (look + 1) % LOOKS.length; paint(); return; }
        if (a === 'share') {
          if (navigator.share) { try { await navigator.share({ title: 'Buckly', text, url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
          copy(text + ' ' + url);
        }
        else if (a === 'copy') copy(url);
        else if (a === 'save') {
          b.disabled = true;
          try {
            const blob = await storyImage();
            const r = await Share.send(blob, 'Buckly invite.png', text + ' ' + url);
            if (r === 'saved') App.notify(Flow.isMobile ? 'Image saved. Post it to your story!' : 'Image downloaded');
          } finally { b.disabled = false; }
        }
        else if (a === 'x') window.open('https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url), '_blank', 'noopener');
        else if (a === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener');
        else if (a === 'sms') location.href = 'sms:' + (Flow.isIOS ? '&' : '?') + 'body=' + encodeURIComponent(text + ' ' + url);
        else if (a === 'mail') location.href = 'mailto:?subject=' + encodeURIComponent('Try Buckly') + '&body=' + encodeURIComponent(text + '\n\n' + url);
      });
    });
  }

  function copy(t) {
    App.copyText(t).then(() => App.notify('Link copied')).catch(() => App.notify('Couldn\'t copy the link'));
  }

  // ---------- story image (1080 x 1920, great for instagram, tiktok and snapchat stories) ----------
  async function storyImage() {
    try { await document.fonts.load('800 80px Inter'); await document.fonts.load('600 40px Inter'); } catch (e) {}
    const W = 1080, H = 1920;
    const L = LOOKS[look];
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const F = (w, px) => `${w} ${px}px Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
    const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    const fg = L.dark ? '#2a1d05' : '#ffffff';

    // background
    const bg = c.createLinearGradient(0, 0, W * .6, H);
    bg.addColorStop(0, L.g[0]); bg.addColorStop(1, L.g[1]);
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const glow = c.createRadialGradient(W * .85, H * .1, 0, W * .85, H * .1, 700);
    glow.addColorStop(0, 'rgba(255,255,255,.28)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = .07; c.strokeStyle = '#fff'; c.lineWidth = 3;
    for (let x = -H; x < W; x += 26) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + H * .5, 0); c.stroke(); }
    c.restore();

    // brand
    c.textAlign = 'center';
    rr(W / 2 - 160, 230, 92, 92, 26); c.fillStyle = '#fff'; c.fill();
    c.fillStyle = L.ink; c.font = F(900, 70); c.textBaseline = 'middle'; c.fillText('b', W / 2 - 114, 270);
    c.fillStyle = fg; c.font = F(800, 64); c.textAlign = 'left'; c.fillText('Buckly', W / 2 - 46, 278);
    c.textAlign = 'center';

    // white card with the qr
    const n = first();
    const cx = 150, cy = 440, cw = W - 300, ch = 980;
    c.save(); c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = 80; c.shadowOffsetY = 30;
    rr(cx, cy, cw, ch, 64); c.fillStyle = '#fff'; c.fill(); c.restore();
    const q = qrcode(0, 'M'); q.addData(link()); q.make();
    const m = q.getModuleCount(), size = 600, cell = size / m, qx = (W - size) / 2, qy = cy + 90;
    const eye = (r, k) => (r < 7 && k < 7) || (r < 7 && k >= m - 7) || (r >= m - 7 && k < 7);
    c.fillStyle = L.ink;
    for (let r = 0; r < m; r++) for (let k = 0; k < m; k++) if (q.isDark(r, k) && !eye(r, k)) { rr(qx + k * cell + cell * .08, qy + r * cell + cell * .08, cell * .84, cell * .84, cell * .38); c.fill(); }
    for (const [ex, ey] of [[0, 0], [m - 7, 0], [0, m - 7]]) {
      c.lineWidth = cell; c.strokeStyle = L.ink;
      rr(qx + (ex + .5) * cell, qy + (ey + .5) * cell, 6 * cell, 6 * cell, .7 * cell); c.stroke();
      rr(qx + (ex + 2) * cell, qy + (ey + 2) * cell, 3 * cell, 3 * cell, .35 * cell); c.fill();
    }
    c.fillStyle = L.ink; c.font = F(800, 62);
    c.fillText(showName && n ? n + ' invited you' : 'Get Buckly', W / 2, qy + size + 105);
    c.fillStyle = '#8e869e'; c.font = F(600, 36);
    c.fillText('Scan to get the app', W / 2, qy + size + 175);

    // tagline + perks
    c.fillStyle = fg; c.font = F(900, 86);
    c.fillText('Spend smarter.', W / 2, 1560);
    c.fillText('Save harder.', W / 2, 1660);
    c.font = F(700, 34); c.globalAlpha = .9;
    c.fillText('Free  ·  Private  ·  No sign up  ·  No ads', W / 2, 1760);
    c.globalAlpha = .7; c.font = F(600, 30);
    c.fillText(base().replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, 1830);
    c.globalAlpha = 1;
    return new Promise(res => cv.toBlob(res, 'image/png'));
  }

  // someone opened an invite link: "Sam invited you"
  function inviter() {
    const v = new URLSearchParams(location.search).get('from');
    if (!v) return '';
    const n = v.replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 24);
    return n && !Profiles.reserved(n, 'name') ? n : '';
  }

  return { open, storyImage, inviter };
})();