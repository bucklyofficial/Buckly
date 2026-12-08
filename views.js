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
  open: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>'
};
const ic = n => `<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;
const CHEV = '<svg class="chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// same as money() but for notifications (no html)
function moneyText(cents, sign) {
  const str = (Math.abs(cents) / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pre = cents < 0 ? '-' : (sign && cents > 0 ? '+' : '');
  return pre + Store.state.currency + str;
}
const money = (c, sign) => esc(moneyText(c, sign));

function dayLabel(iso) {
  if (iso === todayISO()) return 'Today';
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (iso === todayISO(y)) return 'Yesterday';
  const [yy, mm, dd] = iso.split('-').map(Number);
  const d = new Date(yy, mm - 1, dd);
  const o = { weekday: 'short', month: 'short', day: 'numeric' };
  if (yy !== new Date().getFullYear()) o.year = 'numeric';
  return d.toLocaleDateString(undefined, o);
}

const monthName = () => new Date().toLocaleDateString(undefined, { month: 'long' });

function cardHTML(type, opts = {}) {
  const s = Store.state;
  const c = CARDS[type] || CARDS.standard;
  return `
    <div class="card ${type}">
      <div class="card-top"><span class="b-logo">b</span><span class="card-tier">${c.tier}</span></div>
      ${opts.mini ? '' : `<div class="card-bal"><div class="label">Checking Account</div><div class="num">${money(Store.checking())}</div></div>`}
      <div class="card-bot"><span>${opts.mini ? '' : esc(s.name ? s.name.toUpperCase() : 'BUCKME MEMBER')}</span><span>•••• ${s.last4}</span></div>
    </div>`;
}

function avatar(t) {
  if (t.cat === 'savings' || t.cat === 'from_savings') return '<span class="av bm">b</span>';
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
  return `
    <button class="tx" data-action="edit-tx" data-id="${esc(t.id)}">
      ${avatar(t)}
      <div class="rt"><div class="t1">${esc(title)}</div><div class="t2">${esc(sub)}</div></div>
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

const FAQS = [
  ['Is BuckMe a real bank?', 'Nope. BuckMe tracks your money, it doesn\'t hold it. Add what you get paid and what you spend and it keeps the score for you.'],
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
      <div class="home-grid">
        <div>
          ${cardHTML(s.card)}
          <div class="actions">
            <button class="act" data-action="add-cash">${ic('add')}Add Cash</button>
            <button class="act" data-action="spend">${ic('spend')}Spend</button>
            <button class="act" data-action="pay">${ic('pay')}Pay Someone</button>
            <button class="act main-act" data-action="buck">${ic('buck')}Buck Yourself</button>
          </div>

          <div class="section-title"><h2>Accounts</h2></div>
          <div class="list">
            ${row({ icon: 'vault', href: '#savings', t1: 'Family Savings', t2: saveSub, rv: money(s.savings),
              extra: s.target ? `<div class="bar mini-bar"><i style="width:${pct}%"></i></div>` : '' })}
            ${monthRow}
            ${row({ icon: 'star', href: '#savings', t1: 'Perks', t2: unlockedCount + ' of 5 cards unlocked' })}
            ${row({ icon: 'pin', href: atmLink(), external: true, t1: 'ATM Finder', t2: 'Set Destination' })}
          </div>

        </div>

        <div>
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
          ${[['all', 'All'], ['month', 'This month'], ['in', 'Money in'], ['out', 'Money out'], ['pay', 'Payments'], ['savings', 'Savings']]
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
      <div class="section-title"><h2>Perks</h2><span class="label">Tap a card to use it</span></div>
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

    return `<div class="save-grid"><div>${hero}${goals}</div><div>${perks}</div></div>`;
  },

  more() {
    const s = Store.state;
    const installed = App.isInstalled();
    return `
      <div class="narrow">
        <h1 style="margin-bottom:6px">More</h1>
        <div class="section-title"><h2>Account</h2></div>
        <div class="list">
          ${row({ icon: 'user', action: 'set-name', t1: 'Name on card', rv: s.name ? esc(s.name) : '<span class="muted">Not set</span>' })}
          ${row({ icon: 'coin', action: 'set-currency', t1: 'Currency', rv: esc(s.currency) })}
          ${row({ icon: 'chart', action: 'set-budget', t1: 'Monthly budget', rv: s.budget ? money(s.budget) : '<span class="muted">Off</span>' })}
          ${row({ icon: 'vault', action: 'set-target', t1: 'Family Savings goal', rv: s.target ? money(s.target) : '<span class="muted">Not set</span>' })}
          <button class="row" data-action="toggle-lock">
            <span class="ri">${ic('lock')}</span>
            <div class="rt"><div class="t1">Lock Family Savings</div><div class="t2">Like the game, money that goes in stays in</div></div>
            <span class="sw ${s.lockSavings ? 'on' : ''}"></span>
          </button>
        </div>

        <div class="section-title"><h2>App</h2></div>
        <div class="list">
          ${installed
            ? row({ icon: 'phone', t1: 'Installed', t2: 'You\'re using BuckMe as an app', noChev: true })
            : row({ icon: 'phone', action: 'install', t1: 'Install BuckMe', t2: 'Home screen on phone, app on PC' })}
          ${row({ icon: 'save', action: 'export', t1: 'Back Up', t2: 'Download a backup file' })}
          ${row({ icon: 'open', action: 'import', t1: 'Restore', t2: 'Load a backup file' })}
          ${row({ icon: 'trash', action: 'reset', t1: 'Reset BuckMe', t2: 'Deletes everything on this device', cls: 'danger' })}
        </div>

        <p class="about">
          Fan-made, inspired by BuckMe from GTA VI. Not affiliated with Rockstar Games or Take-Two.<br>
          Created by <a href="https://x.com/SamzyHimself" target="_blank" rel="noopener">SamzyHimself</a>
        </p>
      </div>`;
  }
};
