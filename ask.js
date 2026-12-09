// Buckly - © 2026 Buckly. All rights reserved.
// ask buckly: a chat that answers questions about ur money
// not real ai, it matches what u type to questions it knows. all on the device

const Ask = (() => {
  const CHIPS = ['Spent this month', 'Where did my money go?', 'Biggest spend', 'Next 7 days', 'Who owes me?', 'Savings goal', 'Next bill', 'What can you do?'];

  // words people use for each category
  const CAT_WORDS = {
    food: ['food', 'eat', 'eating', 'ate', 'restaurant', 'restaurants', 'takeout', 'lunch', 'dinner', 'breakfast', 'coffee', 'groceries', 'grocery', 'snacks', 'pizza', 'burger', 'burgers', 'fast food'],
    transport: ['transport', 'transportation', 'gas', 'fuel', 'uber', 'lyft', 'taxi', 'bus', 'train', 'car', 'parking', 'travel'],
    shopping: ['shopping', 'clothes', 'shoes', 'amazon', 'stuff', 'buying'],
    bills: ['bills', 'bill', 'rent', 'phone', 'internet', 'hydro', 'electricity', 'utilities', 'subscriptions', 'subscription'],
    fun: ['fun', 'games', 'gaming', 'movies', 'entertainment', 'going out', 'concert', 'vbucks', 'robux'],
    health: ['health', 'doctor', 'pharmacy', 'medicine', 'gym', 'dentist']
  };

  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

  // fix common typos / slang before matching
  function clean(raw) {
    let t = ' ' + String(raw).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9$.\s]/g, ' ') + ' ';
    const fixes = [
      [/\b(mnth|mth|monh|moth|montg|mont)\b/g, 'month'], [/\b(wk|wek|weel)\b/g, 'week'], [/\b(yr|yeer)\b/g, 'year'],
      [/\b(spnt|spen|spet|spend|spending|spends|spended)\b/g, 'spent'], [/\b(u)\b/g, 'you'], [/\b(ur|youre)\b/g, 'your'],
      [/\b(r)\b/g, 'are'], [/\b(whats|wats|wat)\b/g, 'what is'], [/\b(hw|hiw)\b/g, 'how'], [/\b(muhc|mch|mutch)\b/g, 'much'],
      [/\b(tdy|tday)\b/g, 'today'], [/\b(ystrdy|yday)\b/g, 'yesterday'], [/\b(thx|ty|thanks|tysm)\b/g, 'thank you'],
      [/\b(pls|plz)\b/g, 'please'], [/\b(im)\b/g, 'i am'], [/\b(gonna)\b/g, 'going to'], [/\b(wanna)\b/g, 'want to'],
      [/\b(dont)\b/g, 'do not'], [/\b(cant)\b/g, 'can not'], [/\b(owes|owed|owing)\b/g, 'owe'], [/\b(payed)\b/g, 'paid']
    ];
    for (const [a, b] of fixes) t = t.replace(a, b);
    return t.replace(/\s+/g, ' ');
  }

  // close enough spelling (1 letter off) for longer words
  function near(a, b) {
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, diff = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return diff + (a.length - i) + (b.length - j) <= 1;
  }

  function has(t, words) {
    const toks = t.trim().split(' ');
    return words.some(w => w.includes(' ') ? t.includes(' ' + w + ' ') : toks.some(k => near(k, w)));
  }

  // ---------- time periods ----------
  function period(t, fallback) {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const d = (yy, mm, dd) => todayISO(new Date(yy, mm, dd));
    const today = todayISO(now);
    if (has(t, ['today'])) return { from: today, to: today, label: 'today' };
    if (has(t, ['yesterday'])) { const x = new Date(); x.setDate(x.getDate() - 1); const s = todayISO(x); return { from: s, to: s, label: 'yesterday' }; }
    const wkStart = new Date(now); wkStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    if (/ last week | past week /.test(t)) {
      const a = new Date(wkStart); a.setDate(a.getDate() - 7);
      const b = new Date(wkStart); b.setDate(b.getDate() - 1);
      return { from: todayISO(a), to: todayISO(b), label: 'last week' };
    }
    if (has(t, ['week'])) return { from: todayISO(wkStart), to: today, label: 'this week' };
    if (/ last month | past month /.test(t)) return { from: d(y, m - 1, 1), to: d(y, m, 0), label: 'in ' + MONTHS[(m + 11) % 12].replace(/^./, c => c.toUpperCase()) };
    if (/ last year /.test(t)) return { from: (y - 1) + '-01-01', to: (y - 1) + '-12-31', label: 'in ' + (y - 1) };
    if (has(t, ['year'])) return { from: y + '-01-01', to: today, label: 'this year' };
    for (let i = 0; i < 12; i++) {
      const name = MONTHS[i];
      if (t.includes(' ' + name + ' ') || t.includes(' ' + name.slice(0, 3) + ' ')) {
        if (name === 'may' && !/ in may | may [0-9]/.test(t) && / may i | i may /.test(t)) continue;
        const yy = i > m ? y - 1 : y;
        return { from: d(yy, i, 1), to: d(yy, i + 1, 0), label: 'in ' + name.replace(/^./, c => c.toUpperCase()) + (yy !== y ? ' ' + yy : '') };
      }
    }
    if (has(t, ['month'])) return { from: d(y, m, 1), to: today, label: 'this month' };
    if (/ all time | ever | in total | overall | so far /.test(t)) return { from: '0000-01-01', to: '9999-12-31', label: 'all time' };
    return fallback || { from: d(y, m, 1), to: today, label: 'this month' };
  }

  const inP = (t, p) => t.date >= p.from && t.date <= p.to;
  const real = t => !MOVES.includes(t.cat);
  const sum = list => list.reduce((a, t) => a + t.amount, 0);

  function findCat(t) {
    for (const [id, words] of Object.entries(CAT_WORDS)) if (has(t, words)) return id;
    return null;
  }

  function people() {
    const set = new Map();
    for (const tx of Store.state.tx) if (tx.to) set.set(tx.to.trim().toLowerCase(), tx.to.trim());
    for (const x of Store.state.iou) set.set(x.from.trim().toLowerCase(), x.from.trim());
    return [...set.entries()];
  }
  function findPerson(t) {
    const toks = t.trim().split(' ');
    for (const [k, name] of people()) {
      const first = k.split(' ')[0];
      if (t.includes(' ' + k + ' ') || toks.some(w => near(w, first) && first.length >= 3)) return name;
    }
    return null;
  }

  // words left over that might match a note, like "spotify" or "netflix"
  const STOP = new Set('how much did i do does have has spent on for the a an in at this last that what is are was were my me you your all time so far ever total money cost costs pay paid buy bought get got on to of and or it its week month year today yesterday please can tell show give about with from much many'.split(' '));
  function noteSearch(t) {
    const words = t.trim().split(' ').filter(w => w.length >= 3 && !STOP.has(w) && !MONTHS.includes(w) && !/^\d/.test(w));
    for (const w of words) {
      const hits = Store.state.tx.filter(tx => real(tx) && tx.type === 'out' && (tx.note.toLowerCase().includes(w) || tx.to.toLowerCase().includes(w)));
      if (hits.length) return { word: w, hits };
    }
    return null;
  }

  // ---------- answers ----------
  const ans = (html, actions, next) => ({ html, actions: actions || [], next: next || null });
  const b = x => '<b>' + x + '</b>';
  const cap = s => s.replace(/^./, c => c.toUpperCase());

  function spentIn(p, cat) {
    const list = Store.state.tx.filter(t => t.type === 'out' && real(t) && inP(t, p) && (!cat || t.cat === cat));
    return { total: sum(list), n: list.length };
  }

  // questions about the app. most need a word like "app", "buckly", "it" or "you"
  // so money questions like "how much did my kid spend" still go to the money answers
  const ABOUT = [
    { w: ['kid', 'kids', 'kid friendly', 'child', 'children', 'family friendly', 'teen', 'teens', 'teenager', 'parent', 'parents', 'age', 'old enough'],
      a: () => Family.isKid()
        ? ans('Yep! You\'re in Kid mode. Your parent sends your allowance, you earn more by doing chores, and you choose how much to save. No ads and no real money.')
        : ans(`Yes! Buckly is made to be kid friendly:<br>• no ads and no chatting with strangers<br>• no real money and no bank details<br>• <b>Kid mode</b>: parents give allowance, set chores and add a savings match, and kids can't add money themselves<br><br>Kids under 13 should use it with a parent.`,
          [{ label: 'Set up Kid mode', action: 'kids' }]) },
    { w: ['safe', 'secure', 'security', 'private', 'privacy', 'data', 'hack', 'hacked', 'scam', 'legit', 'trust', 'steal', 'track', 'tracking', 'sell'],
      a: () => ans(`Yes. Everything you add stays on <b>this device</b>. There's no account server, so nothing is uploaded, shared or sold, and there are no ads or trackers.<br><br>Want it locked? Add a PIN or Face ID in More, then App lock.`,
        [{ label: 'Privacy Policy', legal: 'privacy' }]) },
    { w: ['free', 'cost', 'costs', 'price', 'paid version', 'premium', 'in app purchases', 'pay for'],
      a: () => ans('Buckly is 100% free. No subscriptions, no ads and nothing to buy.') },
    { w: ['bank', 'real money', 'real bank', 'connect', 'credit card', 'debit card', 'interest', 'deposit', 'withdraw'],
      a: () => ans('Buckly isn\'t a bank and doesn\'t touch real money. You add what comes in and goes out, and Buckly keeps track, plans ahead and helps you save. Your cards in Buckly are just for fun.') },
    { w: ['ads', 'advert', 'adverts', 'advertising', 'commercials'],
      a: () => ans('No ads. Ever.') },
    { w: ['offline', 'internet', 'wifi', 'data plan', 'no signal'],
      a: () => ans('Once Buckly is installed it works offline. You only need internet for updates and to open links.') },
    { w: ['iphone', 'android', 'pc', 'computer', 'laptop', 'mac', 'windows', 'chromebook', 'ipad', 'tablet'],
      a: () => ans('Buckly works on iPhone, Android, iPad and any computer. Each device keeps its own data, so use Back Up and Restore in More to move it.') },
    { w: ['who made', 'who created', 'who owns', 'who built', 'company', 'made by', 'developer', 'developers'],
      a: () => ans('Buckly is built by the Buckly team. Follow <b>@BucklyOfficial</b> on X and <b>@bucklyapp</b> on TikTok for news and updates.') },
    { w: ['ai', 'robot', 'bot', 'chatgpt', 'are you real', 'are you human', 'who are you', 'what are you'],
      a: () => ans('I\'m Buckly\'s built-in helper. I\'m not an AI chatbot: I run right on your device and your questions never leave it.') },
    { w: ['terms', 'terms of use', 'rules', 'policy', 'legal'],
      a: () => ans('You can read them any time in More, then Legal.', [{ label: 'Terms of Use', legal: 'terms' }, { label: 'Privacy Policy', legal: 'privacy' }]) },
    { w: ['what is buckly', 'what is this', 'what is this app', 'about buckly', 'about this app'], any: true,
      a: () => ans('Buckly is a free, private money app. Track what you spend, save with Family Savings and pots, unlock new cards, request money from friends and teach kids to save. Everything stays on your device.') }
  ];
  function about(t) {
    const appy = / (app|apps|buckly|this app|is this|is it|does it|can it|will it|are you|do you|can you|you guys) /.test(t);
    if (/ (kid|kids|family|child|children) (friendly|safe) | safe for (kids|children|my kid|my kids|my child) /.test(t)) return ABOUT.find(x => x.w.includes('kid friendly')).a();
    for (const x of ABOUT) if ((x.any || appy) && has(t, x.w)) return x.a();
    return null;
  }

  const intents = [
    // questions about buckly itself (is it safe, free, kid friendly...)
    { test: t => !!about(t), run: t => about(t) },

    // what can u do
    { test: t => has(t, ['help', 'what can you do', 'what do you do', 'commands', 'questions', 'what can i ask', 'what should i ask']), run: () =>
      ans(`Lots! For example:<br>• ${'<b>your money</b>'}: "how much did I spend on food last month", "where did my money go", "will I be broke before payday"<br>• ${'<b>plans</b>'}: "how long to save $300 at $20 a week", "how much a week to get $1000 by June"<br>• ${'<b>quick math</b>'}: "15% of 80", "tip on $60", "split $90 between 3"<br>• ${'<b>learn</b>'}: "what is compound interest", "needs vs wants", "money tips"<br>• ${'<b>fun</b>'}: a joke or a fun money fact<br><br>Type it however you want, typos are fine.`, [], ['How long to save $500 at $25 a week', 'What is compound interest?', 'Tell me a joke']) },

    // how-to questions
    { test: t => / how (do|can|to) | how i /.test(t), run: howTo },

    // who owes me
    { test: t => /( owe me | owe you me | owe me money | people owe | who owe )/.test(t) && !/ i owe | do i owe /.test(t), run: () => {
      const list = Store.owed();
      if (!list.length) return ans('Nobody owes you anything right now. When you Pay Someone, turn on "They\'ll pay me back" to track it.');
      const by = {};
      for (const t of list) by[t.to] = (by[t.to] || 0) + t.amount;
      const rows = Object.entries(by).sort((a, c) => c[1] - a[1]).map(([n, a]) => `• ${esc(n)}: ${b(money(a))}`).join('<br>');
      return ans(`${b(money(sum(list)))} is owed to you:<br>${rows}`, [{ label: 'Owed to you', action: 'owed' }]);
    } },

    // do i owe
    { test: t => / i owe | do i owe | owe anyone | owe anybody | my debts? /.test(t), run: () => {
      const list = Store.youOwe();
      if (!list.length) return ans('You don\'t owe anyone. Clean 😎');
      const rows = list.map(x => `• ${esc(x.from)}: ${b(esc((x.cur || Store.state.currency) + (x.amount / 100).toFixed(2)))}${x.note ? ' for ' + esc(x.note) : ''}`).join('<br>');
      return ans(`You owe:<br>${rows}`, [{ label: 'You owe', action: 'you-owe' }]);
    } },

    // forecast / will i be broke
    { n: 'forecast', test: t => has(t, ['broke', 'forecast', 'afford', 'enough money', 'run out', 'next 7 days', 'next week', 'coming up', 'upcoming', 'before payday', 'end up with']), run: t => forecastAnswer(t) },

    // next bill
    { test: t => has(t, ['next bill', 'bills due', 'bill due', 'due soon', 'next payment', 'whats due', 'what is due', 'subscriptions', 'repeats']) || (has(t, ['bill', 'bills']) && has(t, ['next', 'when', 'due', 'coming'])), run: () => {
      const r = Store.state.repeats.filter(x => x.kind !== 'in').sort((a, c) => (a.next < c.next ? -1 : 1));
      if (!r.length) return ans('You don\'t have any repeating bills set up. Add them in Repeats and I\'ll keep track.', [{ label: 'Repeats', action: 'repeats' }]);
      const rows = r.slice(0, 4).map(x => `• ${esc(repeatName(x))}: ${b(money(x.amount))}, ${dayLabel(x.next)}`).join('<br>');
      return ans(`Coming up:<br>${rows}`, [{ label: 'Repeats', action: 'repeats' }]);
    } },

    // payday
    { test: t => has(t, ['payday', 'paycheck', 'paycheque', 'pay day', 'get paid']) && !has(t, ['spent']), run: () => {
      const r = Store.state.repeats.filter(x => x.kind === 'in').sort((a, c) => (a.next < c.next ? -1 : 1));
      if (!r.length) {
        const last = Store.sortedTx().find(t => t.cat === 'paycheck');
        return ans(`I don't know your payday yet. Add your paycheck in Repeats and I'll count down to it.${last ? '<br>Last paycheck: ' + b(money(last.amount)) + ', ' + dayLabel(last.date) + '.' : ''}`, [{ label: 'Add a repeat', action: 'new-repeat' }]);
      }
      const n = r[0];
      const days = Math.round((new Date(n.next) - new Date(todayISO())) / 864e5);
      return ans(`Next payday: ${b(esc(repeatName(n)))}, ${b(money(n.amount))} ${dayLabel(n.next).toLowerCase() === 'tomorrow' ? 'tomorrow' : 'on ' + dayLabel(n.next)}${days > 1 ? ' (' + days + ' days)' : ''}.`);
    } },

    // savings / goals / pots
    { n: 'savings', test: t => has(t, ['saving', 'savings', 'saved', 'goal', 'goals', 'family savings', 'pot', 'pots', 'milestone', 'save']), run: () => {
      const s = Store.state;
      let h = `Family Savings: ${b(money(s.savings))}`;
      if (s.target) {
        const next = Store.nextMilestone();
        h += ` of ${money(s.target)} (${Math.floor(Math.min(100, s.savings / s.target * 100))}%).`;
        h += next ? `<br>${b(money(next.left))} more to reach ${esc(next.name)} and unlock the ${CARDS[next.card].name} card.` : '<br>Every goal hit. Buckly Premium 👑';
      } else h += '. No goal set yet.';
      if (s.pots.length) h += '<br><br>Pots:<br>' + s.pots.map(p => `• ${esc(p.name)}: ${b(money(p.saved))}${p.target ? ' of ' + money(p.target) : ''}`).join('<br>');
      return ans(h, [{ label: 'Buck Yourself', action: 'buck' }, { label: 'Savings', href: '#savings' }]);
    } },

    // balance
    { test: t => has(t, ['balance', 'checking', 'how much do i have', 'how much money do i have', 'money left', 'how much i have', 'whats left', 'what is left', 'account']) && !has(t, ['spent']), run: () => {
      const s = Store.state;
      return ans(`Checking: ${b(money(Store.checking()))}<br>Family Savings: ${b(money(s.savings))}${s.pots.length ? '<br>Pots: ' + b(money(s.pots.reduce((a, p) => a + p.saved, 0))) : ''}`);
    } },

    // budget
    { test: t => has(t, ['budget']), run: () => {
      const s = Store.state;
      if (!s.budget) return ans('You don\'t have a budget set. Want one?', [{ label: 'Set a budget', action: 'set-budget' }]);
      const out = Store.monthTotals(todayISO().slice(0, 7)).out;
      const left = s.budget - out;
      const now = new Date();
      const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
      return ans(left >= 0
        ? `You've used ${b(money(out))} of your ${money(s.budget)} budget. ${b(money(left))} left, about ${money(Math.floor(left / daysLeft))} a day for ${daysLeft} days.`
        : `You're ${b(money(-left))} over your ${money(s.budget)} budget this month 😬`);
    } },

    // biggest spend
    { test: t => has(t, ['biggest', 'largest', 'most expensive', 'highest', 'big spend']), run: t => {
      const p = period(t);
      const list = Store.state.tx.filter(x => x.type === 'out' && real(x) && inP(x, p)).sort((a, c) => c.amount - a.amount);
      if (!list.length) return ans(`No spending ${p.label}.`);
      const x = list[0];
      const what = x.cat === 'pay' ? 'Paid ' + x.to : (x.note || catInfo('out', x.cat).label);
      return ans(`Your biggest spend ${p.label}: ${b(money(x.amount))} on ${b(esc(what))}, ${dayLabel(x.date)}.`);
    } },

    // where did my money go / top category
    { n: 'where', test: t => has(t, ['where did', 'where does', 'where is my money', 'breakdown', 'top category', 'categories', 'most on', 'what did i spend']), run: t => {
      const p = period(t);
      const by = {};
      const list = Store.state.tx.filter(x => x.type === 'out' && real(x) && inP(x, p));
      for (const x of list) by[x.cat] = (by[x.cat] || 0) + x.amount;
      const total = sum(list);
      if (!total) return ans(`No spending ${p.label}.`);
      const rows = Object.entries(by).sort((a, c) => c[1] - a[1]).slice(0, 5)
        .map(([c, a]) => `• ${catInfo('out', c).label}: ${b(money(a))} (${Math.round(a / total * 100)}%)`).join('<br>');
      return ans(`You spent ${b(money(total))} ${p.label}:<br>${rows}`, [{ label: 'Buckly Wrapped', action: 'wrapped' }]);
    } },

    // paid a person
    { test: t => !!findPerson(t) && has(t, ['paid', 'pay', 'sent', 'give', 'gave', 'spent', 'how much']), run: t => {
      const who = findPerson(t);
      const p = period(t, { from: '0000-01-01', to: '9999-12-31', label: 'all time' });
      const list = Store.state.tx.filter(x => x.cat === 'pay' && x.to.trim().toLowerCase() === who.toLowerCase() && inP(x, p));
      if (!list.length) return ans(`You haven't paid ${esc(who)} anything ${p.label === 'all time' ? 'yet' : p.label}.`);
      const owe = list.filter(x => x.owed && !x.repaid);
      return ans(`You paid ${esc(who)} ${b(money(sum(list)))} ${p.label === 'all time' ? 'in total' : p.label}, across ${list.length} ${list.length === 1 ? 'payment' : 'payments'}.${owe.length ? '<br>' + esc(who) + ' still owes you ' + b(money(sum(owe))) + '.' : ''}`);
    } },

    // income
    { test: t => has(t, ['income', 'earned', 'made', 'came in', 'got paid', 'money in', 'make']), run: t => {
      const p = period(t);
      const list = Store.state.tx.filter(x => x.type === 'in' && real(x) && inP(x, p));
      return ans(list.length ? `You brought in ${b(money(sum(list)))} ${p.label} (${list.length} ${list.length === 1 ? 'deposit' : 'deposits'}).` : `Nothing came in ${p.label}.`);
    } },

    // how many transactions
    { test: t => has(t, ['how many']) && has(t, ['transactions', 'times', 'purchases', 'things']), run: t => {
      const p = period(t);
      const n = Store.state.tx.filter(x => real(x) && inP(x, p)).length;
      return ans(`You've got ${b(n)} ${n === 1 ? 'transaction' : 'transactions'} ${p.label}.`);
    } },

    // spent (on category / thing / in period)
    { n: 'spent', test: t => has(t, ['spent', 'cost', 'costs', 'how much', 'blew', 'wasted']) || !!findCat(t) || !!noteSearch(t), run: t => {
      const p = period(t);
      const cat = findCat(t);
      if (cat) {
        const r = spentIn(p, cat);
        const all = spentIn(p).total;
        const c = catInfo('out', cat).label;
        if (!r.n) return ans(`You haven't spent anything on ${c} ${p.label}.`);
        return ans(`You spent ${b(money(r.total))} on ${c} ${p.label}${all ? ', ' + Math.round(r.total / all * 100) + '% of your spending' : ''}.`);
      }
      const n = noteSearch(t);
      if (n) {
        const hits = n.hits.filter(x => inP(x, p));
        const word = esc(cap(n.word));
        if (!hits.length) return ans(`Nothing for ${word} ${p.label}. ${p.label !== 'all time' ? 'All time it\'s ' + b(money(sum(n.hits))) + '.' : ''}`);
        return ans(`You spent ${b(money(sum(hits)))} on ${word} ${p.label} (${hits.length} ${hits.length === 1 ? 'time' : 'times'}).`);
      }
      if (has(t, ['spent', 'how much'])) {
        const r = spentIn(p);
        return ans(r.n ? `You spent ${b(money(r.total))} ${p.label} across ${r.n} ${r.n === 1 ? 'transaction' : 'transactions'}.` : `You haven't spent anything ${p.label}. Nice.`,
          r.n ? [{ label: 'Where did it go?', ask: 'Where did my money go ' + p.label }] : [{ label: 'Add a spend', action: 'spend' }]);
      }
      return null;
    } }
  ];

  function forecastAnswer(t) {
    const f = Store.forecast(7);
    const yesNo = t && has(t, ['broke', 'afford', 'enough money', 'run out', 'be ok', 'be okay', 'before payday']);
    if (!Store.state.repeats.length) {
      return ans(`Right now you have ${b(money(f.start))} in Checking. Add your bills and paycheck in Repeats and I can tell you what's coming in the next 7 days.`, [{ label: 'Add a repeat', action: 'new-repeat' }]);
    }
    if (!f.events.length) return ans(`${yesNo ? (f.start < 0 ? 'You\'re already below $0. ' : 'Nope, you\'re good 👍 ') : ''}Nothing coming up in the next 7 days. You'll stay at ${b(money(f.start))}.`);
    const rows = f.events.map(e => `• ${dayLabel(e.date)}: ${esc(e.name)} ${b(money(e.amount, true))}`).join('<br>');
    let tail = `<br><br>You'll have about ${b(money(f.end))} in a week.`;
    if (f.low.bal < 0) tail += `<br>⚠️ Heads up: you'd drop to ${b(money(f.low.bal))} on ${dayLabel(f.low.date)}.`;
    let head = 'Next 7 days:';
    if (yesNo) {
      head = f.low.bal < 0
        ? `Yeah, careful 😬 You'd hit ${b(money(f.low.bal))} on ${dayLabel(f.low.date)}.<br><br>Next 7 days:`
        : `Nope, you're good 👍 The lowest you'll get is ${b(money(f.low.bal))}${f.low.date !== todayISO() ? ' on ' + dayLabel(f.low.date) : ''}.<br><br>Next 7 days:`;
      tail = `<br><br>You'll have about ${b(money(f.end))} in a week.`;
    }
    return ans(`${head}<br>${rows}${tail}`);
  }

  function howTo(t) {
    const H = [
      [['request', 'link', 'pay me back', 'owe me'], 'To request money: Pay Someone, turn on "They\'ll pay me back", tap Pay, then tap Request on the notification. Send the link in a text or DM.'],
      [['lock', 'pin', 'face id', 'faceid', 'fingerprint', 'password'], 'Go to More, then App lock, and set a 4 digit PIN. You can turn on Face ID or fingerprint after.'],
      [['install', 'home screen', 'download', 'app'], 'More, then Install Buckly. On iPhone: Safari, Share, Add to Home Screen.'],
      [['backup', 'back up', 'restore', 'move', 'new phone', 'transfer', 'computer', 'pc'], 'Go to More, then Backup &amp; move. <b>Back up now</b> saves a password-locked file. <b>Move to another device</b> makes a private link (and a QR code) you open on your other phone or PC.'],
      [['buck yourself', 'save', 'savings'], 'Tap Buck Yourself on Home. It moves money from Checking into Family Savings, and hitting goals unlocks new cards.'],
      [['pot', 'pots'], 'Savings tab, then New pot. Give it a name and an optional goal.'],
      [['theme', 'colour', 'color', 'light mode', 'dark mode'], 'More, then Look. Pick Dark, Light or Match device, and an app colour.'],
      [['delete', 'remove', 'undo', 'edit', 'change'], 'Tap any transaction to edit or delete it. Deleting shows an Undo button for a few seconds.'],
      [['repeat', 'bill', 'subscription', 'paycheck'], 'More, then Repeats, then Add a repeat. It adds itself when it\'s due.'],
      [['wrapped'], 'Tap Buckly Wrapped on Home.'],
      [['notification', 'notifications', 'bell', 'alerts'], 'Tap the bell in the top right corner. You can open any notification, mark them all as read, or clear them all.'],
      [['share buckly', 'share the app', 'invite', 'tell my friends', 'tell friends', 'share it'], 'More, then Share Buckly. You get a QR code card, a link to send, and a story image for Instagram or TikTok.'],
      [['receipt', 'photo', 'picture'], 'When you Spend or Pay Someone, tap Add receipt photo.'],
      [['export', 'spreadsheet', 'excel', 'csv'], 'More, then Export to spreadsheet.']
    ];
    for (const [words, a] of H) if (has(t, words)) return ans(a);
    return null;
  }

  // remembers the last thing you asked, so "what about last month?" works
  let ctx = { lastId: null, lastData: null };
  const PERIOD_RE = / (today|yesterday|week|month|year|last|past|all time|ever|so far|january|february|march|april|june|july|august|september|october|november|december|jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec) /;
  // explicit ones like "what about last month" (sure follow up), or short ones like "last month?" (maybe)
  function followUp(t) {
    if (!ctx.lastData) return null;
    const m = /^ (?:ok |okay |and |so )?(?:what about|how about|what bout|how bout|and for|same for|same but|and|what about for) (.+)$/.exec(t);
    let rest = m ? ' ' + m[1] : null, sure = !!m;
    if (!rest && t.trim().split(' ').length <= 3 && (PERIOD_RE.test(t) || findCat(t))) rest = t;
    if (!rest) return null;
    let base = ctx.lastData;
    if (PERIOD_RE.test(rest)) base = base.replace(/ (last|past|this|in) (week|month|year) | (today|yesterday|all time|ever|so far|in total|overall) | (in )?(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec) | (week|month|year) /g, ' ');
    if (findCat(rest)) for (const w of Object.values(CAT_WORDS).flat()) base = base.replace(new RegExp(' (on )?' + w + ' ', 'g'), ' ');
    return { t: (' ' + base.trim() + ' ' + rest.trim() + ' ').replace(/\s+/g, ' '), sure };
  }

  function run(t) {
    for (const it of intents) {
      if (!it.test(t)) continue;
      const r = it.run(t);
      if (r) return { r, it };
    }
    return null;
  }

  function reply(raw) {
    // questions typed in french get turned into words ask buckly knows
    Brain.typed = raw;
    if (I18N.lang() === 'fr' && I18N.fr2en) raw = I18N.fr2en(raw);
    const t = clean(raw);
    if (!t.trim()) return null;
    const f = followUp(t);
    const fu = f && f.sure ? f.t : null;
    // small talk, math, plans and lessons first (unless its clearly a follow up)
    if (!fu) {
      const r0 = Brain.before(t, raw, ctx);
      if (r0) { ctx.lastId = r0.id || null; return r0; }
    }
    const alt = f ? f.t : null;
    const hf = alt ? run(alt) : null;
    const hit = hf || run(t);
    if (hit) {
      const { r, it } = hit;
      if (it.n) { ctx.lastData = hf ? alt : t; r.next = r.next || Brain.NEXT[it.n]; }
      ctx.lastId = null;
      return r;
    }
    if (fu) { const r0 = Brain.before(t, raw, ctx); if (r0) { ctx.lastId = r0.id || null; return r0; } }
    ctx.lastId = null;
    return Brain.fallback(t, CHIPS.map(c => ({ q: c, w: [c.toLowerCase().replace(/[^a-z0-9 ]/g, '')] })));
  }

  // ---------- chat window ----------
  let log = [];
  function bubble(who, html, actions) {
    const acts = (actions || []).map(a => a.href
      ? `<a class="chat-act" href="${a.href}" data-action="close">${a.label}</a>`
      : a.ask ? `<button class="chat-act" data-ask="${esc(a.ask)}">${a.label}</button>`
      : a.legal ? `<button class="chat-act" data-legal="${a.legal}">${a.label}</button>`
      : `<button class="chat-act" data-action="${a.action}">${a.label}</button>`).join('');
    return `<div class="msg ${who}">${who === 'bot' ? '<span class="b-logo" aria-hidden="true">b</span>' : ''}<div class="bub">${html}${acts ? '<div class="chat-acts">' + acts + '</div>' : ''}</div></div>`;
  }

  let chipList = null;
  const chipsHTML = list => list.map(c => `<button data-ask="${esc(c)}">${esc(c)}</button>`).join('');
  function defaultChips() {
    const d = Brain.NEXT.default.slice();
    return [d[0], ...d.slice(1).sort(() => Math.random() - 0.5)].slice(0, 6);
  }
  function hello() {
    const n = esc(String(Store.state.name || '').trim().split(' ')[0]);
    const h = new Date().getHours();
    const tod = h < 5 ? 'Hey night owl' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    return Brain.pick('hello', [
      `${tod}${n ? ' ' + n : ''}! I'm Buckly 💜 Ask me about your money, plan a savings goal, or just say hi.`,
      `Hey${n ? ' ' + n : ''}! I'm Buckly. What do you want to know today?`,
      `Hi${n ? ' ' + n : ''} 👋 I can check your spending, plan your savings, do quick math or explain money stuff. What's up?`
    ]);
  }
  const PLACEHOLDERS = ['Ask me anything...', 'Try "how much did I spend on food?"', 'Try "how long to save $300 at $20 a week"', 'Try "what is compound interest?"', 'Try "tip on $45"'];

  function open(openSheet, onAction) {
    if (!log.length) log.push(bubble('bot', hello()));
    openSheet(`
      <div class="grab"></div>
      <div class="sh"><h2>Ask Buckly</h2><button class="x" data-action="close" aria-label="Close">✕</button></div>
      <div class="chat" id="chat" aria-live="polite">${log.join('')}</div>
      <div class="chat-chips" id="chips">${chipsHTML(chipList || defaultChips())}</div>
      <form class="chat-in" id="chatF" autocomplete="off">
        <input name="q" placeholder="${esc(PLACEHOLDERS[Math.floor(Math.random() * PLACEHOLDERS.length)])}" maxlength="160" enterkeyhint="send" aria-label="Ask Buckly">
        <button type="submit" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button>
      </form>`, root => {
      root.closest('.sheet').classList.add('chat-sheet');
      const chat = root.querySelector('#chat');
      const chipBox = root.querySelector('#chips');
      const scroll = () => { chat.scrollTop = chat.scrollHeight; };
      scroll();
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let finishNow = null;

      // types the answer out word by word, like its thinking
      function reveal(r) {
        r.html = I18N.html(r.html);
        const full = bubble('bot', r.html, r.actions);
        log.push(full);
        if (log.length > 60) log = log.slice(-60);
        const holder = document.createElement('div');
        holder.innerHTML = bubble('bot', '', null);
        const msg = holder.firstChild;
        chat.appendChild(msg);
        const bub = msg.querySelector('.bub');
        const toks = r.html.match(/<[^>]+>|[^<\s]+\s*|\s+/g) || [];
        let i = 0, acc = '', timer = 0;
        const done = () => {
          clearTimeout(timer);
          finishNow = null;
          msg.outerHTML = full;
          if (r.next) { chipList = r.next.concat(defaultChips().filter(c => !r.next.includes(c))).slice(0, 6); chipBox.innerHTML = chipsHTML(chipList); chipBox.scrollLeft = 0; }
          scroll();
        };
        finishNow = done;
        if (calm || toks.length < 4) { done(); return; }
        const per = Math.max(1, Math.ceil(toks.length / 45));
        const step = () => {
          for (let k = 0; k < per && i < toks.length; k++) acc += toks[i++];
          bub.innerHTML = acc;
          scroll();
          if (i < toks.length) timer = setTimeout(step, 22 + Math.random() * 22); else done();
        };
        step();
      }

      function send(q) {
        q = String(q).trim().slice(0, 160);
        if (!q) return;
        if (finishNow) finishNow();
        chat.querySelector('.typing')?.remove();
        const u = bubble('me', esc(q));
        log.push(u);
        chat.insertAdjacentHTML('beforeend', u + '<div class="msg bot typing"><span class="b-logo" aria-hidden="true">b</span><div class="bub"><i></i><i></i><i></i></div></div>');
        scroll();
        const r = reply(q);
        const plain = r ? r.html.replace(/<[^>]+>/g, '').length : 0;
        const wait = calm ? 150 : 380 + Math.min(700, plain * 3) + Math.random() * 250;
        setTimeout(() => {
          chat.querySelector('.typing')?.remove();
          if (r) reveal(r);
        }, wait);
      }
      root.querySelector('#chatF').addEventListener('submit', e => {
        e.preventDefault();
        const inp = e.target.q;
        send(inp.value);
        inp.value = '';
      });
      root.addEventListener('click', e => {
        const a = e.target.closest('[data-ask]');
        if (!a) return;
        send(a.dataset.ask);
        a.blur();
      });
      // phones: when the keyboard opens, fit the chat into the space above it
      // so the title and messages dont get pushed off the top of the screen
      const sh = root.closest('.sheet');
      const vv = window.visualViewport;
      if (vv && !matchMedia('(pointer:fine)').matches) {
        const fit = () => {
          if (!sh.contains(root) || sh.hidden) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); return; }
          const kb = window.innerHeight - vv.height > 120;
          sh.classList.toggle('kb', kb);
          if (kb) {
            sh.style.top = vv.offsetTop + 'px';
            sh.style.height = sh.style.maxHeight = vv.height + 'px';
          } else {
            sh.style.top = sh.style.height = sh.style.maxHeight = '';
          }
          scroll();
        };
        vv.addEventListener('resize', fit);
        vv.addEventListener('scroll', fit);
        root.querySelector('input[name=q]').addEventListener('focus', () => setTimeout(fit, 350));
      }
      // focus the box on pc only (phones would pop the keyboard over the chips)
      if (matchMedia('(pointer:fine)').matches) setTimeout(() => { const i = root.querySelector('input[name=q]'); if (i) i.focus(); }, 80);
    });
  }

  function clear() { log = []; chipList = null; ctx = { lastId: null, lastData: null }; }

  return { open, reply, clear, CHIPS };
})();