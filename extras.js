// Buckly - © 2026 Buckly. All rights reserved.
// receipts, share images, wrapped

// receipt photos live in the browsers database, not in backups (they'd make the file huge)
const Receipts = (() => {
  let dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise((res, rej) => {
        const r = indexedDB.open(Profiles.current().db, 1);
        r.onupgradeneeded = () => r.result.createObjectStore('r');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    }
    return dbp;
  }
  async function run(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction('r', mode);
      const req = fn(t.objectStore('r'));
      t.oncomplete = () => res(req ? req.result : undefined);
      t.onerror = () => rej(t.error);
    });
  }
  const put = (id, blob) => run('readwrite', s => s.put(blob, id));
  const get = id => run('readonly', s => s.get(id));
  const del = id => run('readwrite', s => s.delete(id));
  const keys = () => run('readonly', s => s.getAllKeys());
  const clear = () => run('readwrite', s => s.clear());

  // shrink photos so they dont eat the phone's storage
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return await new Promise(res => c.toBlob(res, 'image/jpeg', 0.75));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // delete photos whose transaction is gone
  async function cleanup() {
    try {
      const ids = new Set(Store.state.tx.filter(t => t.receipt).map(t => t.id));
      for (const k of await keys()) if (!ids.has(k)) await del(k);
    } catch (e) {}
  }

  return { put, get, del, clear, shrink, cleanup };
})();


