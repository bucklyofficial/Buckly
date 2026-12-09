// Buckly - © 2026 Buckly. All rights reserved.
// all the screens

const ICON = {
  add: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  spend: '<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M3.5 10h17M7 14.5h3"/>',
  pay: '<path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 9-9"/>',
  buck: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  vault: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M12 9v-1"/>',
  star: '<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-3.5 4-5 7-5s6 1.5 7 5"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.2 0-2.1-.6-2.6-1.6M12 6.5V8M12 16v1.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
  save: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  open: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  repeat: '<path d="M17 3l3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1"/>',
  owe: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5M17 8h4M19 6v4"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  sheet: '<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M4 9h16M4 14.5h16M10 9v11.5"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.4M6.3 7.3C3.9 8.9 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.6 0 3-.4 4.2-1M9.9 10a2.8 2.8 0 0 0 4 4"/>',
  shield: '<path d="M12 3.5 5 6v5.5c0 4.2 2.9 7.7 7 9 4.1-1.3 7-4.8 7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1-.8-1.4-.8-2.4 0-1 .8-1.6 1.8-1.6H17a3.5 3.5 0 0 0 3.5-3.5c0-4.4-3.8-7.8-8.5-7.8z"/><circle cx="7.8" cy="11" r="1.1"/><circle cx="10.5" cy="7.5" r="1.1"/><circle cx="15" cy="7.8" r="1.1"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  pots: '<path d="M5 9h14l-1.2 10a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M8 9V7a4 4 0 0 1 8 0v2"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-1.5-3.5-5.5-4-5.5-1.5S10 9 12 9zM12 9c1.5-3.5 5.5-4 5.5-1.5S14 9 12 9z"/>',
  cam: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  clip: '<path d="m20 11.5-7.6 7.6a4.6 4.6 0 0 1-6.5-6.5l8-8a3 3 0 0 1 4.3 4.3l-8 8a1.5 1.5 0 0 1-2.2-2.2L15.4 7"/>',
  share: '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/>',
  update: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4.5h-4.5"/>',
  chat: '<path d="M4.5 5.5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-4.5 3.5v-3.5h-1a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
  book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15.5H5.5A1.5 1.5 0 0 0 4 21zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v15.5h5.5A1.5 1.5 0 0 1 20 21z"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[n]}</svg>`;
const CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 6 6 6-6 6"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// same as money() but for notifications (no html)
function moneyText(cents, sign) {
  const str = (Math.abs(cents) / 100).toLocaleString(I18N.locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pre = cents < 0 ? '-' : (sign && cents > 0 ? '+' : '');
  // french puts the money sign after: 1 234,56 $
  return I18N.lang() === 'fr' ? pre + str + '\u00a0' + Store.state.currency : pre + Store.state.currency + str;
}
const money = (c, sign) => esc(moneyText(c, sign));

function dayLabel(iso) {
  if (iso === todayISO()) return 'Today';
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (iso === todayISO(y)) return 'Yesterday';
  const tm = new Date(); tm.setDate(tm.getDate() + 1);
  if (iso === todayISO(tm)) return 'Tomorrow';
  const [yy, mm, dd] = iso.split('-').map(Number);
  const d = new Date(yy, mm - 1, dd);
  const o = { weekday: 'short', month: 'short', day: 'numeric' };
  if (yy !== new Date().getFullYear()) o.year = 'numeric';
  return d.toLocaleDateString(I18N.locale(), o);
}

const monthName = () => new Date().toLocaleDateString(I18N.locale(), { month: 'long' });

function cardHTML(type, opts = {}) {
  const s = Store.state;
  const c = CARDS[type] || CARDS.standard;
  return `
    <div class="card ${type}">
      <div class="card-top"><span class="b-logo" aria-hidden="true">b</span><span class="card-tier">${type === 'standard' && s.kid ? 'Buckly Junior' : c.tier}</span></div>
      ${opts.mini ? '' : `<div class="card-bal">
        <div class="label">Checking Account <button class="eye" data-action="toggle-bal" aria-label="${s.hideBal ? 'Show' : 'Hide'} balance">${ic(s.hideBal ? 'eyeoff' : 'eye')}</button></div>
        <div class="num">${s.hideBal ? '<span aria-label="Balance hidden">' + Store.state.currency + '••••</span>' : money(Store.checking())}</div></div>`}
      <div class="card-bot"><span>${opts.mini ? '' : esc(s.name ? s.name.toUpperCase() : 'BUCKLY MEMBER')}</span><span>•••• ${s.last4}</span></div>
    </div>`;
}

function avatar(t) {
  if (MOVES.includes(t.cat)) return '<span class="av bm">b</span>';
  const c = catInfo(t.type, t.cat);
  const letter = t.cat === 'pay' && t.to ? t.to.trim()[0] : (t.note.trim()[0] || c.label[0]);
  return `<span class="av" style="background:${c.color}">${esc(letter || '?')}</span>`;
}

function txRow(t) {
  const c = catInfo(t.type, t.cat);
  let title = t.note || c.label;
  if (t.cat === 'pay') title = t.to ? 'Paid ' + t.to : 'Payment';
  let sub = c.label + ' · ' + dayLabel(t.date);
  if (t.cat === 'pay' && t.note) sub = t.note + ' · ' + dayLabel(t.date);
  if (t.cat === 'savings' || t.cat === 'from_savings') sub = 'Family Savings · ' + dayLabel(t.date);
  if (t.cat === 'pot' || t.cat === 'from_pot') sub = 'Savings pot · ' + dayLabel(t.date);
  if (t.cat === 'payback') { title = (t.to || 'Someone') + ' paid you back'; sub = (t.note ? t.note + ' · ' : '') + dayLabel(t.date); }
  let tags = '';
  if (t.owed && !t.repaid) tags += '<span class="tag owe">Owes you</span>';
  if (t.owed && t.repaid) tags += '<span class="tag">Paid back</span>';
  if (t.rep) tags += `<span class="tag rep">${ic('repeat')}Repeat</span>`;
  if (t.receipt) tags += `<span class="tag rep">${ic('clip')}Receipt</span>`;
  return `
    <button class="tx" data-action="edit-tx" data-id="${esc(t.id)}">
      ${avatar(t)}
      <div class="rt"><div class="t1">${esc(title)}</div><div class="t2">${esc(sub)}${tags}</div></div>
      <span class="amt num ${t.type === 'in' ? 'pos' : ''}">${money(t.type === 'in' ? t.amount : -t.amount, true)}</span>
    </button>`;
}

function row(o) {
  const tag = o.href ? `a href="${o.href}"${o.external ? ' target="_blank" rel="noopener"' : ''}` : 'button';
  const end = o.href ? 'a' : 'button';
  return `<${tag} class="row ${o.cls || ''}" ${o.action ? `data-action="${o.action}"` : ''}>
    <span class="ri">${ic(o.icon)}</span>
    <div class="rt"><div class="t1">${o.t1}</div>${o.t2 ? `<div class="t2">${o.t2}</div>` : ''}${o.extra || ''}</div>
    ${o.rv ? `<span class="rv num">${o.rv}</span>` : ''}${o.noChev ? '' : CHEV}
  </${end}>`;
}

function atmLink() {
  const apple = /iphone|ipad|ipod|macintosh/i.test(navigator.userAgent);
  return apple ? 'https://maps.apple.com/?q=ATM' : 'https://www.google.com/maps/search/ATM+near+me/';
}

function repeatWhen(r) {
  const every = r.every === 'week' ? 'Every week' : r.every === '2week' ? 'Every 2 weeks' : 'Every month';
  return every + ' · next ' + dayLabel(r.next);
}

function repeatName(r) {
  if (r.kind === 'pay') return 'Pay ' + (r.to || 'someone');
  return r.note || catInfo(r.kind, r.cat).label;
}

const FAQS = [
  ['Is Buckly a real bank?', 'Nope. Buckly tracks your money, it doesn\'t hold it. Add what you get paid and what you spend and it keeps the score for you.'],
  ['What is Buck Yourself?', 'It moves money from your Checking Account into Family Savings. Hit your savings goals to unlock new cards in Perks.'],
  ['Where is my stuff saved?', 'Only on this device. Nothing gets uploaded. Use Back Up in More if you want to move it to another phone or PC.']
];

const Views = {
  home() {
    const s = Store.state;
    const mk = todayISO().slice(0, 7);
    const mt = Store.monthTotals(mk);
    const next = Store.nextMilestone();
    const recent = Store.sortedTx().slice(0, 6);
    const unlockedCount = s.unlocked.length;

    let saveSub;
    if (!s.target) saveSub = 'Set a savings goal';
    else if (next) saveSub = money(next.left) + ' to next goal';
    else saveSub = 'Every goal hit';
    const pct = s.target ? Math.min(100, s.savings / s.target * 100) : 0;

    let monthRow;
    if (s.budget) {
      const left = s.budget - mt.out;
      monthRow = row({
        icon: 'chart', action: 'set-budget', t1: monthName() + ' spending',
        t2: left >= 0 ? money(left) + ' left of ' + money(s.budget) : money(-left) + ' over budget',
        extra: `<div class="bar mini-bar ${left < 0 ? 'over' : ''}"><i style="width:${Math.min(100, mt.out / s.budget * 100)}%"></i></div>`,
        rv: money(mt.out)
      });
    } else {
      monthRow = row({ icon: 'chart', action: 'set-budget', t1: monthName() + ' spending', t2: 'Set a monthly budget', rv: money(mt.out) });
    }

    return `
      ${App.hasUpdate() ? `<button class="update-bar" data-action="apply-update">${ic('update')}<span><b>New Buckly update ready</b> Tap to update</span></button>` : ''}
      ${Views.allowanceDue()}
      ${Views.backupNag()}
      <div class="home-grid">
        <div>
          ${cardHTML(s.card)}
          <div class="actions">
            <button class="act" data-action="add-cash">${ic('add')}${s.kid ? 'Ask for money' : 'Add Cash'}</button>
            <button class="act" data-action="spend">${ic('spend')}Spend</button>
            <button class="act" data-action="pay">${ic('pay')}Pay Someone</button>
            <button class="act main-act" data-action="buck">${ic('buck')}Buck Yourself</button>
          </div>

          <button class="ask-bar" data-action="ask">${ic('chat')}<span>Ask Buckly anything...</span><b>Ask</b></button>
          ${Views.kidChores()}

          <div class="section-title"><h2>Accounts</h2></div>
          <div class="list">
            ${row({ icon: 'vault', href: '#savings', t1: 'Family Savings', t2: saveSub, rv: money(s.savings),
              extra: s.target ? `<div class="bar mini-bar"><i style="width:${pct}%"></i></div>` : '' })}
            ${monthRow}
            ${Views.kidRows()}
            ${Views.potsRow()}
            ${Views.oweRow()}
            ${Views.youOweRow()}
            ${Views.repeatRow()}
            ${row({ icon: 'star', href: '#savings', t1: 'Perks', t2: unlockedCount + ' of 5 cards unlocked' })}
            ${s.kid ? '' : row({ icon: 'pin', href: atmLink(), external: true, t1: 'ATM Finder', t2: 'Set Destination' })}
            ${row({ icon: 'gift', action: 'wrapped', t1: 'Buckly Wrapped', t2: 'Your ' + monthName() + ' so far' })}
          </div>

        </div>

        <div>
          ${Views.forecastCard()}
          ${Views.chart()}
          <div class="section-title"><h2>Recent</h2>${recent.length ? '<a class="link" href="#activity">View Transactions</a>' : ''}</div>
          <div class="list">
            ${recent.length ? recent.map(txRow).join('') : `
              <div class="empty">No transactions yet.<br>
              <button class="btn btn-p" data-action="add-cash">Add Cash</button></div>`}
          </div>
          ${Views.breakdown(mk)}

          <div class="section-title"><h2>FAQs</h2></div>
          <div class="list faq">
            ${FAQS.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
          </div>
        </div>
      </div>`;
  },

  chart() {
    const s = Store.state;
    if (!s.tx.length) return '';
    const h = Store.history(30);
    const vals = h.map(p => p.bal);
    const lo = Math.min(0, ...vals), hi = Math.max(...vals, lo + 100);
    const W = 300, H = 90, pad = 4;
    const x = i => (i / (h.length - 1)) * W;
    const y = v => pad + (1 - (v - lo) / (hi - lo)) * (H - pad * 2);
    const line = h.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.bal).toFixed(1)).join(' ');
    const change = vals[vals.length - 1] - vals[0];
    const hidden = s.hideBal;
    return `
      <div class="section-title"><h2>Checking</h2><span class="label">Last 30 days</span></div>
      <div class="box chart" role="img" aria-label="${hidden ? 'Balance chart, balance hidden' : 'Balance over the last 30 days, from ' + moneyText(vals[0]) + ' to ' + moneyText(vals[vals.length - 1])}">
        <div class="chart-top">
          <div><div class="label">Balance</div><div class="num big-n">${hidden ? esc(s.currency) + '••••' : money(vals[vals.length - 1])}</div></div>
          <div class="chg ${change >= 0 ? 'pos' : 'neg'}">${hidden ? '' : money(change, true)}</div>
        </div>
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="cg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--purple)" stop-opacity=".35"/><stop offset="1" style="stop-color:var(--purple)" stop-opacity="0"/></linearGradient></defs>
          ${lo < 0 ? `<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" class="zero"/>` : ''}
          <path d="${line} L${W} ${H} L0 ${H} Z" fill="url(#cg)"/>
          <path d="${line}" class="ln"/>
        </svg>
        <div class="chart-dates"><span>${dayLabel(h[0].date)}</span><span>Today</span></div>
      </div>`;
  },

  // ---------- kid mode ----------
  kidChores() {
    const k = Store.state.kid;
    if (!k) return '';
    const today = todayISO();
    const al = k.mode === 'device' ? Store.state.repeats.find(r => r.cat === 'allowance') : (k.al ? { amount: k.al.a, every: k.al.e, next: k.al.nx } : null);
    return `
      <div class="section-title"><h2>Chores</h2>${al ? `<span class="label">Allowance ${money(al.amount)} · next ${dayLabel(al.next)}</span>` : ''}</div>
      <div class="list">${k.chores.length ? k.chores.map(c => {
        const paidToday = c.paidAt === today && c.st !== 'done';
        return `<div class="chore">
          <span class="ri">${ic('star')}</span>
          <div class="rt"><div class="t1">${esc(c.n)}</div><div class="t2">${c.st === 'done' ? 'Waiting for ' + esc(k.parentName || 'a parent') : paidToday ? 'Paid today ✓' : 'Earn ' + money(c.a)}</div></div>
          ${c.st === 'done' ? '<span class="chore-st">⏳</span>' : paidToday ? '<span class="chore-st">✅</span>' : `<button class="btn btn-p mini" data-action="kid-chore" data-id="${esc(c.id)}">Done</button>`}
        </div>`;
      }).join('') : `<div class="empty">No chores yet. ${k.mode === 'device' ? 'A parent can add them in Parent controls.' : 'Your parent can send you some.'}</div>`}</div>`;
  },

  kidRows() {
    const k = Store.state.kid;
    if (!k) {
      const kids = (Store.state.parent && Store.state.parent.kids) || [];
      return kids.length ? row({ icon: 'user', action: 'kids', t1: 'Your kids', t2: kids.map(x => esc(x.name)).join(', ') }) : '';
    }
    const e = Family.earned();
    const n = Family.BADGES.filter(([id]) => e[id]).length;
    return `
      ${row({ icon: 'star', action: 'kid-badges', t1: 'Badges', t2: n + ' of ' + Family.BADGES.length + ' earned' })}
      ${row({ icon: 'book', action: 'learn', t1: 'Learn', t2: 'Courses and quizzes on money · ' + Learn.summary() })}
      ${row({ icon: 'gift', action: 'kid-lessons', t1: 'Money tips', t2: 'Quick lessons on earning and saving' })}
      ${k.mode === 'device'
        ? row({ icon: 'shield', action: 'kid-parent', t1: 'Parent controls', t2: 'Parents only, needs the Parent PIN' })
        : k.pk ? row({ icon: 'shield', action: 'kid-paired', t1: 'Paired with ' + esc(k.parentName || 'parent'), t2: 'Money from them shows up here' })
        : row({ icon: 'shield', action: 'kid-pair', t1: 'Pair with a parent', t2: 'Paste the link your parent sent' })}`;
  },

  backupNag() {
    const why = Backup.due();
    if (!why) return '';
    return `<div class="update-bar backup-bar"><button class="bb-main" data-action="backup-now">${ic('save')}<span><b>Back up your Buckly</b> ${esc(why)} · tap to back up</span></button><button class="bb-later" data-action="backup-later" aria-label="Remind me later">Later</button></div>`;
  },

  allowanceDue() {
    if (Store.state.kid || typeof Family === 'undefined') return '';
    const due = Family.dueAllowances();
    if (!due.length) return '';
    return due.map(k => `<button class="update-bar allow-bar" data-action="kid-allow" data-id="${esc(k.id)}">${ic('repeat')}<span><b>Allowance due for ${esc(k.name)}</b> ${money(k.al.a)} · tap to send</span></button>`).join('');
  },

  forecastCard() {
    const s = Store.state;
    if (!s.repeats.length) return '';
    const f = Store.forecast(7);
    const rows = f.events.slice(0, 4).map(e => `<div class="fc-row"><span class="fc-day">${dayLabel(e.date)}</span><span class="fc-name">${esc(e.name)}</span><span class="num ${e.amount > 0 ? 'pos' : ''}">${money(e.amount, true)}</span></div>`).join('');
    const more = f.events.length > 4 ? `<div class="fc-more">+${f.events.length - 4} more</div>` : '';
    const warn = f.low.bal < 0 ? `<div class="fc-warn">⚠️ You'd drop to ${money(f.low.bal)} on ${dayLabel(f.low.date)}</div>` : '';
    return `
      <div class="section-title"><h2>Next 7 days</h2><button class="link" data-action="repeats">Repeats</button></div>
      <div class="box fc">
        ${f.events.length ? rows + more : '<div class="muted" style="font-size:14px">Nothing coming up this week.</div>'}
        <div class="fc-end"><span class="label">In a week you'll have about</span><b class="num ${f.end < 0 ? 'neg' : ''}">${s.hideBal ? esc(s.currency) + '••••' : money(f.end)}</b></div>
        ${s.hideBal ? '' : warn}
      </div>`;
  },

  potsRow() {
    const p = Store.state.pots;
    if (!p.length) return '';
    const total = p.reduce((a, x) => a + x.saved, 0);
    return row({ icon: 'pots', href: '#savings', t1: 'Savings pots', t2: p.length === 1 ? esc(p[0].name) : p.length + ' pots', rv: money(total) });
  },

  youOweRow() {
    const list = Store.youOwe();
    if (!list.length) return '';
    const people = new Set(list.map(x => x.from.toLowerCase())).size;
    const total = list.reduce((a, x) => a + x.amount, 0);
    return row({ icon: 'owe', action: 'you-owe', t1: 'You owe', t2: people === 1 ? 'You owe ' + esc(list[0].from) : 'You owe ' + people + ' people', rv: money(total) });
  },

  oweRow() {
    const list = Store.owed();
    if (!list.length) return '';
    const total = list.reduce((a, t) => a + t.amount, 0);
    const people = new Set(list.map(t => t.to.trim().toLowerCase())).size;
    return row({ icon: 'owe', action: 'owed', t1: 'Owed to you', t2: people + (people === 1 ? ' person owes you' : ' people owe you'), rv: money(total) });
  },

  repeatRow() {
    if (Store.state.kid) return '';
    const r = Store.state.repeats.slice().sort((a, b) => (a.next < b.next ? -1 : 1));
    if (!r.length) return row({ icon: 'repeat', action: 'repeats', t1: 'Repeats', t2: 'Add bills and paychecks that come back' });
    const n = r[0];
    return row({ icon: 'repeat', action: 'repeats', t1: 'Repeats', t2: 'Next: ' + esc(repeatName(n)) + ' · ' + dayLabel(n.next), rv: r.length });
  },

  breakdown(mk) {
    const cats = Store.spendByCat(mk);
    if (!cats.length) return '';
    const total = cats.reduce((a, c) => a + c.total, 0);
    return `
      <div class="section-title"><h2>Where it went</h2><span class="label">${monthName()}</span></div>
      <div class="box">
        <div class="label">Spent</div>
        <div class="num" style="font-size:26px;font-weight:800;margin-top:2px">${money(total)}</div>
        <div class="split">${cats.map(c => `<i style="width:${c.total / total * 100}%;background:${catInfo('out', c.cat).color}"></i>`).join('')}</div>
        <div class="legend">${cats.map(c => {
          const i = catInfo('out', c.cat);
          return `<div><span class="dot" style="background:${i.color}"></span>${i.label}<b class="num">${money(c.total)}</b></div>`;
        }).join('')}</div>
      </div>`;
  },

  activity() {
    const f = App.activity;
    return `
      <div class="narrow">
        <h1 style="margin-bottom:14px">Transactions</h1>
        <input class="search" id="search" type="search" placeholder="Search" value="${esc(f.q)}" autocomplete="off">
        <div class="chips">
          ${[['all', 'All'], ['month', 'This month'], ['in', 'Money in'], ['out', 'Money out'], ['pay', 'Payments'], ['owed', 'Owed to you'], ['repeat', 'Repeats'], ['savings', 'Savings']]
            .map(([k, l]) => `<button class="chip ${f.filter === k ? 'on' : ''}" data-action="filter" data-filter="${k}">${l}</button>`).join('')}
        </div>
        <div id="activityList"></div>
      </div>`;
  },

  activityList() {
    const f = App.activity;
    const q = f.q.trim().toLowerCase();
    const mk = todayISO().slice(0, 7);
    const list = Store.sortedTx().filter(t => {
      if (f.filter === 'in' && t.type !== 'in') return false;
      if (f.filter === 'out' && t.type !== 'out') return false;
      if (f.filter === 'pay' && t.cat !== 'pay') return false;
      if (f.filter === 'owed' && !(t.owed && !t.repaid)) return false;
      if (f.filter === 'repeat' && !t.rep) return false;
      if (f.filter === 'savings' && t.cat !== 'savings' && t.cat !== 'from_savings') return false;
      if (f.filter === 'month' && monthKey(t.date) !== mk) return false;
      if (q) {
        const hay = (t.note + ' ' + t.to + ' ' + catInfo(t.type, t.cat).label).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!list.length) {
      return `<div class="list"><div class="empty">${Store.state.tx.length ? 'Nothing matches that.' : 'No transactions yet.'}</div></div>`;
    }

    let inn = 0, out = 0;
    list.forEach(t => (t.type === 'in' ? (inn += t.amount) : (out += t.amount)));
    let html = `<div class="totals">
      <div><div class="label">In</div><div class="num pos">${money(inn, true)}</div></div>
      <div><div class="label">Out</div><div class="num">${money(-out, true)}</div></div>
      <div><div class="label">Net</div><div class="num">${money(inn - out, true)}</div></div>
    </div><div class="list">`;
    let day = null;
    for (const t of list) {
      if (t.date !== day) { day = t.date; html += `<div class="day">${dayLabel(day)}</div>`; }
      html += txRow(t);
    }
    return html + '</div>';
  },

  savings() {
    const s = Store.state;
    const next = Store.nextMilestone();
    const pct = s.target ? Math.min(100, s.savings / s.target * 100) : 0;

    const hero = `
      <div class="save-hero">
        <div class="label">Family Savings</div>
        <div class="big num">${money(s.savings)}</div>
        ${s.target ? `
          <div class="bar"><i style="width:${pct}%"></i></div>
          <div class="save-meta"><span>${Math.floor(pct)}% of ${money(s.target)}</span><span>${next ? money(next.left) + ' to ' + next.name : 'All goals hit'}</span></div>`
        : '<div class="save-meta"><span>Set a goal to start unlocking cards</span></div>'}
        <div class="save-btns">
          <button class="btn btn-p" data-action="buck">Buck Yourself</button>
          ${s.lockSavings ? '' : `<button class="btn btn-g" data-action="take-out" ${s.savings ? '' : 'disabled'}>Take Out</button>`}
        </div>
      </div>`;

    const goals = `
      <div class="section-title"><h2>Savings goals</h2><button class="link" data-action="set-target">${s.target ? 'Change goal' : 'Set goal'}</button></div>
      <div class="list">
        ${MILESTONES.map(m => {
          const amt = Math.round(s.target * m.pct);
          const done = s.unlocked.includes(m.card);
          return `<div class="ms ${done ? 'done' : ''}">
            <span class="chk">${done ? CHECK : ''}</span>
            <div class="rt"><div class="t1">${m.name}</div><div class="t2">Unlocks the ${CARDS[m.card].name} card</div></div>
            <span class="rv num">${s.target ? money(amt) : Math.round(m.pct * 100) + '%'}</span>
          </div>`;
        }).join('')}
      </div>`;

    const perks = `
      <div class="section-title"><h2>Perks</h2><button class="link" data-action="share-card">${ic('share')}Share my card</button></div>
      <div class="perks">
        ${Object.keys(CARDS).map(k => {
          const open = s.unlocked.includes(k);
          const m = MILESTONES.find(x => x.card === k);
          return `<button class="perk ${open ? '' : 'locked'} ${s.card === k ? 'sel' : ''}" data-action="pick-card" data-card="${k}" ${open ? '' : 'aria-disabled="true"'}>
            ${cardHTML(k, { mini: true })}
            <div class="pn">${CARDS[k].name}</div>
            <div class="ps">${s.card === k ? 'In use' : open ? 'Unlocked' : 'Reach ' + m.name}</div>
          </button>`;
        }).join('')}
      </div>`;

    const pots = `
      <div class="section-title"><h2>Savings pots</h2><button class="link" data-action="new-pot">+ New pot</button></div>
      ${s.pots.length ? `<div class="list">${s.pots.map(p => {
        const pc = p.target ? Math.min(100, p.saved / p.target * 100) : 0;
        return `<button class="row" data-action="open-pot" data-id="${esc(p.id)}">
          <span class="ri">${ic('pots')}</span>
          <div class="rt"><div class="t1">${esc(p.name)}</div>
            <div class="t2">${p.target ? (p.saved >= p.target ? 'Goal hit' : money(p.target - p.saved) + ' to go') : 'No goal'}</div>
            ${p.target ? `<div class="bar mini-bar"><i style="width:${pc}%"></i></div>` : ''}</div>
          <span class="rv num">${money(p.saved)}</span>${CHEV}
        </button>`;
      }).join('')}</div>` : `<div class="list"><div class="empty">Saving for something on the side? Make a pot like "New car" or "Summer trip".</div></div>`}`;

    return `<div class="save-grid"><div>${hero}${goals}${pots}</div><div>${perks}</div></div>`;
  },

  learn() { return Learn.view(); },

  more() {
    const s = Store.state;
    const installed = App.isInstalled();
    return `
      <div class="narrow">
        <h1 style="margin-bottom:6px">More</h1>
        ${App.hasUpdate() ? `<button class="update-bar" data-action="apply-update" style="margin-top:14px">${ic('update')}<span><b>New Buckly update ready</b> Tap to update</span></button>` : ''}
        <div class="prof-card">
          ${Profiles.avatarHTML(Profiles.current(), 'mid')}
          <div class="rt"><div class="t1">${esc(Profiles.current().name || s.name || 'You')}</div><div class="t2">${Profiles.current().username ? '@' + esc(Profiles.current().username) : ''}</div></div>
          <button class="btn btn-g mini" data-action="edit-profile">Edit</button>
          <button class="btn btn-g mini" data-action="invite">Share</button>
        </div>
        <a class="learn-promo" href="#learn">
          <span class="lp-ic" aria-hidden="true">${ic('book')}</span>
          <span class="lp-tx"><b>Learn</b><span>${Learn.U('Banking, saving, credit, investing and more', 'Banques, épargne, crédit, placements et plus')} · ${Learn.summary()}</span></span>
          <span class="lp-bar" aria-hidden="true"><i style="width:${Math.round(Learn.totals().n / Math.max(1, Learn.totals().of) * 100)}%"></i></span>${CHEV}
        </a>
        <div class="list" style="margin-top:12px">
          ${row({ icon: 'share', action: 'invite', t1: 'Share Buckly', t2: 'Invite friends with a link, QR code or story' })}
          ${row({ icon: 'owe', action: 'profiles', t1: 'Profiles', t2: 'For everyone sharing this device', rv: Profiles.all().length > 1 ? Profiles.all().length : '' })}
          ${s.kid ? '' : row({ icon: 'user', action: 'kids', t1: 'Your kids', t2: 'Send allowance, chores and money to your kids\' Buckly', rv: (s.parent && s.parent.kids.length) || '' })}
          ${s.kid ? row({ icon: 'shield', action: s.kid.mode === 'device' ? 'kid-parent' : s.kid.pk ? 'kid-paired' : 'kid-pair', t1: s.kid.mode === 'device' ? 'Parent controls' : s.kid.pk ? 'Paired with ' + esc(s.kid.parentName || 'parent') : 'Pair with a parent' }) : ''}
          ${row({ icon: 'lock', action: 'logout', t1: 'Log out', t2: Lock.isOn() ? 'Locks Buckly until you enter your PIN' : 'Back to the login screen' })}
        </div>

        <div class="section-title"><h2>Account</h2></div>
        <div class="list">
          ${row({ icon: 'coin', action: 'set-currency', t1: 'Currency', rv: esc(s.currency) })}
          ${row({ icon: 'chart', action: 'set-budget', t1: 'Monthly budget', rv: s.budget ? money(s.budget) : '<span class="muted">Off</span>' })}
          ${row({ icon: 'vault', action: 'set-target', t1: 'Family Savings goal', rv: s.target ? money(s.target) : '<span class="muted">Not set</span>' })}
          ${s.kid ? '' : row({ icon: 'repeat', action: 'repeats', t1: 'Repeats', t2: 'Bills, paychecks and subscriptions', rv: Store.state.repeats.length || '' })}
          ${row({ icon: 'owe', action: 'you-owe', t1: 'You owe', t2: 'Requests friends sent you', rv: Store.youOwe().length || '' })}
          ${row({ icon: 'share', action: 'paste-request', t1: 'Paste a request link', t2: 'If a link opened in the browser instead' })}
          <button class="row" data-action="toggle-lock">
            <span class="ri">${ic('lock')}</span>
            <div class="rt"><div class="t1">Lock Family Savings</div><div class="t2">Like the game, money that goes in stays in</div></div>
            <span class="sw ${s.lockSavings ? 'on' : ''}"></span>
          </button>
        </div>

        <div class="section-title"><h2>Look</h2></div>
        <div class="list">
          ${row({ icon: 'moon', action: 'set-theme', t1: 'Theme', rv: { dark: 'Dark', light: 'Light', auto: 'Match device' }[s.theme] })}
          ${row({ icon: 'palette', action: 'set-accent', t1: 'App colour', rv: `<span class="swatch" style="background:${ACCENTS[s.accent][0]}" aria-hidden="true"></span>` })}
          ${row({ icon: 'chat', action: 'set-lang', t1: 'Language', rv: esc(I18N.NAMES[I18N.pref] || 'English') })}
          ${row({ icon: 'eye', action: 'set-textsize', t1: 'Text size & motion', rv: { auto: 'Match phone', s: 'Small', m: 'Default', l: 'Large', xl: 'Extra large' }[s.textSize || 'auto'] })}
        </div>

        <div class="section-title"><h2>Security</h2></div>
        <div class="list">
          ${row({ icon: 'shield', action: 'lock-settings', t1: 'App lock', t2: Lock.isOn() ? (Lock.hasBio() ? 'PIN + Face ID / fingerprint' : 'PIN') : 'Off', rv: Lock.isOn() ? 'On' : '' })}
        </div>

        <div class="section-title"><h2>App</h2></div>
        <div class="list">
          ${installed
            ? row({ icon: 'phone', t1: 'Installed', t2: 'You\'re using Buckly as an app', noChev: true })
            : row({ icon: 'phone', action: 'install', t1: 'Install Buckly', t2: 'Home screen on phone, app on PC' })}
          <button class="row" data-action="toggle-sound">
            <span class="ri">${ic('sound')}</span>
            <div class="rt"><div class="t1">Sounds &amp; vibration</div><div class="t2">Cha-ching when money moves</div></div>
            <span class="sw ${s.sound ? 'on' : ''}"></span>
          </button>
          <button class="row" data-action="toggle-bal">
            <span class="ri">${ic('eyeoff')}</span>
            <div class="rt"><div class="t1">Hide balance</div><div class="t2">For when people are looking at your screen</div></div>
            <span class="sw ${s.hideBal ? 'on' : ''}"></span>
          </button>
          ${row({ icon: 'save', action: 'backup', t1: 'Backup & move', t2: s.backupAt ? 'Last backup ' + Backup.ago(s.backupAt) : 'Never backed up · tap to keep your Buckly safe', cls: !s.kid && !s.backupAt && s.tx.length >= 5 ? 'warn-row' : '' })}
          ${row({ icon: 'sheet', action: 'export-csv', t1: 'Export to spreadsheet', t2: 'CSV file for Excel or Google Sheets' })}
          ${row({ icon: 'star', action: 'whats-new', t1: 'What\'s new', t2: 'See what changed in ' + App.VERSION })}
          ${row({ icon: 'update', action: 'check-update', t1: 'Version ' + App.VERSION, t2: App.hasUpdate() ? 'Update ready, tap to install' : 'Check for updates' })}
          ${s.kid ? '' : row({ icon: 'trash', action: 'reset', t1: 'Delete account', t2: 'Deletes your account and everything in it', cls: 'danger' })}
        </div>

        <div class="section-title"><h2>Legal</h2></div>
        <div class="list">
          <button class="row" data-legal="terms"><span class="ri">${ic('sheet')}</span><div class="rt"><div class="t1">Terms of Use</div></div>${CHEV}</button>
          <button class="row" data-legal="privacy"><span class="ri">${ic('shield')}</span><div class="rt"><div class="t1">Privacy Policy</div><div class="t2">Short version: we don't collect your info</div></div>${CHEV}</button>
          <button class="row" data-legal="licenses"><span class="ri">${ic('star')}</span><div class="rt"><div class="t1">Licenses</div></div>${CHEV}</button>
        </div>

      </div>`;
  },

  // the footer at the bottom of More (and every page on pc)
  footer(tab) {
    return `
      <div class="foot-gap ${tab === 'more' ? '' : 'pc-only'}" aria-hidden="true"></div>
      <footer class="app-foot tab-${tab} ${tab === 'more' ? '' : 'pc-only'}">
        <div class="af-top">
          <div class="af-brand">
            <span class="b-logo" aria-hidden="true">b</span>
            <div><b>Buckly</b><span>Spend smarter. Save harder.</span></div>
          </div>
          <div class="af-social">
            <a class="af-x" href="https://x.com/BucklyOfficial" target="_blank" rel="noopener" aria-label="Buckly on X, @BucklyOfficial">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 4.5h3.6l10.9 15H15.9zM19 4.5l-5.6 6.4M5 19.5l5.6-6.4"/></svg>@BucklyOfficial
            </a>
            <a class="af-x" href="https://www.tiktok.com/@bucklyapp" target="_blank" rel="noopener" aria-label="Buckly on TikTok, @bucklyapp">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.6 2.2 4.3 5 4.5"/></svg>@bucklyapp
            </a>
            <a class="af-x" href="mailto:hellobuckly@gmail.com" aria-label="Email Buckly, hellobuckly@gmail.com">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>hellobuckly@gmail.com
            </a>
          </div>
        </div>
        <nav class="af-links" aria-label="Footer">
          <button data-action="whats-new">What's new</button>
          <button data-action="invite">Share Buckly</button>
          <button data-legal="terms">Terms</button>
          <button data-legal="privacy">Privacy</button>
          <button data-legal="licenses">Licenses</button>
        </nav>
        <div class="af-bottom">
          <span class="af-trust">
            <span>${ic('shield')}Private: your data stays on this device</span>
            <span>${ic('check')}Free, no ads</span>
          </span>
          <span class="af-ver">Version ${App.VERSION}</span>
        </div>
        <p class="af-note">Buckly is a money tracking app, not a bank. It doesn't hold or move real money. © 2026 Buckly. All rights reserved.</p>
      </footer>`;
  }
};