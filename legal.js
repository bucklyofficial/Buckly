// Buckly - © 2026 Buckly. All rights reserved.
// terms of use, privacy policy, licenses + the "i agree" pop up

const Legal = (() => {
  // change this date when the terms or privacy policy change. everyone gets asked to agree again
  const VERSION = '2026-12-08';
  const EFFECTIVE = 'December 8, 2026';

  // how people can reach Buckly. add an email here when you have one
  const CONTACT = {
    email: '',
    x: 'https://x.com/BucklyOfficial',
    xName: '@BucklyOfficial'
  };

  const contactHTML = () => `
    <p>Questions about these terms or your privacy? Message us on X at <a href="${CONTACT.x}" target="_blank" rel="noopener">${CONTACT.xName}</a>${CONTACT.email ? ` or email <a href="mailto:${CONTACT.email}">${CONTACT.email}</a>` : ''}.</p>`;

  const PAGES = {
    terms: {
      title: 'Terms of Use',
      body: () => `
        <div class="lg-sum"><b>The short version:</b> Buckly is a free app that helps you track and plan your money. It isn't a bank, it doesn't hold or move real money, and it isn't financial advice. Everything you enter stays on your device, so keep a backup.</div>

        <h3>1. About these terms</h3>
        <p>These Terms of Use ("Terms") are an agreement between you and Buckly ("Buckly", "we", "us") about your use of the Buckly app and website (the "App"). By creating a profile or using the App, you agree to these Terms and to our <a data-legal="privacy">Privacy Policy</a>. If you don't agree, please don't use the App.</p>

        <h3>2. What Buckly is, and isn't</h3>
        <p>Buckly is a money tracking and planning tool. You enter the money you get and spend, and the App keeps track, shows your balance, savings and plans, and helps you build better habits.</p>
        <ul>
          <li><b>Buckly is not a bank</b> or financial institution. It does not hold, send, receive, store or move real money. Balances in the App are only the numbers you enter.</li>
          <li><b>Buckly is not financial advice.</b> Ask Buckly, money tips, forecasts, budget alerts and other features give general information based on what you entered. They may be wrong or incomplete. Make your own decisions, and talk to a qualified professional for financial advice.</li>
          <li>Features like Request money, Pay Someone and Kid mode only <b>track</b> money. Any real payment happens outside Buckly, using whatever method you choose.</li>
        </ul>

        <h3>3. Who can use Buckly</h3>
        <p>Anyone can use Buckly. If you are under 13, or under the age of majority where you live, you may only use Buckly with permission and supervision from a parent or guardian, who agrees to these Terms for you.</p>
        <p>If you set up Kid mode, you confirm that you are the parent or guardian of the child, or have their parent's permission, and you are responsible for how the child uses the App.</p>

        <h3>4. Your data and backups</h3>
        <p>Buckly saves your information only on your device (see the <a data-legal="privacy">Privacy Policy</a>). We don't have a copy of it. That means:</p>
        <ul>
          <li>If you delete your account, clear your browser or app data, lose your device, or forget your PIN, your information may be lost for good. We cannot recover it.</li>
          <li>You are responsible for making backups using Back Up in the App, and for keeping your device and backup files safe.</li>
          <li>You are responsible for keeping your PIN and Parent PIN private.</li>
        </ul>

        <h3>5. Request links, pairing links and money links</h3>
        <p>Buckly can create links that you share with other people (for example money requests, "I paid" replies, Kid mode pairing and money links). These links contain the details shown in them, like names, usernames, amounts and notes. You choose who you send them to and how.</p>
        <ul>
          <li>Buckly does not check whether a payment really happened. Always confirm the money actually arrived before marking something as paid.</li>
          <li>Only share links with people you know and trust. Anyone who has a link can read what's inside it.</li>
          <li>Kid mode money links are digitally signed so they only work with the paired parent's Buckly. Keep them private anyway.</li>
        </ul>

        <h3>6. Using Buckly the right way</h3>
        <p>You agree not to:</p>
        <ul>
          <li>use Buckly for anything illegal, for fraud or scams, or to mislead, harass or harm anyone;</li>
          <li>create or send fake request or payment links, or pretend to be someone else;</li>
          <li>copy, re-upload, sell, or make your own version of Buckly, its code, design or images;</li>
          <li>try to break, overload or interfere with the App or the website.</li>
        </ul>

        <h3>7. Our app and brand</h3>
        <p>Buckly, the Buckly name and logo, and the App's code, design, text and images are owned by Buckly and protected by copyright and other laws. We give you a personal, non-transferable, revocable permission to use the App for your own personal use under these Terms. Some parts of the App, like the Inter typeface, are used under their own licenses (see <a data-legal="licenses">Licenses</a>).</p>

        <h3>8. No warranty</h3>
        <p>Buckly is free and provided "as is" and "as available". To the fullest extent allowed by law, we make no promises or warranties of any kind, including that the App will always work, be error-free, be accurate, or keep your data safe.</p>

        <h3>9. Limitation of liability</h3>
        <p>To the fullest extent allowed by law, Buckly will not be responsible for any indirect, incidental, special or consequential losses, or for any loss of data, money, savings or profits, that come from using or not being able to use the App, including decisions you make based on it, or payments you make or don't make to other people. Some places don't allow some of these limits, so they may not all apply to you.</p>

        <h3>10. Changes</h3>
        <p>We may update the App, add or remove features, or change these Terms. If we make important changes to these Terms, we'll update the date at the top and ask you to agree again in the App. If you don't agree to the new Terms, stop using the App.</p>

        <h3>11. Stopping</h3>
        <p>You can stop using Buckly at any time. To remove your information, use More, then Delete account. We may stop offering the App or any part of it at any time.</p>

        <h3>12. Law</h3>
        <p>These Terms are governed by the laws of the Province of Alberta and the federal laws of Canada that apply there, unless the law where you live says otherwise.</p>

        <h3>13. Contact</h3>
        ${contactHTML()}`
    },

    privacy: {
      title: 'Privacy Policy',
      body: () => `
        <div class="lg-sum"><b>The short version:</b> Buckly doesn't collect your personal information. There are no Buckly accounts on our end, no ads, no analytics and no tracking. Everything you enter stays on your device.</div>

        <h3>1. Who we are</h3>
        <p>This Privacy Policy explains how Buckly ("Buckly", "we", "us") handles information when you use the Buckly app and website (the "App").</p>

        <h3>2. What we collect</h3>
        <p><b>Nothing.</b> Buckly has no account server or database. We don't ask for your email, phone number or real name, and the App doesn't send what you enter to us or anyone else.</p>

        <h3>3. What's saved on your device</h3>
        <p>To work, the App saves information in your browser's storage on your own device. This can include:</p>
        <ul>
          <li>your profile: the name, @username and picture you choose;</li>
          <li>transactions, balances, savings, pots, goals, budgets, repeats and notes;</li>
          <li>receipt photos you add;</li>
          <li>people you pay, requests, and who owes who;</li>
          <li>settings like theme, colour and currency;</li>
          <li>your PIN and Parent PIN, saved in a scrambled (hashed) form, not as the actual numbers;</li>
          <li>Kid mode information like chores, allowance, badges and pairing details.</li>
        </ul>
        <p>This stays on your device until you delete it with Delete account, clear your browser or app data, or remove the App. Each profile on a shared device has its own separate data.</p>

        <h3>4. Website hosting</h3>
        <p>The Buckly website is hosted by GitHub (GitHub Pages). Like most websites, GitHub may automatically record technical information such as your IP address when you visit, for security and to keep the service running. We don't receive or use this information. You can read <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub's Privacy Statement</a> to learn more.</p>
        <p>The App's fonts and files are served from the same website, so the App doesn't connect to other companies like Google for fonts.</p>

        <h3>5. Links you share</h3>
        <p>Request links, "I paid" links and Kid mode links contain the details shown in them, such as names, usernames, amounts and notes. When you share one, it goes through the app you choose (like Messages, WhatsApp or Instagram), and that app's own privacy policy applies. We never see these links. Anyone with a link can read what's in it, so only send links to people you trust and don't post them publicly.</p>
        <p><b>Backups and move links.</b> A backup file or move link holds a copy of your Buckly. If you lock it with a password, it's encrypted on your device (AES-256) before it's saved or shared, and can only be opened with that password. The data in a move link sits after the "#" in the address, which browsers never send to any server, so it never reaches us or GitHub. Move links stop working after 24 hours. We can't recover a forgotten backup password.

        <h3>6. Face ID and fingerprint</h3>
        <p>If you turn on Face ID or fingerprint unlock, your device handles it. Buckly never sees or stores your face or fingerprint data, only a confirmation from your device that it was you.</p>

        <h3>7. Cookies, ads and tracking</h3>
        <p>Buckly doesn't use advertising, analytics or tracking cookies, and doesn't show ads. The browser storage described above is only used to make the App work.</p>

        <h3>8. Children</h3>
        <p>Buckly offers Kid mode so parents can teach kids about money. We don't collect personal information from anyone, including children. A child's Buckly information stays on the device they use, and a parent can delete it at any time with Delete account (Parent PIN needed in Kid mode). Children under 13 should only use Buckly with a parent or guardian.</p>

        <h3>9. Your choices</h3>
        <ul>
          <li><b>See and download your data:</b> More, then Back Up or Export to spreadsheet.</li>
          <li><b>Change it:</b> edit your profile and transactions at any time.</li>
          <li><b>Delete it:</b> More, then Delete account, or clear your browser or app data.</li>
        </ul>
        <p>Because we don't hold any of your information, we can't look it up, change it or delete it for you. You're in control of it on your device.</p>

        <h3>10. Security</h3>
        <p>You can protect Buckly with a PIN, Face ID or fingerprint. Keeping your device secure, with a screen lock and up-to-date software, helps protect your information too. No app or device is 100% secure.</p>

        <h3>11. Changes</h3>
        <p>If we change this Privacy Policy, we'll update the date at the top. For important changes, we'll ask you to review and agree again in the App.</p>

        <h3>12. Contact</h3>
        ${contactHTML()}`
    },

    licenses: {
      title: 'Licenses',
      body: () => `
        <p>Buckly's own code, design and images are © 2026 Buckly. All rights reserved.</p>
        <h3>Inter typeface</h3>
        <p>Copyright © 2016-2023 The Inter Project Authors (<a href="https://github.com/rsms/inter" target="_blank" rel="noopener">github.com/rsms/inter</a>).</p>
        <p>Used under the SIL Open Font License, Version 1.1. The full license is included with the App in <a href="fonts-license.txt" target="_blank" rel="noopener">fonts-license.txt</a> and at <a href="https://openfontlicense.org" target="_blank" rel="noopener">openfontlicense.org</a>.</p>
        <h3>QR Code Generator</h3>
        <p>Copyright © 2009 Kazuhiko Arase. Used under the MIT License (<a href="https://opensource.org/licenses/MIT" target="_blank" rel="noopener">opensource.org/licenses/MIT</a>). The word "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.</p>`
    }
  };

  // full screen page, sits on top of everything (landing, setup, login, app)
  let open = null;
  function show(page) {
    const p = PAGES[page];
    if (!p) return;
    close();
    open = document.createElement('div');
    open.className = 'legal';
    open.setAttribute('role', 'dialog');
    open.setAttribute('aria-label', p.title);
    open.innerHTML = `
      <div class="lg-bar"><button class="lg-back" aria-label="Close">‹</button><span class="b-logo" aria-hidden="true">b</span><b>Buckly</b></div>
      <article class="lg-in">
        <h1>${p.title}</h1>
        <div class="lg-date">${page === 'licenses' ? '' : 'Effective ' + EFFECTIVE}</div>
        ${p.body()}
        <div class="lg-tabs">${Object.keys(PAGES).filter(k => k !== page).map(k => `<a data-legal="${k}">${PAGES[k].title}</a>`).join('')}</div>
        <div class="lg-foot">© 2026 Buckly. All rights reserved.</div>
      </article>`;
    document.body.appendChild(open);
    open.querySelector('.lg-back').addEventListener('click', close);
    open.scrollTop = 0;
  }
  function close() {
    if (open) { open.remove(); open = null; }
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { e.stopImmediatePropagation(); close(); } }, true);

  // any link with data-legal="terms|privacy|licenses" opens the page, anywhere in the app
  document.addEventListener('click', e => {
    const l = e.target.closest('[data-legal]');
    if (!l) return;
    e.preventDefault();
    e.stopPropagation();
    show(l.dataset.legal);
  }, true);

  // ---------- agreeing ----------
  const agreed = (p) => { p = p || Profiles.current(); return !!p && p.agreed === VERSION; };
  function markAgreed() { Profiles.update({ agreed: VERSION, agreedAt: new Date().toISOString() }); }

  // pop up for people who already had Buckly (or when the terms change)
  function ask(onAgree) {
    const me = Profiles.current();
    const changed = !!me.agreed;
    const el = document.createElement('div');
    el.className = 'lock-screen agree';
    el.innerHTML = `
      <div class="lock-in agree-in">
        <span class="b-logo big" aria-hidden="true">b</span>
        <div class="pin-title">${changed ? 'We updated our terms' : 'Terms & Privacy'}</div>
        <p class="forgot-txt">${changed ? 'Please take a look at what changed.' : 'Buckly now has Terms of Use and a Privacy Policy.'} The short version: Buckly doesn't collect your info, everything stays on your device, and Buckly tracks money but isn't a bank.</p>
        <div class="agree-links">
          <button type="button" class="btn btn-g btn-w" data-legal="terms">Read Terms of Use</button>
          <button type="button" class="btn btn-g btn-w" data-legal="privacy">Read Privacy Policy</button>
        </div>
        ${me.kind === 'kid' ? '<p class="forgot-txt kid-note">Kid profile: a parent should read this and agree.</p>' : '<p class="forgot-txt kid-note">Under 13? Ask a parent to read this with you.</p>'}
        <button type="button" class="btn btn-p btn-w agree-go" id="agreeGo">I agree</button>
      </div>`;
    document.body.appendChild(el);
    el.querySelector('#agreeGo').addEventListener('click', () => {
      markAgreed();
      el.remove();
      onAgree();
    });
  }

  // checkbox for the first time setup screen
  function checkboxHTML() {
    return `<label class="agree-check">
      <input type="checkbox" id="agreeBox">
      <span class="ac-box"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></span>
      <span>I agree to the <a data-legal="terms">Terms of Use</a> and <a data-legal="privacy">Privacy Policy</a>. Under 13? A parent needs to agree for you.</span>
    </label>`;
  }

  // open a page straight from a link, like buckly.../?page=privacy
  function fromURL() {
    const pg = new URLSearchParams(location.search).get('page');
    if (pg && PAGES[pg]) setTimeout(() => show(pg), 50);
  }

  return { show, close, agreed, markAgreed, ask, checkboxHTML, fromURL, VERSION, CONTACT };
})();