// share images (card unlocks + wrapped)
const Share = (() => {
  const W = 1080, H = 1350;
  const CARD = {
    silver: ['#eef0f3', '#a9b0b9', '#1b1d22'],
    gold: ['#f7dc8c', '#c39030', '#2a1d05'],
    vice: ['#ff4f9a', '#ff8c42', '#ffffff'],
    black: ['#2a2a2e', '#050506', '#ffffff']
  };
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const font = (w, px) => `${w} ${px}px Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function wrap(c, text, x, y, maxW, lh) {
    text = I18N.t(text);
    const words = text.split(' ');
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (c.measureText(t).width > maxW && line) { c.fillText(line, x, y); y += lh; line = w; }
      else line = t;
    }
    c.fillText(line, x, y);
    return y + lh;
  }

  function logo(c, x, y, s, bg, fg) {
    c.fillStyle = bg;
    rr(c, x, y, s, s, s * 0.27);
    c.fill();
    c.fillStyle = fg;
    c.font = font(900, s * 0.72);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('b', x + s / 2, y + s / 2 - s * 0.04);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
  }

  function base() {
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const c = cv.getContext('2d');
    c.fillStyle = '#0e0b14';
    c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(W * 0.85, 0, 50, W * 0.85, 0, 900);
    g.addColorStop(0, css('--purple') + '66');
    g.addColorStop(1, 'transparent');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    logo(c, 90, 90, 84, css('--purple'), '#fff');
    c.fillStyle = '#fff';
    c.font = font(800, 54);
    c.fillText('Buckly', 196, 150);
    return { cv, c };
  }

  function footer(c) {
    c.fillStyle = '#8e869e';
    c.font = font(600, 32);
    const url = (location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, '');
    c.fillText(url || 'Buckly', 90, H - 90);
  }

  function drawCard(c, type, x, y, w) {
    const h = w / 1.62;
    const [a, b, ink] = CARD[type] || [css('--acc-hi'), css('--purple-2'), '#ffffff'];
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 60;
    c.shadowOffsetY = 24;
    const g = c.createLinearGradient(x, y, x + w * 0.6, y + h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    c.fillStyle = g;
    rr(c, x, y, w, h, 44);
    c.fill();
    c.restore();
    // stripes
    c.save();
    rr(c, x, y, w, h, 44);
    c.clip();
    c.strokeStyle = 'rgba(255,255,255,.05)';
    c.lineWidth = 3;
    for (let i = -h; i < w; i += 14) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + h * 0.47, y); c.stroke(); }
    c.restore();
    const light = type === 'silver' || type === 'gold';
    logo(c, x + 44, y + 40, 70, light ? ink : '#ffffff', light ? a : css('--purple-2'));
    c.fillStyle = ink;
    c.globalAlpha = 0.85;
    c.font = font(700, 26);
    c.textAlign = 'right';
    c.fillText(CARDS[type].tier.toUpperCase().split('').join(String.fromCharCode(8202)), x + w - 44, y + 84);
    c.fillText('•••• ' + Store.state.last4, x + w - 44, y + h - 44);
    c.textAlign = 'left';
    c.globalAlpha = 1;
  }

  async function cardImage(type, headline, sub) {
    try { await document.fonts.ready; } catch (e) {}
    const { cv, c } = base();
    c.fillStyle = '#fff';
    c.font = font(800, 76);
    let y = wrap(c, headline, 90, 330, W - 180, 88);
    if (sub) {
      c.fillStyle = '#b9b2c7';
      c.font = font(500, 38);
      wrap(c, sub, 90, y + 10, W - 180, 50);
    }
    drawCard(c, type, 140, 640, 800);
    footer(c);
    return new Promise(res => cv.toBlob(res, 'image/png'));
  }

  async function wrappedImage(st) {
    try { await document.fonts.ready; } catch (e) {}
    const { cv, c } = base();
    c.fillStyle = '#fff';
    c.font = font(800, 72);
    wrap(c, 'My ' + st.label + ' on Buckly', 90, 320, W - 180, 84);
    const rows = [
      ['Top category', st.top ? st.top.label : '—'],
      ['Transactions', String(st.count)],
      ['Saved', st.savedPct + '% of what came in'],
      ['Busiest day', st.busiest ? st.busiest.label : '—']
    ];
    let y = 520;
    for (const [k, v] of rows) {
      c.fillStyle = '#17131f';
      rr(c, 90, y, W - 180, 150, 32);
      c.fill();
      c.fillStyle = '#8e869e';
      c.font = font(600, 32);
      c.fillText(k, 140, y + 60);
      c.fillStyle = '#fff';
      c.font = font(800, 46);
      c.fillText(v, 140, y + 116);
      y += 172;
    }
    footer(c);
    return new Promise(res => cv.toBlob(res, 'image/png'));
  }

  // phone: share sheet, pc: download
  async function send(blob, name, text) {
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text }); return 'shared'; }
      catch (e) { if (e.name === 'AbortError') return 'cancel'; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    return 'saved';
  }

  return { cardImage, wrappedImage, send };
})();


// buckly wrapped
const Wrapped = (() => {
  let el = null;
  let idx = 0;
  let period = 'month';

  function range(p) {
    const now = new Date();
    let from, to, label;
    if (p === 'last') {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      from = todayISO(s);
      to = todayISO(new Date(now.getFullYear(), now.getMonth(), 0));
      label = s.toLocaleDateString(I18N.locale(), { month: 'long' });
    } else if (p === 'year') {
      from = now.getFullYear() + '-01-01';
      to = todayISO(now);
      label = String(now.getFullYear());
    } else {
      from = todayISO(new Date(now.getFullYear(), now.getMonth(), 1));
      to = todayISO(now);
      label = now.toLocaleDateString(I18N.locale(), { month: 'long' });
    }
    return { from, to, label };
  }

  function stats(p) {
    const { from, to, label } = range(p);
    const tx = Store.state.tx.filter(t => t.date >= from && t.date <= to);
    const real = tx.filter(t => !MOVES.includes(t.cat));
    let inn = 0, out = 0, saved = 0;
    const cats = {}, people = {}, days = {};
    let biggest = null;
    for (const t of tx) {
      if (t.cat === 'savings' || t.cat === 'pot') saved += t.amount;
      if (t.cat === 'from_savings' || t.cat === 'from_pot') saved -= t.amount;
    }
    for (const t of real) {
      days[t.date] = (days[t.date] || 0) + 1;
      if (t.type === 'in') { inn += t.amount; continue; }
      out += t.amount;
      cats[t.cat] = (cats[t.cat] || 0) + t.amount;
      if (!biggest || t.amount > biggest.amount) biggest = t;
      if (t.cat === 'pay' && t.to) {
        const k = t.to.trim().toLowerCase();
        people[k] = people[k] || { name: t.to.trim(), total: 0, n: 0 };
        people[k].total += t.amount;
        people[k].n++;
      }
    }
    const catList = Object.entries(cats).map(([id, total]) => ({ ...catInfo('out', id), total })).sort((a, b) => b.total - a.total);
    const person = Object.values(people).sort((a, b) => b.total - a.total)[0] || null;
    const busy = Object.entries(days).sort((a, b) => b[1] - a[1])[0];
    return {
      label, inn, out, saved, count: real.length,
      cats: catList, top: catList[0] || null, topPct: catList[0] ? Math.round(catList[0].total / out * 100) : 0,
      biggest, person,
      busiest: busy ? { label: dayLabel(busy[0]), n: busy[1] } : null,
      savedPct: inn ? Math.max(0, Math.round(saved / inn * 100)) : 0
    };
  }

  function slides(st) {
    const chips = [['month', 'This month'], ['last', 'Last month'], ['year', 'This year']]
      .map(([k, l]) => `<button class="w-chip ${k === period ? 'on' : ''}" data-w="period" data-p="${k}">${l}</button>`).join('');
    const out = [];
    out.push(['w-a', `<div class="w-kick">Buckly Wrapped</div><div class="w-big">Your ${esc(st.label)}</div><div class="w-sub">Let's see where the bucks went.</div><div class="w-chips">${chips}</div>`]);
    if (!st.count && !st.saved) {
      out.push(['w-c', `<div class="w-big">Nothing here yet</div><div class="w-sub">Add some transactions and come back.</div>`]);
      return out;
    }
    const net = st.inn - st.out;
    out.push(['w-b', `<div class="w-kick">You brought in</div><div class="w-num">${money(st.inn)}</div>
      <div class="w-kick" style="margin-top:28px">and spent</div><div class="w-num">${money(st.out)}</div>
      <div class="w-sub">${net >= 0 ? 'You came out ' + money(net) + ' ahead.' : 'You spent ' + money(-net) + ' more than came in.'}</div>`]);
    if (st.top) {
      const max = st.cats[0].total;
      out.push(['w-c', `<div class="w-kick">Your top category</div><div class="w-big">${st.top.label}</div>
        <div class="w-sub">${money(st.top.total)}. That's ${st.topPct}% of everything you spent.</div>
        <div class="w-bars">${st.cats.slice(0, 4).map(c => `<div><span>${c.label}</span><i style="width:${Math.max(6, c.total / max * 100)}%"></i><b>${money(c.total)}</b></div>`).join('')}</div>`]);
    }
    if (st.biggest) {
      const b = st.biggest;
      const what = b.cat === 'pay' ? 'Paid ' + b.to : (b.note || catInfo('out', b.cat).label);
      out.push(['w-d', `<div class="w-kick">Biggest spend</div><div class="w-num">${money(b.amount)}</div><div class="w-sub">${esc(what)} · ${dayLabel(b.date)}</div>`]);
    }
    if (st.person) {
      out.push(['w-e', `<div class="w-kick">You paid</div><div class="w-big">${esc(st.person.name)}</div><div class="w-sub">the most. ${money(st.person.total)} across ${st.person.n} ${st.person.n === 1 ? 'payment' : 'payments'}.</div>`]);
    }
    out.push(['w-a', st.saved > 0
      ? `<div class="w-kick">You bucked yourself</div><div class="w-num">${money(st.saved)}</div><div class="w-sub">${st.savedPct ? 'That\'s ' + st.savedPct + '% of what came in. ' : ''}Family Savings is proud of you.</div>`
      : `<div class="w-kick">Saved</div><div class="w-num">${money(0)}</div><div class="w-sub">No saving this time. Buck Yourself next ${period === 'year' ? 'year' : 'month'}?</div>`]);
    out.push(['w-b', `<div class="w-num">${st.count}</div><div class="w-kick">transactions</div>${st.busiest ? `<div class="w-sub">Busiest day: ${esc(st.busiest.label)} with ${st.busiest.n}.</div>` : ''}`]);
    out.push(['w-end', `<div class="w-kick">That was your</div><div class="w-big">${esc(st.label)}</div>
      <div class="w-sub">Share it without showing your exact money.</div>
      <div class="w-btns"><button class="btn btn-w w-share" data-w="share">Share</button><button class="btn btn-w w-done" data-w="close">Done</button></div>`]);
    return out;
  }

  function paint() {
    const st = stats(period);
    const s = slides(st);
    idx = Math.min(idx, s.length - 1);
    el.innerHTML = `
      <div class="w-top">
        <div class="w-prog">${s.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'on' : ''}"></i>`).join('')}</div>
        <button class="w-x" data-w="close" aria-label="Close">✕</button>
      </div>
      <div class="w-slide ${s[idx][0]}">${s[idx][1]}</div>
      <button class="w-prev" data-w="prev" aria-label="Back"></button>
      <button class="w-next" data-w="next" aria-label="Next"></button>`;
    el._st = st;
    el._n = s.length;
    el.className = 'wrapped ' + s[idx][0];
  }

  function go(d) {
    const n = idx + d;
    if (n < 0) return;
    if (n >= el._n) { close(); return; }
    idx = n;
    paint();
  }

  function close() {
    if (!el) return;
    document.removeEventListener('keydown', key);
    el.remove();
    el = null;
    document.body.style.overflow = '';
  }

  function key(e) {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') go(-1);
  }

  function open(p) {
    period = p || 'month';
    idx = 0;
    el = document.createElement('div');
    el.className = 'wrapped';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Buckly Wrapped');
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    paint();
    document.addEventListener('keydown', key);

    let sx = null;
    el.addEventListener('pointerdown', e => { sx = e.clientX; });
    el.addEventListener('pointerup', e => {
      if (sx == null) return;
      const dx = e.clientX - sx;
      sx = null;
      if (Math.abs(dx) > 50) { go(dx < 0 ? 1 : -1); el._swiped = true; setTimeout(() => { if (el) el._swiped = false; }, 50); }
    });
    el.addEventListener('click', async e => {
      if (el._swiped) return;
      const b = e.target.closest('[data-w]');
      if (!b) return;
      const a = b.dataset.w;
      if (a === 'close') close();
      else if (a === 'next') go(1);
      else if (a === 'prev') go(-1);
      else if (a === 'period') { period = b.dataset.p; paint(); }
      else if (a === 'share') {
        b.disabled = true;
        b.textContent = 'Making image...';
        const blob = await Share.wrappedImage(el._st);
        await Share.send(blob, 'buckly-wrapped.png', 'My ' + el._st.label + ' on Buckly');
        if (el) paint();
      }
    });
  }

  return { open, stats };
})();


// request links. the info rides inside the link so no server needed
// ?r=CODE  where CODE is the request (or the "i paid" reply) squashed into the url
const Requests = (() => {
  function encode(obj) {
    const json = JSON.stringify({ v: 1, ...obj });
    const b = btoa(unescape(encodeURIComponent(json)));
    return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decode(code) {
    try {
      let b = String(code).trim().replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      const o = JSON.parse(decodeURIComponent(escape(atob(b))));
      if (!o || o.v !== 1 || !['req', 'paid'].includes(o.t)) return null;
      const amount = Math.round(Number(o.a));
      if (!Number.isFinite(amount) || amount <= 0 || amount > Store.MAX) return null;
      return {
        t: o.t,
        id: String(o.id || '').slice(0, 40),
        from: String(o.f || '').trim().slice(0, 30) || 'Someone',
        amount,
        note: String(o.n || '').slice(0, 60),
        cur: String(o.c || '').slice(0, 4),
        user: Profiles.cleanUser(o.u || '')
      };
    } catch (e) { return null; }
  }

  function link(obj) {
    const base = location.origin + location.pathname.replace(/index\.html$/, '');
    return base + '?r=' + encode(obj) + '#home';
  }

  // pull a code out of anything pasted (full link or just the code)
  function extract(text) {
    const t = String(text || '').trim();
    const m = t.match(/[?&]r=([A-Za-z0-9_-]+)/);
    return decode(m ? m[1] : t);
  }

  return { link, decode, extract };
})();