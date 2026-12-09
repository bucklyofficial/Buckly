// Buckly - © 2026 Buckly. All rights reserved.
// Learn: courses on banking, saving, interest, credit, loans, buying, investing and more.
// lessons live in learn-data.js (english + french side by side), progress is saved per profile

const Learn = (() => {
  const COURSES = [];
  const WORDS = [];
  const LV = { 1: ['Starter', 'Débutant'], 2: ['Everyday', 'Au quotidien'], 3: ['Grown-up', 'Adulte'] };
  const LVD = { 1: ['Great for kids and anyone starting out', 'Parfait pour les jeunes et ceux qui commencent'], 2: ['For teens and adults', 'Pour les ados et les adultes'], 3: ['Big money topics for adults', 'Les grands sujets d\'argent pour adultes'] };

  // ---------- language ----------
  const fr = () => typeof I18N !== 'undefined' && I18N.lang() === 'fr';
  // french numbers and symbols shouldn't break onto a new line: 1 000 $ · 20 %
  const nb = s => s.replace(/(\d) (\d{3})(?!\d)/g, '$1 $2').replace(/(\d) (\d{3})(?!\d)/g, '$1 $2').replace(/(\d) (\$|%)/g, '$1 $2').replace(/ ([?!:;»])/g, ' $1').replace(/« /g, '« ');
  const tx = a => (Array.isArray(a) ? (fr() ? nb(a[1]) : a[0]) : a);
  const U = (en, f) => (fr() ? nb(f) : en);
  const RAW = h => '<!--raw-->' + h + '<!--/raw-->';
  const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // ---------- data ----------
  function add(c) {
    c.lessons.forEach((l, i) => { l.course = c; l.i = i; });
    COURSES.push(c);
  }
  function gloss(list) { list.forEach(w => WORDS.push(w)); WORDS.sort((a, b) => tx([a[0], a[2]]).localeCompare(tx([b[0], b[2]]), I18N.locale())); }
  const all = () => COURSES.flatMap(c => c.lessons);
  const course = id => COURSES.find(c => c.id === id);
  const lesson = id => all().find(l => l.id === id);

  // ---------- progress ----------
  const st = () => {
    const s = Store.state.learn;
    return s && typeof s === 'object' && s.done ? s : { done: {}, last: '' };
  };
  const done = id => Object.prototype.hasOwnProperty.call(st().done, id);
  const courseDone = c => c.lessons.filter(l => done(l.id)).length;
  const kid = () => !!Store.state.kid;
  function save(l, score) {
    const s = st();
    const d = { ...s.done };
    const first = !(l.id in d);
    d[l.id] = Math.max(score, first ? 0 : d[l.id]);
    Store.set('learn', { done: d, last: l.id });
    if (!first) return;
    // kids: counts toward the Money smart badge
    if (kid()) {
      const k = Store.state.kid;
      k.lessons = Array.isArray(k.lessons) ? k.lessons : [];
      if (!k.lessons.includes('ln:' + l.id)) { k.lessons.push('ln:' + l.id); Store.set('kid', k); }
    }
    const c = l.course;
    if (courseDone(c) === c.lessons.length) {
      const msg = U(`You finished ${c.t[0]} 🎓`, `Tu as terminé ${c.t[1]} 🎓`);
      setTimeout(() => { App.notify(msg); App.cheer('goal'); }, 300);
      if (typeof Inbox !== 'undefined') Inbox.add(msg, { kind: 'goal', key: 'learn:' + c.id, go: { a: 'learn' } });
    }
  }
  function nextUp() {
    const s = st();
    const last = s.last && lesson(s.last);
    const order = (kid() ? [...COURSES].sort((a, b) => a.lvl - b.lvl) : COURSES).flatMap(c => c.lessons);
    if (last) {
      const rest = last.course.lessons.find(l => !done(l.id));
      if (rest) return rest;
    }
    return order.find(l => !done(l.id)) || null;
  }

  // ---------- small pieces ----------
  const CH = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 6 6 6-6 6"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m15 6-6 6 6 6"/></svg>';
  const OK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  const totals = () => {
    const ls = all();
    const n = ls.filter(l => done(l.id)).length;
    const cs = COURSES.filter(c => courseDone(c) === c.lessons.length).length;
    const sc = Object.values(st().done);
    return { n, of: ls.length, cs, avg: sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : 0 };
  };
  const mins = c => c.lessons.reduce((a, l) => a + l.m, 0);
  const lvTag = lvl => `<span class="ln-lv lv${lvl}">${tx(LV[lvl])}</span>`;
  const back = (href, label) => `<a class="ln-back" href="${href}">${BACK}<span>${label}</span></a>`;

  // ---------- hub ----------
  const ui = { lvl: null, q: '' };
  function hub() {
    if (ui.lvl == null) ui.lvl = kid() ? 1 : 0;
    const t = totals();
    const nx = nextUp();
    const p = pct(t.n, t.of);
    return `
      <div class="ln ln-hub">
        ${back('#more', U('More', 'Plus'))}
        <header class="ln-hero">
          <div class="ln-hero-t">
            <span class="ln-kick">${U('Buckly Learn', 'Buckly Apprendre')}</span>
            <h1>${U('Learn money', 'Apprends l\'argent')}</h1>
            <p>${U(`${COURSES.length} courses and ${t.of} bite-size lessons on banking, saving, interest, credit, loans, buying, investing and more. Made for Canada, for kids and grown-ups.`, `${COURSES.length} cours et ${t.of} petites leçons sur les banques, l'épargne, l'intérêt, le crédit, les prêts, les achats, les placements et plus. Fait pour le Canada, pour les jeunes et les adultes.`)}</p>
          </div>
          <div class="ln-ring" style="--p:${p}" role="img" aria-label="${U(`${p}% done`, `${p} % terminé`)}"><b>${p}%</b><span>${U('done', 'terminé')}</span></div>
        </header>
        <div class="ln-stats">
          <div><b>${t.n}</b><span>${U('lessons done', 'leçons terminées')}</span></div>
          <div><b>${t.cs}</b><span>${U('courses finished', 'cours terminés')}</span></div>
          <div><b>${t.n ? t.avg + '%' : '–'}</b><span>${U('quiz average', 'moyenne aux quiz')}</span></div>
        </div>
        ${nx ? `<a class="ln-cont" href="#learn/l/${nx.id}" style="--lc:${nx.course.c}">
          <span class="ln-ci" aria-hidden="true">${nx.course.icon}</span>
          <div><small>${t.n ? U('Continue', 'Continuer') : U('Start here', 'Commence ici')}</small><b>${tx(nx.t)}</b><span>${tx(nx.course.t)} · ${U(`lesson ${nx.i + 1} of ${nx.course.lessons.length}`, `leçon ${nx.i + 1} sur ${nx.course.lessons.length}`)} · ${nx.m} min</span></div>${CH}</a>`
        : `<div class="ln-cont ln-all"><span class="ln-ci" aria-hidden="true">🎓</span><div><small>${U('Amazing', 'Incroyable')}</small><b>${U('You finished every lesson!', 'Tu as terminé toutes les leçons!')}</b><span>${U('Retake any quiz to keep it fresh.', 'Refais un quiz quand tu veux pour garder ça frais.')}</span></div></div>`}
        <div class="ln-tools">
          <label class="ln-search"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>
            <input id="lnSearch" type="search" autocomplete="off" value="${esc(ui.q)}" placeholder="${U('Search lessons and words, like “TFSA”', 'Cherche des leçons et des mots, comme « CELI »')}" aria-label="${U('Search Learn', 'Chercher dans Apprendre')}"></label>
          <div class="ln-chips" role="radiogroup" aria-label="${U('Level', 'Niveau')}">
            ${[[0, ['All', 'Tout']], [1, LV[1]], [2, LV[2]], [3, LV[3]]].map(([v, l]) => `<button type="button" role="radio" aria-checked="${ui.lvl === v}" class="${ui.lvl === v ? 'on' : ''}" data-ln="lvl" data-v="${v}">${tx(l)}</button>`).join('')}
          </div>
        </div>
        <div id="lnRes">${results()}</div>
        <p class="ln-note">${U('Numbers are for Canada and current for 2026. Limits and rates change, so check canada.ca before big decisions. This is general learning, not financial advice.', 'Les chiffres sont pour le Canada et à jour pour 2026. Les plafonds et les taux changent, alors vérifie sur canada.ca avant une grosse décision. Ce sont des notions générales, pas des conseils financiers.')}</p>
      </div>`;
  }
  function card(c) {
    const d = courseDone(c), n = c.lessons.length;
    return `<a class="ln-card" href="#learn/c/${c.id}" style="--lc:${c.c}">
      <div class="ln-card-top"><span class="ln-ic" aria-hidden="true">${c.icon}</span>${d === n ? `<span class="ln-done">${OK}${U('Done', 'Fini')}</span>` : lvTag(c.lvl)}</div>
      <b>${tx(c.t)}</b><p>${tx(c.d)}</p>
      <div class="ln-bar" aria-hidden="true"><i style="width:${pct(d, n)}%"></i></div>
      <small>${U(`${d} of ${n} lessons`, `${d} sur ${n} leçons`)} · ${mins(c)} min</small></a>`;
  }
  function results() {
    const q = fold(ui.q.trim());
    if (q) {
      const ls = all().filter(l => fold(tx(l.t)).includes(q) || fold(tx(l.course.t)).includes(q) || l.b.some(b => b[0] !== 'tool' && typeof b[1] === 'string' && fold(tx([b[1], b[2]])).includes(q)));
      const ws = WORDS.filter(w => fold(w[0]).includes(q) || fold(w[2]).includes(q) || fold(tx([w[1], w[3]])).includes(q));
      if (!ls.length && !ws.length) return `<div class="ln-empty">${U('Nothing found. Try another word, like “interest” or “budget”.', 'Rien trouvé. Essaie un autre mot, comme « intérêt » ou « budget ».')}</div>`;
      return `${ls.length ? `<h2 class="ln-h">${U('Lessons', 'Leçons')}</h2><div class="ln-list">${ls.slice(0, 20).map(l => lessonRow(l)).join('')}</div>` : ''}
        ${ws.length ? `<h2 class="ln-h">${U('Words to know', 'Mots à connaître')}</h2><dl class="ln-words">${ws.slice(0, 20).map(wordItem).join('')}</dl>` : ''}`;
    }
    const groups = ui.lvl ? [ui.lvl] : [1, 2, 3];
    return groups.map(g => `
      <section class="ln-sec"><h2 class="ln-h">${tx(LV[g])} <small>${tx(LVD[g])}</small></h2>
        <div class="ln-grid">${COURSES.filter(c => c.lvl === g).map(card).join('')}</div></section>`).join('') + `
      <a class="ln-card ln-wcard" href="#learn/words"><div class="ln-card-top"><span class="ln-ic" aria-hidden="true">📖</span></div><b>${U('Words to know', 'Mots à connaître')}</b><p>${U(`${WORDS.length} money words explained simply, from APR to warranty.`, `${WORDS.length} mots d'argent expliqués simplement, de « action » à « TAP ».`)}</p></a>`;
  }
  function lessonRow(l, inCourse) {
    const d = done(l.id);
    return `<a class="ln-row ${d ? 'is-done' : ''}" href="#learn/l/${l.id}">
      <span class="ln-n" aria-hidden="true">${d ? OK : l.i + 1}</span>
      <div><b>${tx(l.t)}</b><small>${inCourse ? '' : tx(l.course.t) + ' · '}${l.m} min${d ? ' · ' + U('Quiz', 'Quiz') + ' ' + st().done[l.id] + '%' : ''}</small></div>${CH}</a>`;
  }
  const wordItem = w => `<div><dt>${esc(tx([w[0], w[2]]))}</dt><dd>${tx([w[1], w[3]])}</dd></div>`;

  // ---------- course ----------
  function coursePage(c) {
    const d = courseDone(c), n = c.lessons.length;
    const nx = c.lessons.find(l => !done(l.id)) || c.lessons[0];
    return `
      <div class="ln ln-course" style="--lc:${c.c}">
        ${back('#learn', U('Learn', 'Apprendre'))}
        <header class="ln-chero">
          <span class="ln-big" aria-hidden="true">${c.icon}</span>
          <div>${lvTag(c.lvl)}<h1>${tx(c.t)}</h1><p>${tx(c.d)}</p>
            <div class="ln-bar" aria-hidden="true"><i style="width:${pct(d, n)}%"></i></div>
            <small>${U(`${d} of ${n} lessons · about ${mins(c)} min`, `${d} sur ${n} leçons · environ ${mins(c)} min`)}</small></div>
        </header>
        <a class="btn btn-p ln-go" href="#learn/l/${nx.id}">${d === 0 ? U('Start course', 'Commencer le cours') : d === n ? U('Review from the start', 'Revoir depuis le début') : U('Continue', 'Continuer')}</a>
        <div class="ln-list">${c.lessons.map(l => lessonRow(l, true)).join('')}</div>
      </div>`;
  }

  // ---------- lesson ----------
  const qa = {}; // answers picked this session: { lessonId: [idx, ...] }
  function block(b) {
    const [k] = b;
    if (k === 'p') return `<p>${tx([b[1], b[2]])}</p>`;
    if (k === 'list') return `<ul class="ln-ul">${(fr() ? b[2] : b[1]).map(x => `<li>${fr() ? nb(x) : x}</li>`).join('')}</ul>`;
    if (k === 'tool') return tool(b[1]);
    const lab = { key: ['💡 Big idea', '💡 L\'idée clé'], ex: ['🧮 Example', '🧮 Exemple'], tip: ['✨ Tip', '✨ Astuce'], warn: ['⚠️ Watch out', '⚠️ Attention'] }[k] || ['', ''];
    return `<div class="ln-box ln-${k}"><span>${tx(lab)}</span><p>${tx([b[1], b[2]])}</p></div>`;
  }
  function quiz(l) {
    const a = qa[l.id] || [];
    const answered = a.filter(x => x != null).length;
    const right = l.q.filter((q, i) => a[i] === q[3]).length;
    const finished = answered === l.q.length;
    return `
      <h2 class="ln-qh">${U('Quick check', 'Petit quiz')} <small>${U(`${l.q.length} ${l.q.length === 1 ? 'question' : 'questions'}`, `${l.q.length} question${l.q.length === 1 ? '' : 's'}`)}</small></h2>
      ${l.q.map((q, i) => {
        const pick = a[i];
        const got = pick != null;
        return `<fieldset class="ln-q ${got ? (pick === q[3] ? 'right' : 'wrong') : ''}">
          <legend>${i + 1}. ${tx([q[0], q[1]])}</legend>
          <div class="ln-opts">${q[2].map((o, j) => {
            const cls = got ? (j === q[3] ? 'ok' : j === pick ? 'no' : 'dim') : '';
            const sr = got ? (j === q[3] ? U(' (right answer)', ' (bonne réponse)') : j === pick ? U(' (your answer, not quite)', ' (ta réponse, pas tout à fait)') : '') : '';
            return `<button type="button" class="ln-opt ${cls}" data-ln="ans" data-l="${l.id}" data-q="${i}" data-o="${j}" ${got ? 'aria-disabled="true"' : ''}><span class="ln-dot" aria-hidden="true">${got && j === q[3] ? OK : String.fromCharCode(65 + j)}</span><span>${tx(o)}${sr ? `<span class="sr-only">${sr}</span>` : ''}</span></button>`;
          }).join('')}</div>
          ${got ? `<p class="ln-why"><b>${pick === q[3] ? U('Nice! ', 'Bravo! ') : U('Not quite. ', 'Pas tout à fait. ')}</b>${tx(q[4])}</p>` : ''}
        </fieldset>`;
      }).join('')}
      <div class="ln-result" aria-live="polite">${finished ? `
        <div class="ln-score ${right === l.q.length ? 'perfect' : ''}"><b>${right === l.q.length ? '🎉 ' : ''}${U(`You got ${right} of ${l.q.length}`, `Tu as eu ${right} sur ${l.q.length}`)}</b><span>${U('Lesson complete', 'Leçon terminée')}${right < l.q.length ? ' · ' + U('read the answers above, then try again any time', 'lis les réponses plus haut, puis réessaie quand tu veux') : ''}</span></div>
        <div class="ln-again">${right < l.q.length ? `<button type="button" class="btn btn-g" data-ln="retry" data-l="${l.id}">${U('Try again', 'Réessayer')}</button>` : ''}${nextLink(l, true)}</div>` : ''}</div>`;
  }
  function nextLink(l, primary) {
    const c = l.course;
    const n = c.lessons[l.i + 1];
    if (n) return `<a class="btn ${primary ? 'btn-p' : 'btn-g'}" href="#learn/l/${n.id}">${U('Next lesson', 'Leçon suivante')}</a>`;
    const ci = COURSES.indexOf(c);
    const nc = COURSES.slice(ci + 1).find(x => courseDone(x) < x.lessons.length) || COURSES.find(x => courseDone(x) < x.lessons.length);
    return nc ? `<a class="btn ${primary ? 'btn-p' : 'btn-g'}" href="#learn/c/${nc.id}">${U('Next course: ', 'Prochain cours : ')}${tx(nc.t)}</a>` : `<a class="btn ${primary ? 'btn-p' : 'btn-g'}" href="#learn">${U('Back to Learn', 'Retour à Apprendre')}</a>`;
  }
  function lessonPage(l) {
    const c = l.course;
    const prev = c.lessons[l.i - 1];
    const d = done(l.id);
    return `
      <div class="ln ln-lesson" style="--lc:${c.c}">
        <div class="ln-lgrid">
          <article class="ln-art">
            ${back('#learn/c/' + c.id, tx(c.t))}
            <div class="ln-meta"><span class="ln-ci sm" aria-hidden="true">${c.icon}</span>${U(`Lesson ${l.i + 1} of ${c.lessons.length}`, `Leçon ${l.i + 1} sur ${c.lessons.length}`)} · ${l.m} min${d ? ` · <span class="ln-ok">${OK}${U('Done', 'Fini')}</span>` : ''}</div>
            <h1>${tx(l.t)}</h1>
            <div class="ln-body">${l.b.map(block).join('')}</div>
            <section class="ln-quiz" id="lnQuiz" aria-label="${U('Quiz', 'Quiz')}">${quiz(l)}</section>
            <nav class="ln-pn" aria-label="${U('Lessons', 'Leçons')}">
              ${prev ? `<a class="btn btn-g" href="#learn/l/${prev.id}">${BACK}${U('Previous', 'Précédente')}</a>` : '<span></span>'}
              ${nextLink(l, false)}
            </nav>
          </article>
          <aside class="ln-side" aria-label="${U('In this course', 'Dans ce cours')}">
            <h2>${tx(c.t)}</h2>
            <div class="ln-bar" aria-hidden="true"><i style="width:${pct(courseDone(c), c.lessons.length)}%"></i></div>
            <ol>${c.lessons.map(x => `<li><a href="#learn/l/${x.id}" class="${x.id === l.id ? 'on' : ''} ${done(x.id) ? 'is-done' : ''}" ${x.id === l.id ? 'aria-current="page"' : ''}><span aria-hidden="true">${done(x.id) ? OK : x.i + 1}</span>${tx(x.t)}</a></li>`).join('')}</ol>
          </aside>
        </div>
      </div>`;
  }

  // ---------- words ----------
  function wordsPage() {
    return `
      <div class="ln ln-wpage">
        ${back('#learn', U('Learn', 'Apprendre'))}
        <h1>${U('Words to know', 'Mots à connaître')}</h1>
        <p class="ln-sub">${U(`${WORDS.length} money words, explained simply.`, `${WORDS.length} mots d'argent, expliqués simplement.`)}</p>
        <label class="ln-search"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>
          <input id="lnWord" type="search" autocomplete="off" placeholder="${U('Find a word', 'Trouver un mot')}" aria-label="${U('Find a word', 'Trouver un mot')}"></label>
        <dl class="ln-words" id="lnWords">${WORDS.map(wordItem).join('')}</dl>
      </div>`;
  }

  // ---------- calculators ----------
  const T = {
    compound: { f: [['start', 1000, ['Start with', 'Départ'], '$'], ['add', 50, ['Add each month', 'Ajout chaque mois'], '$'], ['rate', 5, ['Yearly return', 'Rendement annuel'], '%'], ['yrs', 20, ['Years', 'Années'], '']], t: ['Try it: watch it grow', 'Essaie : regarde ça grandir'] },
    loan: { f: [['amt', 20000, ['Borrow', 'Emprunt'], '$'], ['rate', 7, ['Interest rate (APR)', 'Taux d\'intérêt (TAP)'], '%'], ['yrs', 5, ['Years to pay back', 'Années pour rembourser'], '']], t: ['Try it: what a loan really costs', 'Essaie : ce que coûte vraiment un prêt'] },
    card: { f: [['bal', 1000, ['Card balance', 'Solde de la carte'], '$'], ['rate', 20.99, ['Interest rate', 'Taux d\'intérêt'], '%'], ['pay', 50, ['You pay each month', 'Tu paies chaque mois'], '$']], t: ['Try it: paying off a credit card', 'Essaie : rembourser une carte de crédit'] }
  };
  const vals = {};
  function tool(id) {
    const d = T[id];
    if (!d) return '';
    const v = vals[id] || (vals[id] = Object.fromEntries(d.f.map(f => [f[0], f[1]])));
    return `<div class="ln-tool" data-tool="${id}">
      <span class="ln-tt">${tx(d.t)}</span>
      <div class="ln-tf">${d.f.map(([k, , lab, u]) => `<label><span>${tx(lab)}</span><div class="ln-in">${u === '$' && !fr() ? '<i>$</i>' : ''}<input type="number" inputmode="decimal" min="0" step="any" data-k="${k}" value="${v[k]}">${u === '%' ? '<i>%</i>' : u === '$' && fr() ? '<i>$</i>' : ''}</div></label>`).join('')}</div>
      <div class="ln-tout" aria-live="polite">${calc(id)}</div></div>`;
  }
  const m$ = n => money(Math.round(n * 100));
  function calc(id) {
    const v = vals[id];
    const n = k => Math.max(0, Number(v[k]) || 0);
    if (id === 'compound') {
      const yrs = Math.min(80, Math.round(n('yrs'))), r = n('rate') / 100 / 12;
      let bal = n('start'), put = n('start');
      const bars = [];
      for (let m = 1; m <= yrs * 12; m++) { bal = bal * (1 + r) + n('add'); put += n('add'); if (m % 12 === 0) bars.push([put, bal]); }
      const top = Math.max(1, ...bars.map(b => b[1]));
      const step = Math.max(1, Math.ceil(bars.length / 24));
      return `<div class="ln-big-n">${m$(bal)}</div><p>${U(`after ${yrs} years. You put in <b>${m$(put)}</b>, and interest added <b>${m$(Math.max(0, bal - put))}</b>.`, `après ${yrs} ans. Tu as mis <b>${m$(put)}</b>, et l'intérêt a ajouté <b>${m$(Math.max(0, bal - put))}</b>.`)}</p>
        <div class="ln-chart" aria-hidden="true">${bars.filter((b, i) => i % step === step - 1 || i === bars.length - 1).map(b => `<span style="height:${Math.max(3, b[1] / top * 100)}%"><i style="height:${b[1] ? b[0] / b[1] * 100 : 0}%"></i></span>`).join('')}</div>
        <div class="ln-key2"><span><i class="k1"></i>${U('What you put in', 'Ce que tu mets')}</span><span><i class="k2"></i>${U('Interest earned', 'Intérêt gagné')}</span></div>`;
    }
    if (id === 'loan') {
      const P = n('amt'), mN = Math.max(1, Math.round(n('yrs') * 12)), r = n('rate') / 100 / 12;
      const pay = r ? P * r / (1 - Math.pow(1 + r, -mN)) : P / mN;
      const tot = pay * mN;
      return `<div class="ln-big-n">${m$(pay)}<small>${U(' a month', ' par mois')}</small></div><p>${U(`Over ${mN} months you pay <b>${m$(tot)}</b> in total, so the loan costs <b>${m$(tot - P)}</b> in interest.`, `Sur ${mN} mois, tu paies <b>${m$(tot)}</b> au total, donc le prêt coûte <b>${m$(tot - P)}</b> en intérêt.`)}</p>`;
    }
    if (id === 'card') {
      let b = n('bal'); const r = n('rate') / 100 / 12, p = n('pay');
      if (!b) return `<p>${U('No balance, no interest. 🎉', 'Pas de solde, pas d\'intérêt. 🎉')}</p>`;
      if (p <= b * r) return `<div class="ln-big-n bad">${U('Never', 'Jamais')}</div><p>${U(`At ${m$(p)} a month you never pay it off: interest alone is about ${m$(b * r)} a month.`, `À ${m$(p)} par mois, tu ne la rembourses jamais : l'intérêt seul est d'environ ${m$(b * r)} par mois.`)}</p>`;
      let mN = 0, int = 0;
      while (b > 0.005 && mN < 1200) { const i = b * r; int += i; b = b + i - p; mN++; }
      const y = Math.floor(mN / 12), mo = mN % 12;
      const dur = fr() ? [y ? y + ' an' + (y > 1 ? 's' : '') : '', mo ? mo + ' mois' : ''].filter(Boolean).join(' et ') : [y ? y + ' year' + (y > 1 ? 's' : '') : '', mo ? mo + ' month' + (mo > 1 ? 's' : '') : ''].filter(Boolean).join(' and ');
      return `<div class="ln-big-n">${dur}</div><p>${U(`to pay it off, with <b>${m$(int)}</b> of interest on top. Paying more each month shrinks both.`, `pour la rembourser, avec <b>${m$(int)}</b> d'intérêt en plus. Payer plus chaque mois réduit les deux.`)}</p>`;
    }
    return '';
  }

  // ---------- routing ----------
  function parse() {
    const p = location.hash.slice(1).split('/');
    if (p[0] !== 'learn') return null;
    if (p[1] === 'c' && course(p[2])) return { c: course(p[2]) };
    if (p[1] === 'l' && lesson(p[2])) return { l: lesson(p[2]) };
    if (p[1] === 'words') return { w: true };
    return {};
  }
  function view() {
    const r = parse() || {};
    const h = r.l ? lessonPage(r.l) : r.c ? coursePage(r.c) : r.w ? wordsPage() : hub();
    const title = r.l ? tx(r.l.t) : r.c ? tx(r.c.t) : r.w ? U('Words to know', 'Mots à connaître') : U('Learn', 'Apprendre');
    setTimeout(() => { document.title = title + ' · Buckly'; }, 0);
    return RAW(h);
  }

  // ---------- events (one set for the whole app, the page redraws often) ----------
  const paint = (el, h) => { if (el) el.innerHTML = RAW(h); };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ln]');
    if (!b) return;
    const a = b.dataset.ln;
    if (a === 'lvl') {
      ui.lvl = Number(b.dataset.v);
      document.querySelectorAll('.ln-chips [data-ln="lvl"]').forEach(x => { const on = Number(x.dataset.v) === ui.lvl; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
      paint(document.getElementById('lnRes'), results());
    } else if (a === 'ans') {
      if (b.getAttribute('aria-disabled') === 'true') return;
      const l = lesson(b.dataset.l);
      if (!l) return;
      const arr = qa[l.id] || (qa[l.id] = []);
      const qi = Number(b.dataset.q);
      if (arr[qi] != null) return;
      arr[qi] = Number(b.dataset.o);
      if (arr[qi] === l.q[qi][3]) { try { if (Store.state.sound && navigator.vibrate) navigator.vibrate(20); } catch (err) {} }
      const box = document.getElementById('lnQuiz');
      if (arr.filter(x => x != null).length === l.q.length) {
        const right = l.q.filter((q, i) => arr[i] === q[3]).length;
        save(l, pct(right, l.q.length));
        if (right === l.q.length) App.cheer('add');
      } else paint(box, quiz(l));
      const next = document.querySelector(`#lnQuiz .ln-q:nth-of-type(${qi + 2}) .ln-opt`) || document.querySelector('#lnQuiz .ln-result .btn');
      if (next) setTimeout(() => next.focus({ preventScroll: true }), 30);
    } else if (a === 'retry') {
      delete qa[b.dataset.l];
      const l = lesson(b.dataset.l);
      paint(document.getElementById('lnQuiz'), quiz(l));
      const q = document.getElementById('lnQuiz');
      if (q) { q.scrollIntoView({ behavior: Store.state.calm ? 'auto' : 'smooth', block: 'start' }); const f = q.querySelector('.ln-opt'); if (f) f.focus({ preventScroll: true }); }
    }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'lnSearch') { ui.q = t.value; paint(document.getElementById('lnRes'), results()); return; }
    if (t.id === 'lnWord') {
      const q = fold(t.value.trim());
      document.querySelectorAll('#lnWords > div').forEach(d => { d.hidden = q && !fold(d.textContent).includes(q); });
      return;
    }
    const box = t.closest && t.closest('[data-tool]');
    if (box && t.dataset.k) {
      const id = box.dataset.tool;
      vals[id][t.dataset.k] = t.value;
      paint(box.querySelector('.ln-tout'), calc(id));
    }
  });

  // ---------- for ask buckly: define a money word ----------
  function define(t, raw) {
    const a = ' ' + fold(t) + ' ', b = ' ' + fold(raw || '').replace(/[^a-z0-9/ ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const hit = [...WORDS].sort((x, y) => y[0].length - x[0].length).find(w => {
      const keys = [w[0], w[2]].flatMap(k => k.split(' / ')).map(k => ' ' + fold(k).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ');
      return keys.some(k => k.trim().length > 2 && (a.includes(k) || b.includes(k) || a.includes(k.replace(/ $/, 's '))));
    });
    if (!hit) return null;
    const en = fold(hit[0]);
    const ls = all().find(l => fold(l.t[0]).includes(en)) || all().find(l => en.length > 3 && fold(l.t[0]).includes(en.replace(/s$/, '')));
    return { term: tx([hit[0], hit[2]]), def: tx([hit[1], hit[3]]), acr: /^[A-Z][A-Z /]+$/.test(hit[0]), href: ls ? '#learn/l/' + ls.id : '#learn' };
  }
  const summary = () => { const t = totals(); return U(`${t.n} of ${t.of} lessons done`, `${t.n} sur ${t.of} leçons terminées`); };

  return { add, gloss, view, parse, define, summary, totals, U, get courses() { return COURSES; }, get words() { return WORDS; } };
})();