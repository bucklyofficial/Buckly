// Buckly - © 2026 Buckly. All rights reserved.
// the friendly side of ask buckly: small talk, money lessons, calculators,
// savings plans and smart "did you mean" answers. all on the device, nothing is sent anywhere

const Brain = (() => {
  // ---------- helpers ----------
  const last = {};
  // pick a random line, never the same one twice in a row
  function pick(key, list) {
    if (list.length === 1) return list[0];
    let i;
    do { i = Math.floor(Math.random() * list.length); } while (i === last[key]);
    last[key] = i;
    return list[i];
  }
  const first = () => esc(String(Store.state.name || '').trim().split(' ')[0]);
  const nm = (chance = 0.35) => (first() && Math.random() < chance ? ', ' + first() : '');
  const kid = () => typeof Family !== 'undefined' && Family.isKid();
  const b = x => '<b>' + x + '</b>';
  const res = (html, actions, next) => ({ html, actions: actions || [], next: next || null });
  const words = t => t.trim().split(' ').filter(Boolean);
  const hasAny = (t, list) => list.some(w => w.includes(' ') ? t.includes(' ' + w + ' ') : words(t).includes(w));

  function avgMonthlySpend() {
    const from = new Date(); from.setDate(from.getDate() - 90);
    const iso = todayISO(from);
    const list = Store.state.tx.filter(x => x.type === 'out' && !MOVES.includes(x.cat) && x.date >= iso);
    if (!list.length) return 0;
    const first = list.reduce((a, x) => (x.date < a ? x.date : a), todayISO());
    const days = Math.max(30, Math.round((new Date(todayISO()) - new Date(first)) / 864e5) + 1);
    return Math.round(list.reduce((a, x) => a + x.amount, 0) / days * 30);
  }

  // reads money like "$1,200", "1.5k", "500 bucks" (returns cents)
  function amountsIn(raw) {
    const out = [];
    const re = /\$?\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?(k|grand|thousand)?\b/gi;
    let m;
    while ((m = re.exec(raw))) {
      let v = parseFloat(m[1].replace(/,/g, ''));
      if (m[2]) v *= 1000;
      out.push({ v: Math.round(v * 100), i: m.index, s: m[0] });
    }
    return out;
  }

  // ---------- safety first ----------
  const CRISIS = /\b(kill myself|killing myself|want to die|wanna die|end my life|suicide|suicidal|hurt myself|self harm|selfharm|cut myself)\b/;
  const RUDE = ['fuck', 'fucking', 'fck', 'shit', 'bitch', 'bastard', 'dick', 'pussy', 'cunt', 'asshole', 'ass', 'slut', 'whore', 'porn', 'sex', 'sexy', 'nude', 'nudes', 'nigger', 'nigga', 'faggot', 'retard', 'stfu', 'wtf'];

  function safety(t, raw) {
    if (CRISIS.test(raw.toLowerCase())) {
      return res(`I'm really sorry you're feeling this way, and I'm glad you said something. You deserve support from a real person right now.<br><br>• In Canada or the US, call or text ${b('988')} any time, day or night<br>• If you're in danger right now, call ${b('911')}<br>• Kids and teens in Canada can text ${b('686868')} (Kids Help Phone)<br><br>Please also tell someone you trust, like a parent, teacher or friend. You don't have to deal with this alone 💜`);
    }
    if (hasAny(t, RUDE)) {
      return res(pick('rude', [
        'Let\'s keep it friendly 🙂 I\'m here to help with your money. What do you want to know?',
        'I\'ll pass on that one. Want to check your spending or savings instead?',
        'Let\'s keep it family friendly here 💜 Ask me anything about your money.'
      ]));
    }
    return null;
  }

  // ---------- calculator ----------
  // safe math, no eval. handles + - * / ^ ( ) and words like "plus" or "times"
  function calc(expr) {
    const s = expr.toLowerCase()
      .replace(/divided by|over/g, '/').replace(/times|multiplied by|\bx\b|×/g, '*').replace(/÷/g, '/')
      .replace(/plus/g, '+').replace(/minus|take away/g, '-').replace(/to the power of|\*\*/g, '^')
      .replace(/[$,\s]/g, '').replace(/[=?]+$/g, '');
    if (!/^[\d.+\-*/^()%]+$/.test(s) || !/\d[+\-*/^%]|\)/.test(s)) return null;
    let i = 0;
    const peek = () => s[i];
    function num() {
      if (peek() === '(') { i++; const v = add(); if (peek() !== ')') throw 0; i++; return v; }
      if (peek() === '-') { i++; return -num(); }
      const m = /^\d*\.?\d+/.exec(s.slice(i));
      if (!m) throw 0;
      i += m[0].length;
      let v = parseFloat(m[0]);
      if (peek() === '%') { i++; v /= 100; }
      return v;
    }
    function pow() { let v = num(); while (peek() === '^') { i++; v = Math.pow(v, num()); } return v; }
    function mul() { let v = pow(); while (peek() === '*' || peek() === '/') { const o = s[i++]; const r = pow(); if (o === '/' && r === 0) throw 1; v = o === '*' ? v * r : v / r; } return v; }
    function add() { let v = mul(); while (peek() === '+' || peek() === '-') { const o = s[i++]; const r = mul(); v = o === '+' ? v + r : v - r; } return v; }
    try {
      const v = add();
      if (i !== s.length || !isFinite(v)) return null;
      return v;
    } catch (e) { return e === 1 ? 'div0' : null; }
  }
  const fmt = v => (Math.round(v * 100) / 100).toLocaleString(I18N.locale(), { maximumFractionDigits: 2 });
  const cash = cents => money(Math.round(cents));

  function maths(t, raw) {
    const low = raw.toLowerCase();
    // 15% of 80
    let m = /(\d+(?:\.\d+)?)\s?(?:%|percent)\s?(?:of|off)\s?\$?(\d[\d,]*(?:\.\d+)?)/.exec(low);
    if (m) {
      const p = parseFloat(m[1]), base = parseFloat(m[2].replace(/,/g, ''));
      const part = base * p / 100;
      if (/off/.test(low.slice(m.index, m.index + m[0].length)) || /\b(sale|discount)\b/.test(low)) {
        return res(`${p}% off ${b(cash(base * 100))} saves you ${b(cash(part * 100))}, so you'd pay ${b(cash((base - part) * 100))}.`);
      }
      return res(`${p}% of ${fmt(base)} is ${b(fmt(part))}.`);
    }
    // tip on 60
    m = /\btip\b.*?\$?(\d[\d,]*(?:\.\d+)?)|\$?(\d[\d,]*(?:\.\d+)?).*?\btip\b/.exec(low);
    if (m) {
      const bill = parseFloat((m[1] || m[2]).replace(/,/g, ''));
      const pm = /(\d+)\s?(?:%|percent)/.exec(low);
      const rows = (pm ? [parseFloat(pm[1])] : [15, 18, 20]).map(p => `• ${p}%: tip ${b(cash(bill * p))}, total ${b(cash(bill * (100 + p)))}`).join('<br>');
      return res(`For a ${b(cash(bill * 100))} bill:<br>${rows}`);
    }
    // split 90 between 3
    m = /split\s?\$?(\d[\d,]*(?:\.\d+)?)\s?(?:dollars|bucks)?\s?(?:between|by|with|among|into|for|ways)?\s?(\d+)/.exec(low);
    if (m) {
      const total = parseFloat(m[1].replace(/,/g, '')), n = parseInt(m[2], 10);
      if (n > 0 && n < 1000) return res(`${b(cash(total * 100))} split ${n} ways is ${b(cash(total * 100 / n))} each.`, [{ label: 'Pay Someone', action: 'pay' }]);
    }
    // plain math like 25*4 or "what is 12 plus 8"
    const ex = low.replace(/^(hey |yo )?(buckly )?(what is|what's|whats|calculate|calc|solve|how much is|work out|can you do)\s*/g, '').replace(/[?!]/g, '').trim();
    const v = calc(ex);
    if (v === 'div0') return res('You can\'t divide by zero. Not even Buckly can do that 😅');
    if (v != null) return res(pick('math', [`That's ${b(fmt(v))}.`, `${b(fmt(v))}.`, `Easy: ${b(fmt(v))}.`, `It comes out to ${b(fmt(v))}.`]));
    return null;
  }

  // ---------- savings plans ----------
  const PER = { day: 1, daily: 1, week: 7, weekly: 7, wk: 7, month: 30.4, monthly: 30.4, paycheck: 14, payday: 14, year: 365 };
  function perIn(low) {
    const m = /(?:a|per|each|every|\/)\s?(day|week|wk|month|paycheck|payday|year)\b|\b(daily|weekly|monthly)\b/.exec(low);
    return m ? (m[1] || m[2]) : null;
  }
  function deadlineDays(low) {
    let m = /in\s(\d+)\s(day|days|week|weeks|month|months|year|years)\b/.exec(low);
    if (m) { const n = +m[1]; const u = m[2][0]; return n * (u === 'd' ? 1 : u === 'w' ? 7 : u === 'm' ? 30.4 : 365); }
    const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    m = /\bby\s(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|christmas|summer|my birthday)\b/.exec(low);
    if (m) {
      const now = new Date();
      let target;
      if (m[1] === 'christmas') target = new Date(now.getFullYear(), 11, 25);
      else if (m[1] === 'summer') target = new Date(now.getFullYear(), 5, 21);
      else if (m[1] === 'my birthday') return null;
      else target = new Date(now.getFullYear(), MONTHS.indexOf(m[1].slice(0, 3)), 1);
      if (target <= now) target.setFullYear(target.getFullYear() + 1);
      return Math.max(1, Math.round((target - now) / 864e5));
    }
    return null;
  }
  function niceTime(days) {
    if (days <= 13) return days + (days === 1 ? ' day' : ' days');
    if (days <= 182) { const w = Math.ceil(days / 7); return w + ' weeks'; }
    if (days <= 730) { const mo = Math.round(days / 30.4 * 10) / 10; return (mo % 1 ? mo.toFixed(1) : mo) + ' months'; }
    return (Math.round(days / 365 * 10) / 10) + ' years';
  }

  function savingsPlan(t, raw) {
    const low = raw.toLowerCase().replace(/,(?=\d{3})/g, '');
    if (!/\bsave|saving|afford|buy|get\b/.test(low)) return null;
    const amts = amountsIn(low);
    const per = perIn(low);
    const dl = deadlineDays(low);
    const pot = [{ label: 'Make a pot for it', action: 'new-pot' }];
    // how long to save 500 at 20 a week
    if (amts.length >= 2 && per && /how long|when|how many|until|till/.test(low)) {
      const goal = Math.max(amts[0].v, amts[1].v), step = Math.min(amts[0].v, amts[1].v);
      if (step <= 0) return null;
      const n = Math.ceil(goal / step);
      const days = Math.round(n * PER[per]);
      const unit = per.replace(/ly$/, '').replace('dai', 'day').replace('wk', 'week');
      const when = new Date(); when.setDate(when.getDate() + days);
      return res(`Saving ${b(cash(step))} a ${unit}, you'll have ${b(cash(goal))} in ${b(niceTime(days))}${niceTime(days).endsWith(unit + 's') ? '' : ` (${n} ${unit}${n === 1 ? '' : 's'})`}, around ${b(when.toLocaleDateString(I18N.locale(), { month: 'long', day: 'numeric', year: when.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }))}.<br><br>${pick('plan', ['Want to make it happen? Make a pot and Buck Yourself every ' + unit + '.', 'Tip: save it right when money comes in, so you don\'t miss it.', 'Stay consistent and you\'ve got this 💪'])}`, pot);
    }
    // how much a week to get 1000 by june
    if (amts.length >= 1 && (dl || /how much/.test(low)) && /how much|need to|should i|have to/.test(low)) {
      const goal = amts[0].v;
      const days = dl || null;
      if (!days) return res(`To save ${b(cash(goal))}:<br>• in 3 months: ${b(cash(goal / 13))} a week<br>• in 6 months: ${b(cash(goal / 26))} a week<br>• in a year: ${b(cash(goal / 52))} a week<br><br>Tell me a date, like "by June" or "in 8 weeks", and I'll make it exact.`, pot);
      const weeks = Math.max(1, days / 7);
      return res(`To have ${b(cash(goal))} in ${b(niceTime(Math.round(days)))}:<br>• ${b(cash(goal / weeks))} a week<br>• ${b(cash(goal / Math.max(1, days / 30.4)))} a month<br>• about ${b(cash(goal / days))} a day`, pot);
    }
    return null;
  }

  // ---------- knowledge ----------
  // w: phrases that trigger it. def: only when they ask what it is (so "my budget" still shows your budget)
  // q: the question shown in "did you mean" buttons. more: what "tell me more" says
  const KB = [
    // greetings + small talk
    { id: 'hi', w: ['hi', 'hey', 'hello', 'yo', 'sup', 'hii', 'heyy', 'hola', 'wassup', 'wsg', 'what is up', 'whats up', 'howdy', 'greetings', 'bonjour'], start: true,
      a: () => {
        const h = new Date().getHours();
        const tod = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
        return res(pick('hi', [`Hey${nm(1)}! What can I help you with today?`, `${tod}${nm(1)}! Ask me anything about your money.`, `Hi${nm(1)} 👋 What's on your mind?`, `Yo${nm(1)}! Want to check your spending, your savings or something else?`]));
      } },
    { id: 'howareyou', w: ['how are you', 'how are you doing', 'how is it going', 'hows it going', 'how you doing', 'you good', 'how is your day', 'hows your day', 'wyd', 'what are you doing'],
      a: () => res(pick('hay', ['Doing great, thanks for asking! Ready to crunch some numbers. How are you?', 'All good over here 😊 Just keeping an eye on your money. How about you?', 'Never better! How\'s your day going?'])) },
    { id: 'imgood', w: ['i am good', 'i am fine', 'i am great', 'i am ok', 'i am okay', 'not bad', 'pretty good', 'doing good', 'doing great'],
      a: () => res(pick('ig', ['Love to hear it! Anything I can help you with?', 'Nice 😊 Want to check how your money\'s doing?', 'Awesome. I\'m here if you need anything.'])) },
    { id: 'sad', w: ['i am sad', 'feel sad', 'feeling down', 'i am stressed', 'stressed', 'stress', 'anxious', 'worried', 'i am broke', 'feel broke', 'bad day', 'overwhelmed'],
      a: () => res(kid()
        ? 'I\'m sorry you\'re feeling that way 💜 Talking to a parent or someone you trust can really help. If it\'s about money, we can look at your savings together, one step at a time.'
        : 'That sounds tough, and money stress is really common 💜 Small steps help: check what\'s coming up this week, pick one thing to cut, and save even a little. And talking to someone you trust always helps.', [], ['Next 7 days', 'Where did my money go?', 'Money tips']) },
    { id: 'thanks', w: ['thank you', 'appreciate', 'appreciate it', 'goat', 'you are the best', 'legend'],
      a: () => res(pick('ty', ['Anytime 💜', 'You got it! Keep bucking yourself 💪', 'Happy to help' + nm() + '!', 'No problem. I\'m always here.'])) },
    { id: 'nice', w: ['cool', 'nice', 'ok', 'okay', 'k', 'kk', 'alright', 'bet', 'got it', 'sounds good', 'perfect', 'great', 'awesome', 'lol', 'lmao', 'haha', 'hahaha', 'wow', 'oh', 'yes', 'yeah', 'yep', 'no', 'nope', 'nah', 'sure'], exact: true,
      a: () => res(pick('nice', ['😊 Anything else?', 'Got it! What else can I help with?', 'Cool cool. I\'m here if you need me.', 'Anything else you want to know?'])) },
    { id: 'bye', w: ['bye', 'goodbye', 'good night', 'goodnight', 'gn', 'see you', 'see ya', 'later', 'cya', 'ttyl', 'peace'],
      a: () => res(pick('bye', ['See you later' + nm(1) + '! 👋', 'Bye! Keep saving 💜', 'Catch you later. Your money\'s in good hands.', 'Goodnight! 🌙'])) },
    { id: 'contact', w: ['contact', 'contact you', 'your email', 'email you', 'email address', 'e-mail', 'support', 'customer service', 'reach you', 'talk to someone', 'talk to a person', 'report a bug', 'found a bug', 'a bug', 'feedback', 'tiktok', 'twitter', 'social media', 'follow you', 'your socials'],
      a: () => res('You can reach the Buckly team here:<br>• Email: <a href="mailto:hellobuckly@gmail.com">hellobuckly@gmail.com</a><br>• TikTok: <a href="https://www.tiktok.com/@bucklyapp" target="_blank" rel="noopener">@bucklyapp</a><br>• X: <a href="https://x.com/BucklyOfficial" target="_blank" rel="noopener">@BucklyOfficial</a><br><br>Found a bug? Tell us what you tapped and what happened, and a screenshot helps a lot.') },
    { id: 'name', w: ['your name', 'who are you', 'what are you', 'introduce yourself'],
      a: () => res(pick('nm', ['I\'m Buckly, your money helper 💜 I can tell you where your money went, help you plan savings, do quick math and explain money stuff.', 'Buckly here! Think of me as your pocket money coach.'])) },
    { id: 'ai', w: ['are you ai', 'are you an ai', 'are you real', 'are you human', 'are you a robot', 'are you a bot', 'chatgpt', 'are you alive', 'can you think'],
      a: () => res('I\'m Buckly\'s built-in helper. I\'m not a person and I\'m not an online AI: I run right on your device, so your questions and your money stay private.') },
    { id: 'myname', w: ['my name', 'who am i', 'my username', 'do you know me', 'do you know my name'],
      a: () => { const p = Profiles.current(); return res(p.name ? `You're ${b(esc(p.name))}${p.username ? ' (@' + esc(p.username) + ')' : ''} 😊 You can change it at the top of More.` : 'I don\'t know your name yet. Add it at the top of More!'); } },
    { id: 'remember', w: ['remember', 'do you remember', 'memory', 'forget'],
      a: () => res('I can see everything you\'ve added to Buckly on this device, so I always know your latest spending and savings. Our chat clears when you close the app, and it never leaves your device.') },
    { id: 'age', w: ['how old are you', 'your age', 'your birthday', 'when were you born'],
      a: () => res('I\'m pretty new! Buckly launched in 2026, so I\'m still a baby in app years 🍼') },
    { id: 'fav', w: ['favorite color', 'favourite color', 'favorite colour', 'favourite colour', 'favorite food', 'favourite food', 'favorite thing', 'what do you like'],
      a: () => res(pick('fav', ['Purple, obviously 💜', 'Watching savings goals get hit. Best feeling ever.', 'Probably the cha-ching sound when you Buck Yourself 😄'])) },
    { id: 'love', w: ['i love you', 'love you', 'luv you', 'you are cute', 'marry me', 'be my friend', 'are we friends'],
      a: () => res(pick('love', ['Aw, thanks 💜 I\'m always here to help with your money.', 'That\'s sweet! I\'m happy to be your money sidekick.', 'You\'re too kind 😊 Now let\'s get that savings goal!'])) },
    { id: 'smart', w: ['you are smart', 'you are cool', 'you are awesome', 'you are amazing', 'good bot', 'you rock', 'love this app', 'love buckly', 'your smart', 'your cool', 'your awesome', 'your the best', 'your amazing'],
      a: () => res(pick('smart', ['Thank you! You\'re pretty smart yourself for keeping track of your money 😎', 'Appreciate it 💜', 'Stop it, you\'ll make me blush 😊'])) },
    { id: 'dumb', w: ['you are dumb', 'you are stupid', 'you suck', 'useless', 'bad bot', 'you are bad', 'you are trash', 'worst', 'your dumb', 'your stupid', 'your bad', 'your useless', 'your trash'],
      a: () => res(pick('dumb', ['Sorry I missed that one 😅 Try asking a different way and I\'ll do my best.', 'I\'m still learning! Try one of the questions below.', 'My bad. Tell me what you were looking for and I\'ll try again.']), [], ['What can you do?']) },
    { id: 'joke', w: ['joke', 'jokes', 'make me laugh', 'say something funny', 'funny', 'tell me something funny'], q: 'Tell me a joke',
      a: () => res(pick('joke', [
        'Why did the dollar break up with the penny? It found someone with more cents 💸',
        'Why don\'t piggy banks ever get sick? They\'re always in good shape... round 🐷',
        'What do you call a sleeping dinosaur with money? A bronto-saver 🦕',
        'I told my wallet a joke. It didn\'t laugh. It\'s been feeling empty lately 😅',
        'Why was the math book stressed? It had too many problems. Your budget doesn\'t have to 📚',
        'What\'s a cash register\'s favorite game? Ka-ching-o 🎰',
        'Why did the banana go to the bank? To split its money 🍌',
        'How do you make a dollar disappear? Leave it in your pocket near a mall 🛍️'
      ]), [], ['Another one', 'Fun money fact']) },
    { id: 'fact', w: ['fun fact', 'money fact', 'fact', 'facts', 'did you know', 'something interesting', 'teach me something'], q: 'Fun money fact',
      a: () => res(pick('fact', [
        'Canada\'s $1 coin is called the loonie because of the loon on it, and the $2 coin is the toonie 🇨🇦',
        'The first coins were made about 2,600 years ago in Lydia, which is in Turkey today.',
        'Canadian bills are made of plastic (polymer), so they can even survive a trip through the washing machine.',
        'If you save $5 a day, that\'s over $1,800 in a year.',
        'The word "salary" comes from the Latin word for salt. Salt used to be super valuable!',
        'Paper money was first used in China over 1,000 years ago.',
        'Compound interest means your savings can earn money on the money they already earned. Ask me "what is compound interest" to see how it works.',
        'Canada stopped making pennies in 2012. Cash prices get rounded to the nearest 5 cents.'
      ]), [], ['Another fact', 'Tell me a joke']) },
    { id: 'another', w: ['another one', 'another', 'one more', 'again', 'another joke', 'another fact', 'more jokes'],
      a: (t, ctx) => go(/tip/.test(t) || (ctx.lastId === 'tips' && !/joke|fact/.test(t)) ? 'tips' : /fact/.test(t) || (ctx.lastId === 'fact' && !/joke/.test(t)) ? 'fact' : 'joke') },
    { id: 'invite', w: ['invite friends', 'invite my friends', 'share buckly', 'share the app', 'share this app', 'tell my friends', 'invite someone', 'refer a friend', 'referral'], q: 'How do I share Buckly?',
      a: () => res('Love that 💜 Go to More, then Share Buckly. You get a QR code card your friends can scan, a link to send, and a story image for Instagram, TikTok or Snapchat.', [{ label: 'Share Buckly', action: 'invite' }]) },
    { id: 'bored', w: ['i am bored', 'bored', 'nothing to do'],
      a: () => res(pick('bored', ['Want a challenge? Try a no-spend day today and Buck Yourself what you would have spent 💪', 'Let\'s make it fun: ask me for a money fact or a joke!', 'Perfect time to set a savings goal. What are you saving for?']), [], ['Fun money fact', 'Tell me a joke', 'Money tips']) },
    { id: 'time', w: ['what time is it', 'the time', 'what is the time', 'what day is it', 'what is the date', 'todays date', 'what is today'],
      a: () => { const d = new Date(); return res(`It's ${b(d.toLocaleTimeString(I18N.locale(), { hour: 'numeric', minute: '2-digit' }))} on ${b(d.toLocaleDateString(I18N.locale(), { weekday: 'long', month: 'long', day: 'numeric' }))}.`); } },
    { id: 'weather', w: ['weather', 'temperature', 'is it cold', 'is it hot', 'will it rain'],
      a: () => res('I can\'t check the weather since I stay offline to keep your stuff private. But I can tell you if your wallet is looking sunny ☀️', [], ['Spent this month']) },
    { id: 'robux', w: ['robux', 'vbucks', 'v bucks', 'skins', 'game pass', 'battle pass', 'gift card'],
      a: () => res('Saving for something in a game? Nice 🎮 Tell me the price and how much you can save, like "how long to save $25 at $5 a week", and I\'ll plan it. Making a pot for it helps too!', [{ label: 'Make a pot', action: 'new-pot' }]) },
    { id: 'homework', w: ['homework', 'essay', 'school work', 'test answers', 'study'],
      a: () => res('I can\'t do your homework 😄 but I can do quick math! Try something like "what is 15% of 80" or "248 / 4".') },

    // money lessons
    { id: 'budget', def: true, w: ['budget', 'budgeting', 'a budget'], q: 'What is a budget?',
      a: () => res('A budget is a plan for your money: how much comes in, and how much you\'ll let yourself spend on each thing. It helps you spend on purpose instead of wondering where it all went.', [{ label: 'Set a budget', action: 'set-budget' }], ['What is the 50/30/20 rule?', 'Money tips']),
      more: 'Easy way to start: look at what you spent last month, pick a number a bit lower, and set it as your monthly budget in Buckly. I\'ll warn you at 80% and if you go over.' },
    { id: '503020', w: ['50 30 20', '503020', '50/30/20', 'fifty thirty twenty'], q: 'What is the 50/30/20 rule?',
      a: () => { const inc = monthlyIncome(); return res(`It's a simple way to split your money:<br>• ${b('50%')} needs (rent, food, bills)<br>• ${b('30%')} wants (fun, eating out, games)<br>• ${b('20%')} savings${inc ? `<br><br>Based on what came in over the last month (${cash(inc)}), that's about ${b(cash(inc * .5))} needs, ${b(cash(inc * .3))} wants and ${b(cash(inc * .2))} savings.` : ''}`, [], ['Needs vs wants', 'How can I save more?']); } },
    { id: 'needs', w: ['needs vs wants', 'needs and wants', 'need or want', 'need vs want', 'is it a need', 'wants vs needs'], q: 'Needs vs wants',
      a: () => res('A ' + b('need') + ' is something you really have to have, like food, a place to live or getting to school or work. A ' + b('want') + ' is nice to have, like new shoes when yours still fit, snacks or a game.<br><br>Quick test before you buy: "Would I still want this in a week?" If not, it\'s probably a want.') },
    { id: 'emergency', def: false, w: ['emergency fund', 'rainy day fund', 'emergency savings', 'rainy day'], q: 'What is an emergency fund?',
      a: () => { const m = avgMonthlySpend(); const sav = Store.state.savings; return res(`An emergency fund is money you keep just for surprises, like a broken phone or car repair, so you don't have to borrow.${kid() ? '' : ' A common goal is 3 to 6 months of spending.'}${m && !kid() ? `<br><br>You spend about ${b(cash(m))} a month, so 3 months is about ${b(cash(m * 3))}. You have ${b(cash(sav))} in Family Savings${sav >= m * 3 ? ', you\'re covered 🙌' : ', about ' + (Math.round(sav / m * 10) / 10) + ' months'}.` : ''}`, [{ label: 'Buck Yourself', action: 'buck' }]); } },
    { id: 'compound', w: ['compound interest', 'compounding', 'compound'], q: 'What is compound interest?',
      a: () => { let v = 1000; for (let i = 0; i < 10; i++) v *= 1.05; return res(`Compound interest is when you earn interest on your interest too, so your money snowballs ⛄<br><br>Example: ${b(cash(100000))} earning 5% a year turns into about ${b(cash(v * 100))} after 10 years, without adding a cent. Starting early is the secret.`); } },
    { id: 'interest', def: true, w: ['interest', 'interest rate', 'apr'], q: 'What is interest?',
      a: () => res('Interest is what money costs, or what it earns. When you ' + b('borrow') + ', you pay extra back (interest). When you ' + b('save') + ' in a bank account, the bank pays you a little extra.', [], ['What is compound interest?']) },
    { id: 'credit', w: ['credit score', 'credit rating', 'credit history', 'build credit'], q: 'What is a credit score?',
      a: () => res('A credit score is a number that shows lenders how well you pay back money you borrow. In Canada it goes from 300 to 900. Paying bills on time and keeping credit card balances low helps it go up.') },
    { id: 'creditcard', def: true, always: ['debit vs credit', 'credit vs debit', 'credit or debit', 'debit or credit'], w: ['credit card', 'credit cards', 'debit card', 'credit', 'debit'], q: 'Credit card vs debit card',
      a: () => res(`${b('Debit')} uses your own money right from your bank account. ${b('Credit')} is borrowing: the bank pays now and you pay them back later. Pay the full balance every month and you pay no interest. If you don't, credit card interest is usually around 20% a year, which adds up fast.`) },
    { id: 'debt', def: true, w: ['debt', 'loan', 'loans', 'borrow money', 'pay off debt'], q: 'How do I pay off debt?',
      a: () => res('Two popular ways to pay off debt:<br>• ' + b('Avalanche') + ': pay extra on the one with the highest interest first. Saves the most money.<br>• ' + b('Snowball') + ': pay off the smallest one first. Quick wins keep you going.<br><br>Either way: pay at least the minimum on everything, and never miss a payment.') },
    { id: 'invest', w: ['invest', 'investing', 'stocks', 'stock market', 'shares', 'etf', 'index fund', 'tfsa', 'rrsp'], q: 'What is investing?',
      a: () => res('Investing means putting money into things like stocks or funds that can grow over time. It can go up or down, so it\'s usually for money you won\'t need for years. In Canada, accounts like a ' + b('TFSA') + ' let your money grow tax free.<br><br>I can\'t give investment advice, but a trusted adult or a financial advisor can help you get started.') },
    { id: 'crypto', w: ['crypto', 'bitcoin', 'ethereum', 'nft', 'dogecoin'], q: 'What is crypto?',
      a: () => res('Crypto, like Bitcoin, is digital money that isn\'t run by a bank or government. Prices can jump up or crash really fast, so it\'s very risky. Never put in money you can\'t afford to lose, and watch out for scams promising "guaranteed" profits.') },
    { id: 'inflation', w: ['inflation', 'prices going up', 'why is everything expensive', 'cost of living'], q: 'What is inflation?',
      a: () => res('Inflation is when prices slowly go up over time, so the same money buys a little less. That\'s why a candy bar costs more now than when your parents were kids. Saving and investing help your money keep up.') },
    { id: 'tax', def: true, w: ['tax', 'taxes', 'sales tax', 'gst', 'hst', 'pst', 'income tax'], q: 'How do taxes work?',
      a: () => res('Taxes pay for things everyone shares, like roads, schools and hospitals. In Canada you see ' + b('sales tax') + ' (GST, plus PST or HST depending on the province) added at checkout, and ' + b('income tax') + ' comes off your paycheck before you get it.') },
    { id: 'gross', w: ['gross vs net', 'net pay', 'gross pay', 'take home pay', 'why is my paycheck smaller'], q: 'Gross vs net pay',
      a: () => res(b('Gross') + ' pay is what you earn before anything comes off. ' + b('Net') + ' pay is what actually lands in your account after taxes and deductions. Budget with your net pay.') },
    { id: 'bank', def: true, w: ['bank', 'banks', 'bank account', 'savings account', 'chequing'], q: 'What does a bank do?',
      a: () => res('A bank keeps your money safe, lets you pay for things with a card, and can pay you interest on savings. It also lends money to people for things like houses and cars. Buckly isn\'t a bank: it helps you track and plan the money you have.') },
    { id: 'mortgage', w: ['mortgage', 'buy a house', 'down payment', 'rent or buy'], q: 'What is a mortgage?',
      a: () => res('A mortgage is a big loan to buy a home, usually paid back over 25 years. You put some money down first (the down payment), and pay the rest monthly with interest.') },
    { id: 'tips', w: ['money tips', 'saving tips', 'tips', 'tip me', 'advice', 'how can i save more', 'how do i save more', 'how to save money', 'how do i save money', 'how can i save money', 'save more', 'help me save', 'spend less', 'stop spending'], q: 'Money tips',
      a: () => res(pick('tips', [
        'Pay yourself first: the moment money comes in, Buck Yourself a set amount before you spend anything 💪',
        'Try the 24 hour rule: wait a day before buying anything that isn\'t a need. Most of the time you won\'t want it anymore.',
        'Check your subscriptions. Cancel the ones you haven\'t used this month and save that money instead.',
        'Make a pot for each thing you\'re saving for. Seeing it fill up makes it way easier to stick with.',
        'Try a no-spend day once a week. Small wins add up fast.',
        'Bring snacks and a water bottle when you go out. It saves more than you think.',
        'Round up: when you spend $4.30, save the 70 cents. It adds up over a month.',
        'Set a monthly budget in Buckly. I\'ll warn you at 80% so you never go over by surprise.'
      ]), [], ['Another tip', 'Where did my money go?']) },
    { id: 'anothertip', w: ['another tip', 'more tips', 'one more tip'], a: () => go('tips') },
    { id: 'impulse', w: ['impulse', 'impulse buying', 'impulse buy', 'cant stop buying', 'shopping addiction', 'buy too much'], q: 'How do I stop impulse buying?',
      a: () => res('A few things that really help:<br>• wait 24 hours before buying<br>• delete saved cards from shopping apps<br>• unfollow stores that tempt you<br>• put the price into a savings pot instead and watch it grow') },
    { id: 'allowance', w: ['more allowance', 'raise my allowance', 'bigger allowance', 'higher allowance', 'how much allowance', 'pocket money', 'ask for allowance'], q: 'How do I get more allowance?',
      a: () => res(kid()
        ? 'Show your parent you\'re responsible: finish your chores, save some of what you get, and ask nicely with a plan, like "If I do two extra chores a week, could I get $5 more?" 😊'
        : 'A common idea is about $1 a week for each year of age, but every family is different. With Kid mode in Buckly you can set allowance, chores and a savings match.', kid() ? [] : [{ label: 'Kid mode', action: 'kids' }]) },
    { id: 'earn', w: ['side hustle', 'how can i make money', 'how do i make money', 'how to make money', 'ways to make money', 'make more money', 'earn money', 'earn more', 'how can i earn', 'job ideas', 'how can i get money'], q: 'How can I earn money?',
      a: () => res(kid()
        ? 'Some ideas (always check with a parent first):<br>• extra chores at home<br>• walking a neighbour\'s dog<br>• shovelling snow or raking leaves<br>• selling old toys or games you don\'t use<br>• lemonade or bake sale'
        : 'Some ideas:<br>• sell things you don\'t use anymore<br>• pick up extra shifts or freelance work<br>• pet sitting, tutoring or yard work<br>• turn a hobby into small gigs<br><br>Then Buck Yourself part of every extra dollar 💪') },
    { id: 'whysave', w: ['why save', 'why should i save', 'point of saving', 'is saving important'], q: 'Why should I save?',
      a: () => res('Saving gives you choices. It covers surprises without stress, gets you the big things you want without borrowing, and with compound interest, your money can even grow on its own 🌱') },
    { id: 'learn', w: ['learn', 'learning', 'lessons', 'lesson', 'course', 'courses', 'quiz', 'quizzes', 'study', 'teach me money', 'teach me about money', 'money class', 'financial literacy', 'learn about money'], q: 'Where can I learn about money?',
      a: () => { const U = Learn.U, t = Learn.totals(); return res(U(`Buckly Learn has ${Learn.courses.length} courses and ${t.of} short lessons with quizzes: banking, saving, interest, credit scores, loans, smart buying, taxes, investing, TFSA and RRSP, scams and more. ${t.n ? `You've done ${t.n} so far 💪` : 'Start with any course you like!'}`, `Buckly Apprendre a ${Learn.courses.length} cours et ${t.of} petites leçons avec des quiz : banques, épargne, intérêt, cote de crédit, prêts, achats intelligents, impôts, placements, CELI et REER, arnaques et plus. ${t.n ? `Tu en as fait ${t.n} jusqu'ici 💪` : 'Commence par le cours de ton choix!'}`), [{ label: U('Open Learn', 'Ouvrir Apprendre'), href: '#learn' }]); } },
  ];
  const byId = id => KB.find(x => x.id === id);
  const go = id => { const r = byId(id).a(); r.id = id; return r; };

  function monthlyIncome() {
    const from = new Date(); from.setDate(from.getDate() - 30);
    return Store.state.tx.filter(x => x.type === 'in' && !MOVES.includes(x.cat) && x.date >= todayISO(from)).reduce((a, x) => a + x.amount, 0);
  }

  const DEF = / (what is|what are|what does|whats|explain|define|meaning of|tell me about|teach me|how does|how do .* work|learn about|what s) /;

  function matchKB(t, ctx) {
    const isDef = DEF.test(t) && !/ (my|mine|i|me|am i|do i|did i) /.test(t);
    const toks = words(t);
    for (const x of KB) {
      if (x.exact) { if (toks.length <= 3 && x.w.some(w => t.trim() === w || t.trim() === w + ' thank you')) return x; continue; }
      if (x.start) { if (x.w.some(w => new RegExp('^ ' + w + '( |$)').test(t)) && toks.length <= 4) return x; continue; }
      if (x.always && x.always.some(w => t.includes(' ' + w + ' '))) return x;
      if (x.def && !isDef) continue;
      if (x.w.some(w => w.includes(' ') ? t.includes(' ' + w + ' ') : toks.includes(w))) return x;
    }
    return null;
  }

  // ---------- main ----------
  // runs before the money answers. returns an answer, or null to let ask.js handle it
  function before(t, raw, ctx) {
    const s = safety(t, raw);
    if (s) return s;
    // "tell me more" / "why" about the last lesson
    if (/^ (tell me more|more|why|how come|explain|explain more|go on|and then|what else|example|give me an example|really|how) $/.test(t)) {
      const x = ctx.lastId && byId(ctx.lastId);
      if (x && x.more) return res(x.more);
      if (x && x.q) return res(pick('more0', ['That\'s the main idea! Want a money tip to go with it?', 'That\'s pretty much it. Anything else you\'re curious about?']), [], ['Money tips', 'Fun money fact']);
      return res(pick('more1', ['Tell me a bit more about what you want to know and I\'ll do my best 😊', 'Sure! What part do you want to know more about?']), [], ['What can you do?']);
    }
    const p = savingsPlan(t, raw);
    if (p) return p;
    const m = maths(t, raw);
    if (m) return m;
    // "what is a tfsa" etc: answer from the Learn words list
    const asks = typeof Learn !== 'undefined' && (DEF.test(t) || words(t).length <= 3) && !/ (my|mine|i|me|am i|do i|did i) /.test(t);
    const d = asks ? Learn.define(t, api.typed || raw) : null;
    const word = d ? res(`<b>${esc(d.term)}</b>${Learn.U(':', '\u00a0:')} ${d.def}`, [{ label: Learn.U('Learn more in Learn', 'En apprendre plus'), href: d.href || '#learn' }]) : null;
    if (word && d.acr) return word;
    const k = matchKB(t, ctx);
    if (k) { const r = k.a(t, ctx); r.id = r.id || k.id; if (!r.next && k.next) r.next = k.next; return r; }
    return word;
  }

  // when nothing matched: guess what they meant
  const STOPW = new Set('who what where when why how the and you your are is this that for with can could does did about tell me my mine i am was were will would should have has had not but from they them their there here its it'.split(' '));
  function suggest(t, extra) {
    const toks = words(t).filter(w => w.length >= 3 && !STOPW.has(w));
    const pool = KB.filter(x => x.q).map(x => ({ q: x.q, w: x.w })).concat(extra || []);
    const scored = pool.map(x => {
      const ww = x.w.join(' ').split(' ').concat(x.q.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' '));
      let sc = 0;
      for (const a of toks) if (ww.some(w => w.length >= 3 && (w === a || (a.length >= 5 && w.startsWith(a.slice(0, 4)))))) sc++;
      return { q: x.q, sc };
    }).filter(x => x.sc > 0).sort((a, c) => c.sc - a.sc);
    const seen = new Set();
    return scored.filter(x => !seen.has(x.q) && seen.add(x.q)).slice(0, 3).map(x => x.q);
  }

  function fallback(t, extra) {
    const guesses = suggest(t, extra);
    const isQ = / (who|what|where|when|why|which|is|are|can|could|will|does|do) /.test(t.slice(0, 12)) || /\?/.test(t);
    if (guesses.length) {
      return res(pick('fbg', ['Hmm, I\'m not 100% sure what you mean. Did you mean one of these?', 'I want to get this right' + nm() + '. Were you asking about one of these?', 'Not sure I caught that 🤔 Maybe one of these?']), guesses.map(q => ({ label: q, ask: q })));
    }
    if (isQ) {
      return res(pick('fbq', [
        'That one\'s outside what I know 😅 I\'m all about money: your spending, saving, bills, plus quick math and money tips.',
        'Good question, but I stick to money stuff. Try asking about your spending, your savings or a money tip!',
        'I don\'t know that one, sorry! I\'m best at money questions, like "how much did I spend on food" or "how long to save $200 at $20 a week".'
      ]), [], ['What can you do?', 'Money tips']);
    }
    return res(pick('fb', ['I didn\'t quite catch that. Could you say it another way?', 'Hmm, not sure what you mean 🤔 Try asking it a different way, or tap a question below.', 'Sorry, I\'m not following. Try one of the questions below!']), [], ['What can you do?']);
  }

  // follow up buttons after an answer
  const NEXT = {
    spent: ['Where did my money go?', 'Biggest spend', 'Money tips'],
    where: ['Biggest spend', 'Spent last month', 'How can I save more?'],
    savings: ['How long to save $500 at $25 a week', 'Why should I save?', 'Money tips'],
    forecast: ['Next bill', 'Spent this month', 'Money tips'],
    default: ['Spent this month', 'Savings goal', 'Money tips', 'Tell me a joke', 'Next 7 days', 'What is compound interest?', 'Who owes me?', 'Fun money fact']
  };

  const api = { before, fallback, pick, NEXT, calc, KB, typed: '' };
  return api;
})();