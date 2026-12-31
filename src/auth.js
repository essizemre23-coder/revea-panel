// Revea panel — giriş: kişisel e-posta + şifre + iki aşamalı doğrulama (2FA).
// Davet bağlantısı: /#davet=<anahtar>. Eski ortak bağlantı (/k/<anahtar>/) sahip kapatana kadar çalışır.
(function () {
  const sb = window.sb;
  // Tek tıkla giriş: https://revea-panel.vercel.app/k/<anahtar>/ bağlantısı
  const km = location.pathname.match(/^\/k\/([A-Za-z0-9_-]{20,})(\/?)$/);
  if (km && !km[2]) { location.replace(location.pathname + '/' + location.search + location.hash); return; }
  let KEY = km ? km[1] : '';
  try { if (KEY) localStorage.setItem('reveaKey', KEY); else KEY = localStorage.getItem('reveaKey') || ''; } catch (_) {}
  let keyTried = false, keyBad = false;
  const forget = () => { KEY = ''; try { localStorage.removeItem('reveaKey'); } catch (_) {} };
  async function keyLogin() {
    keyTried = true;
    try {
      const { data, error } = await sb.functions.invoke('access', { body: { key: KEY } });
      if (error || !data || !data.token_hash) {
        if (error && error.context && error.context.status === 403) { keyBad = true; forget(); } // yanlış ya da kapatılmış bağlantı
        return false;
      }
      const r = await sb.auth.verifyOtp({ token_hash: data.token_hash, type: 'magiclink' });
      return !r.error;
    } catch (_) { return false; }
  }
  const lg = () => { try { return localStorage.getItem('stokLang') || 'tr'; } catch (_) { return 'tr'; } };
  const ZH = {
    'E-posta ve şifrenle gir.': '请使用邮箱和密码登录。', 'E-posta adresin': '您的邮箱', 'Şifre': '密码', 'Şifre (tekrar)': '再次输入密码', 'Giriş yap': '登录', 'Çıkış': '退出', 'Tekrar dene': '重试',
    'Şifreni unuttuysan panel sahibinden yeni davet bağlantısı iste.': '如果忘记密码，请向面板所有者索取新的邀请链接。',
    'E-posta ya da şifre yanlış.': '邮箱或密码错误。', 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.': '尝试次数过多，请稍后再试。', 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.': '连接失败，请检查网络后重试。',
    'Bu hesabın panele erişimi yok. Panel sahibinden davet iste.': '此账号没有访问权限，请向面板所有者索取邀请。',
    'Ortak giriş bağlantısı artık çalışmıyor. Kendi e-posta ve şifrenle gir.': '共享登录链接已停用，请使用您自己的邮箱和密码登录。',
    'Kendine bir şifre belirle.': '请设置您的密码。', 'En az 12 karakter: büyük harf, küçük harf, rakam ve işaret (ör. ! ? -). Adını kullanma.': '至少 12 个字符，包含大写、小写字母、数字和符号（如 ! ? -），不要使用您的姓名。',
    'Şifreyi kaydet': '保存密码', 'Şifreler aynı değil.': '两次输入的密码不一致。', 'Şifre kurallara uymuyor.': '密码不符合要求。', 'Davet bağlantısı geçersiz ya da süresi dolmuş. Panel sahibinden yenisini iste.': '邀请链接无效或已过期，请向面板所有者索取新链接。',
    'Telefonundaki doğrulama uygulamasında görünen 6 haneli kodu yaz.': '请输入手机验证器应用中显示的 6 位验证码。', '6 haneli kod': '6 位验证码', 'Onayla': '确认', 'Kod yanlış ya da süresi doldu.': '验证码错误或已过期。',
    'Son adım: telefonuna Google Authenticator uygulamasını kur, bu kareyi okut, sonra uygulamadaki 6 haneli kodu yaz.': '最后一步：在手机上安装 Google Authenticator，扫描此二维码，然后输入应用中的 6 位验证码。',
    'Kareyi okutamıyorsan uygulamaya bu anahtarı elle yaz. Kimseyle paylaşma:': '如果无法扫描，请在应用中手动输入此密钥，切勿与他人分享：',
  };
  const T = (tr, en) => (lg() === 'en' ? en : lg() === 'zh' ? ZH[tr] || tr : tr);

  const box = document.createElement('div');
  box.id = 'authGate';
  box.innerHTML = `
  <style>
    #authGate{position:fixed;inset:0;overflow:auto;z-index:50;background:#0f1f3d;color:#fff;display:grid;place-items:center;padding:24px;font:16px/1.5 Inter,system-ui,sans-serif}
    #authGate[hidden]{display:none}
    #authGate .card{width:min(400px,100%);display:grid;gap:14px}
    #authGate h1{margin:0;font-size:34px;line-height:1.05;font-weight:800}
    #authGate p{margin:0;color:#b9c4dc}
    #authGate input{min-height:48px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;padding:0 14px;font-size:17px}
    #authGate input::placeholder{color:#8d9ab6}
    #authGate button{min-height:48px;border-radius:10px;border:0;background:#fff;color:#0f1f3d;font-weight:800;font-size:16px}
    #authGate button.ghost{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.35);font-weight:600}
    #authGate form{display:grid;gap:10px}
    #authGate form[hidden],#authGate [hidden]{display:none}
    #authGate .hint{font-size:14px}
    #authGate .qr{background:#fff;border-radius:12px;padding:10px;width:200px;height:200px;justify-self:center}
    #authGate code{font-size:14px;word-break:break-all;user-select:all;color:#fff}
    #authGate .err{color:#ffb3bd;min-height:1.5em}
  </style>
  <div class="card">
    <h1 id="agTitle"></h1>
    <p id="agSub"></p>
    <form id="agLoginF" hidden>
      <input id="agEmail" type="email" autocomplete="username" inputmode="email" required>
      <input id="agPass" type="password" autocomplete="current-password" required>
      <button type="submit"></button>
      <p class="hint"></p>
    </form>
    <form id="agNewF" hidden>
      <input id="agNewEmail" type="email" autocomplete="username" readonly>
      <input id="agNew1" type="password" autocomplete="new-password" minlength="12" required>
      <input id="agNew2" type="password" autocomplete="new-password" minlength="12" required>
      <p class="hint"></p>
      <button type="submit"></button>
    </form>
    <form id="agCodeF" hidden>
      <img id="agQr" class="qr" alt="QR" hidden>
      <p class="hint" id="agSecP" hidden><span></span> <code id="agSec"></code></p>
      <input id="agCode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" required>
      <button type="submit"></button>
    </form>
    <button id="agRetry" type="button" hidden></button>
    <button id="agOut" type="button" class="ghost" hidden></button>
    <div class="err" id="agErr" role="alert"></div>
  </div>`;
  document.body.appendChild(box);
  const $ = (s) => box.querySelector(s);

  $('#agTitle').textContent = 'REVEA PANEL';
  function show(step, sub, err) {
    box.hidden = false;
    for (const [id, st] of [['#agLoginF', 'login'], ['#agNewF', 'new'], ['#agCodeF', 'code'], ['#agRetry', 'retry']]) $(id).hidden = step !== st;
    $('#agOut').hidden = step !== 'code' && step !== 'denied';
    $('#agSub').textContent = sub; $('#agErr').textContent = err || '';
    $('#agEmail').placeholder = T('E-posta adresin', 'Your email');
    $('#agPass').placeholder = $('#agNew1').placeholder = T('Şifre', 'Password');
    $('#agNew2').placeholder = T('Şifre (tekrar)', 'Password (again)');
    $('#agCode').placeholder = T('6 haneli kod', '6-digit code');
    for (const id of ['#agEmail', '#agPass', '#agNew1', '#agNew2', '#agCode']) $(id).setAttribute('aria-label', $(id).placeholder);
    $('#agLoginF button').textContent = T('Giriş yap', 'Sign in');
    $('#agLoginF .hint').textContent = T('Şifreni unuttuysan panel sahibinden yeni davet bağlantısı iste.', 'Forgot your password? Ask the panel owner for a new invite link.');
    $('#agNewF .hint').textContent = T('En az 12 karakter: büyük harf, küçük harf, rakam ve işaret (ör. ! ? -). Adını kullanma.', 'At least 12 characters with upper case, lower case, a digit and a symbol (e.g. ! ? -). Do not use your name.');
    $('#agNewF button').textContent = T('Şifreyi kaydet', 'Save password');
    $('#agCodeF button').textContent = T('Onayla', 'Confirm');
    $('#agRetry').textContent = T('Tekrar dene', 'Try again');
    $('#agOut').textContent = T('Çıkış', 'Sign out');
    const f = { login: '#agEmail', new: '#agNew1', code: '#agCode' }[step];
    if (f) $(f).focus();
  }
  const OFFLINE = () => T('Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.', 'Could not connect. Check your internet and try again.');
  const login = (err) => show('login', T('E-posta ve şifrenle gir.', 'Sign in with your email and password.'), err);
  const fail = (e, msg) => (e && e.status === 429 ? T('Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.', 'Too many attempts. Wait a little and try again.') : !e || !e.status || e.status >= 500 ? OFFLINE() : msg);
  // Form gönderilirken düğmeyi kilitler; fn hata metni döndürürse gösterir
  const onSubmit = (id, fn) => $(id).addEventListener('submit', async (e) => {
    e.preventDefault(); $('#agErr').textContent = '';
    const b = $(id + ' button'); b.disabled = true;
    try { const m = await fn(); if (m) $('#agErr').textContent = m; } catch (_) { $('#agErr').textContent = OFFLINE(); } finally { b.disabled = false; }
  });
  async function passLogin(email, password) {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return fail(error, T('E-posta ya da şifre yanlış.', 'Wrong email or password.'));
    forget(); // kişisel girişe geçen cihaz ortak bağlantıya geri dönmez
    $('#agPass').value = $('#agNew1').value = $('#agNew2').value = '';
    await check();
  }
  onSubmit('#agLoginF', () => passLogin($('#agEmail').value.trim(), $('#agPass').value));

  /* ---------- Davet: şifre belirleme ---------- */
  let INV = (location.hash.match(/^#davet=([a-f0-9]{64})$/) || [])[1] || '';
  const invBad = () => T('Davet bağlantısı geçersiz ya da süresi dolmuş. Panel sahibinden yenisini iste.', 'This invite link is not valid or has expired. Ask the panel owner for a new one.');
  async function invite(body) {
    const { data, error } = await sb.functions.invoke('uyelik', { body: { action: 'kabul', token: INV, ...body } });
    if (!error) return data;
    const st = error.context && error.context.status;
    return { error: st === 403 ? 'invite' : st === 400 ? 'weak' : 'net' };
  }
  async function openInvite() {
    const r = await invite({});
    if (r.error === 'net') return show('retry', '', OFFLINE());
    history.replaceState(null, '', '/'); // anahtar adres çubuğunda ve geçmişte kalmasın
    if (r.error) { INV = ''; return check(invBad()); }
    $('#agNewEmail').value = r.email;
    show('new', T('Kendine bir şifre belirle.', 'Choose your password.'));
  }
  onSubmit('#agNewF', async () => {
    const p = $('#agNew1').value;
    if (p !== $('#agNew2').value) return T('Şifreler aynı değil.', 'The passwords do not match.');
    const r = await invite({ password: p });
    if (r.error) return r.error === 'weak' ? T('Şifre kurallara uymuyor.', 'The password does not meet the rules.') : r.error === 'invite' ? invBad() : OFFLINE();
    INV = '';
    await sb.auth.signOut({ scope: 'local' }); // bu cihazdaki ortak oturum kapanır
    const m = await passLogin(r.email, p);
    if (m) login(m);
  });

  /* ---------- İki aşamalı doğrulama ---------- */
  let factor = '';
  async function mfa() {
    const { data, error } = await sb.auth.mfa.listFactors();
    if (error) return show('retry', '', OFFLINE());
    const ok = data.totp[0];
    $('#agQr').hidden = $('#agSecP').hidden = !!ok; $('#agCode').value = '';
    if (ok) { factor = ok.id; return show('code', T('Telefonundaki doğrulama uygulamasında görünen 6 haneli kodu yaz.', 'Enter the 6-digit code from your authenticator app.')); }
    for (const f of data.all) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id }); // yarım kalmış kurulum
    const en = await sb.auth.mfa.enroll({ factorType: 'totp', issuer: 'REVEA PANEL', friendlyName: 'panel-' + Date.now() });
    if (en.error) return show('retry', '', OFFLINE());
    factor = en.data.id;
    $('#agQr').src = en.data.totp.qr_code; $('#agSec').textContent = en.data.totp.secret;
    $('#agSecP span').textContent = T('Kareyi okutamıyorsan uygulamaya bu anahtarı elle yaz. Kimseyle paylaşma:', 'If you cannot scan it, type this key into the app. Do not share it:');
    show('code', T('Son adım: telefonuna Google Authenticator uygulamasını kur, bu kareyi okut, sonra uygulamadaki 6 haneli kodu yaz.', 'Last step: install Google Authenticator on your phone, scan this square, then enter the 6-digit code from the app.'));
  }
  onSubmit('#agCodeF', async () => {
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor, code: $('#agCode').value.replace(/\s/g, '') });
    $('#agCode').value = '';
    if (error) return fail(error, T('Kod yanlış ya da süresi doldu.', 'Wrong or expired code.'));
    $('#agQr').removeAttribute('src'); $('#agSec').textContent = '';
    await check();
  });
  $('#agRetry').addEventListener('click', () => { keyTried = false; start(); });
  $('#agOut').addEventListener('click', () => window.reveaSignOut());

  let opened = false;
  const claims = (t) => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (_) { return {}; } };
  async function check(err) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) {
      if (KEY && !keyTried && await keyLogin()) return check(err);
      if (KEY && !keyBad) return show('retry', '', OFFLINE());
      return login(err || (keyBad ? T('Ortak giriş bağlantısı artık çalışmıyor. Kendi e-posta ve şifrenle gir.', 'The shared sign-in link no longer works. Sign in with your own email and password.') : ''));
    }
    const c = claims(session.access_token), me = (session.user.email || '').toLowerCase();
    // Şifreyle giren herkesten kod istenir; asıl engel veritabanındadır (my_role)
    if (c.aal !== 'aal2' && (c.amr || []).some((x) => x.method === 'password')) return mfa();
    const { data, error } = await sb.from('members').select('role,name,mfa_required').eq('email', me).maybeSingle();
    if (error) return show('retry', '', OFFLINE());
    if (data && data.mfa_required && c.aal !== 'aal2') return ended(); // ortak bağlantı kapatılmış
    if (!data) return c.aal === 'aal2' ? show('denied', T('Bu hesabın panele erişimi yok. Panel sahibinden davet iste.', 'This account has no access. Ask the panel owner for an invite.')) : ended();
    box.hidden = true;
    window.REVEA_USER = { email: me, role: data.role, personal: c.aal === 'aal2' };
    const who = document.getElementById('whoami');
    let nm = '';
    try { if (data.name && c.aal === 'aal2') localStorage.setItem('reveaName', data.name); nm = localStorage.getItem('reveaName') || ''; } catch (_) {}
    if (who) { who.hidden = false; who.querySelector('span').textContent = nm || me; }
    if (!opened) {
      opened = true; window.__reveaDbReady();
      const files = ['home.js', 'ship.js', 'report.js', 'tasks.js'];
      if (data.role === 'owner') files.push('people.js', 'reports.js');
      for (const f of files) { const hs = document.createElement('script'); hs.async = false; hs.src = '/' + f + '?v=' + window.REVEA_V; document.body.appendChild(hs); }
    }
  }
  // Erişimi kalmamış eski oturum: kapat, giriş ekranına dön
  async function ended() { await sb.auth.signOut({ scope: 'local' }); return check(); }
  const start = () => (INV ? openInvite() : check()).catch(() => show('retry', '', OFFLINE()));
  let leaving = false;
  window.reveaSignOut = async () => { leaving = true; forget(); await sb.auth.signOut({ scope: 'local' }); location.href = '/'; };
  // Oturum başka yerden kapatılırsa: ortak bağlantı hâlâ açıksa sessizce yenilenir, değilse giriş ekranı gelir
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT' && opened && !leaving) setTimeout(() => { keyTried = false; check().catch(() => {}); }, 0); });
  // Panel açıkken davet bağlantısına basılırsa (adresin yalnızca # sonrası değişir)
  addEventListener('hashchange', () => { if (/^#davet=/.test(location.hash)) location.reload(); });
  start();
})();
