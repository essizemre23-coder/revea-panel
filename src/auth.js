// Revea panel — giriş: özel bağlantı (/k/<anahtar>/) ile tek tıkla oturum açar
(function () {
  const sb = window.sb;
  // Tek tıkla giriş: https://revea-panel.vercel.app/k/<anahtar>/ bağlantısı
  const km = location.pathname.match(/^\/k\/([A-Za-z0-9_-]{20,})(\/?)$/);
  if (km && !km[2]) { location.replace(location.pathname + '/' + location.search + location.hash); return; }
  let KEY = km ? km[1] : '';
  try { if (KEY) localStorage.setItem('reveaKey', KEY); else KEY = localStorage.getItem('reveaKey') || ''; } catch (_) {}
  let keyTried = false, keyBad = false;
  async function keyLogin() {
    keyTried = true;
    try {
      const { data, error } = await sb.functions.invoke('access', { body: { key: KEY } });
      if (error || !data || !data.token_hash) { keyBad = true; return false; }
      const r = await sb.auth.verifyOtp({ token_hash: data.token_hash, type: 'magiclink' });
      return !r.error;
    } catch (_) { return false; }
  }
  const lg = () => { try { return localStorage.getItem('stokLang') || 'tr'; } catch (_) { return 'tr'; } };
  const ZH = { 'E-postana gelen 6 haneli kodu gir ya da e-postadaki giriş bağlantısına bas.': '请输入邮件中的 6 位验证码，或点击邮件中的登录链接。', 'Bu e-posta adresinin panele erişimi yok. Panel sahibinden seni eklemesini iste.': '此邮箱没有访问权限，请联系面板所有者添加。', 'Giriş yapmak için e-posta adresini yaz, sana bir kod gönderelim.': '请输入邮箱，我们将发送登录验证码。', 'E-posta adresin': '您的邮箱', 'Başka hesapla gir': '使用其他账号', 'Kod gönder': '发送验证码', '6 haneli kod': '6 位验证码', 'Giriş yap': '登录', 'Geri': '返回', 'Kod geçersiz ya da süresi doldu.': '验证码无效或已过期。', 'Bu panele sana verilen özel giriş bağlantısıyla girilir. Bağlantıyı panel sahibinden iste.': '请使用专属登录链接打开本面板，链接请向面板所有者索取。', 'Giriş bağlantısı geçersiz. Panel sahibinden yeni bağlantı iste.': '登录链接无效，请向面板所有者索取新链接。' };
  const T = (tr, en) => (lg() === 'en' ? en : lg() === 'zh' ? ZH[tr] || tr : tr);

  const box = document.createElement('div');
  box.id = 'authGate';
  box.innerHTML = `
  <style>
    #authGate{position:fixed;inset:0;z-index:50;background:#0f1f3d;color:#fff;display:grid;place-items:center;padding:24px;font:16px/1.5 Inter,system-ui,sans-serif}
    #authGate[hidden]{display:none}
    #authGate .card{width:min(400px,100%);display:grid;gap:14px}
    #authGate h1{margin:0;font-size:34px;line-height:1.05;font-weight:800}
    #authGate p{margin:0;color:#b9c4dc}
    #authGate input{min-height:48px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;padding:0 14px;font-size:17px}
    #authGate input::placeholder{color:#8d9ab6}
    #authGate button{min-height:48px;border-radius:10px;border:0;background:#fff;color:#0f1f3d;font-weight:800;font-size:16px}
    #authGate button.ghost{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.35);font-weight:600}
    #authGate .err{color:#ffb3bd;min-height:1.5em}
  </style>
  <div class="card">
    <h1 id="agTitle"></h1>
    <p id="agSub"></p>
    <form id="agEmailF" style="display:grid;gap:10px">
      <input id="agEmail" type="email" autocomplete="email" inputmode="email" required>
      <button id="agSend" type="submit"></button>
    </form>
    <form id="agCodeF" style="display:none;gap:10px">
      <input id="agCode" inputmode="numeric" autocomplete="one-time-code" maxlength="8" required>
      <button id="agVerify" type="submit"></button>
      <button id="agBack" type="button" class="ghost"></button>
    </form>
    <div class="err" id="agErr" role="alert"></div>
  </div>`;
  document.body.appendChild(box);
  const $ = (s) => box.querySelector(s);

  function texts(step) {
    $('#agTitle').textContent = 'REVEA PANEL';
    $('#agSub').textContent = step === 'code'
      ? T('E-postana gelen 6 haneli kodu gir ya da e-postadaki giriş bağlantısına bas.', 'Enter the 6-digit code we emailed you, or tap the sign-in link in the email.')
      : step === 'denied'
      ? T('Bu e-posta adresinin panele erişimi yok. Panel sahibinden seni eklemesini iste.', 'This email has no access. Ask the panel owner to add you.')
      : T('Giriş yapmak için e-posta adresini yaz, sana bir kod gönderelim.', 'Enter your email and we will send you a sign-in code.');
    $('#agEmail').placeholder = T('E-posta adresin', 'Your email');
    $('#agSend').textContent = step === 'denied' ? T('Başka hesapla gir', 'Use another account') : T('Kod gönder', 'Send code');
    $('#agCode').placeholder = T('6 haneli kod', '6-digit code');
    $('#agVerify').textContent = T('Giriş yap', 'Sign in');
    $('#agBack').textContent = T('Geri', 'Back');
  }
  function show(step) {
    box.hidden = false;
    texts(step);
    $('#agEmailF').style.display = step === 'code' ? 'none' : 'grid';
    $('#agCodeF').style.display = step === 'code' ? 'grid' : 'none';
    $('#agEmail').style.display = step === 'denied' ? 'none' : '';
    (step === 'code' ? $('#agCode') : $('#agEmail')).focus();
  }

  let email = '';
  $('#agEmailF').addEventListener('submit', async (e) => {
    e.preventDefault(); $('#agErr').textContent = '';
    if ($('#agEmail').style.display === 'none') { await sb.auth.signOut(); show('email'); return; }
    email = $('#agEmail').value.trim();
    $('#agSend').disabled = true;
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + '/' } });
    $('#agSend').disabled = false;
    if (error) { $('#agErr').textContent = error.message; return; }
    show('code');
  });
  $('#agCodeF').addEventListener('submit', async (e) => {
    e.preventDefault(); $('#agErr').textContent = '';
    $('#agVerify').disabled = true;
    const { error } = await sb.auth.verifyOtp({ email, token: $('#agCode').value.trim(), type: 'email' });
    $('#agVerify').disabled = false;
    if (error) { $('#agErr').textContent = T('Kod geçersiz ya da süresi doldu.', 'Invalid or expired code.'); return; }
    check();
  });
  $('#agBack').addEventListener('click', () => show('email'));

  let opened = false;
  async function check() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) {
      if (KEY && !keyTried && await keyLogin()) return check();
      show('email');
      if (!KEY) {
        $('#agEmailF').style.display = 'none';
        $('#agSub').textContent = T('Bu panele sana verilen özel giriş bağlantısıyla girilir. Bağlantıyı panel sahibinden iste.', 'Open this panel with the private sign-in link you were given. Ask the panel owner for it.');
      }
      if (keyBad) $('#agErr').textContent = T('Giriş bağlantısı geçersiz. Panel sahibinden yeni bağlantı iste.', 'This sign-in link is not valid. Ask the panel owner for a new one.');
      return;
    }
    const me = (session.user.email || '').toLowerCase();
    const { data, error } = await sb.from('members').select('role').eq('email', me).maybeSingle();
    if (error || !data) { show('denied'); return; }
    box.hidden = true;
    window.REVEA_USER = { email: me, role: data.role };
    const who = document.getElementById('whoami');
    let nm = ''; try { nm = localStorage.getItem('reveaName') || ''; } catch (_) {}
    if (who) { who.hidden = false; who.querySelector('span').textContent = nm || me; }
    if (!opened) {
      opened = true; window.__reveaDbReady();
      for (const f of ['home.js', 'ship.js', 'report.js', 'tasks.js']) { const hs = document.createElement('script'); hs.async = false; hs.src = '/' + f + '?v=' + window.REVEA_V; document.body.appendChild(hs); }
    }
  }
  window.reveaSignOut = async () => { try { localStorage.removeItem('reveaKey'); } catch (_) {} await sb.auth.signOut(); location.href = '/'; };
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_IN') check(); });
  check();
})();
