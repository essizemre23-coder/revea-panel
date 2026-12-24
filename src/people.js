// Revea panel — Kişiler penceresi (yalnızca panel sahibi): davet, çıkarma, ortak bağlantıyı kapatma.
(function () {
  const sb = window.sb;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = (tr, en, zh) => { let l = 'tr'; try { l = localStorage.getItem('stokLang') || 'tr'; } catch (_) {} return l === 'en' ? en : l === 'zh' ? zh : tr; };
  const btn = document.getElementById('pplBtn');
  if (!btn) return;
  btn.hidden = false; document.getElementById('pplSep').hidden = false;
  btn.textContent = L('Kişiler', 'People', '人员');

  const st = document.createElement('style');
  st.textContent = `
  #ppl{border:0;border-radius:16px;padding:20px;width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;color:#0f1f3d;background:#fff;font:16px/1.5 Inter,system-ui,sans-serif}
  #ppl::backdrop{background:rgba(8,18,38,.6)}
  #ppl h2{margin:0;font-size:22px} #ppl h3{margin:18px 0 6px;font-size:16px} #ppl p{margin:4px 0}
  #ppl .top{display:flex;justify-content:space-between;align-items:center;gap:12px}
  #ppl .row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #e3e8f1}
  #ppl .row b,#ppl .row small{display:block;overflow-wrap:anywhere} #ppl small{color:#56627a}
  #ppl .acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
  #ppl form{display:grid;gap:8px;padding:0;margin:0}
  #ppl input,#ppl select{min-height:46px;border:1px solid #b8c2d4;border-radius:10px;padding:0 12px;font:inherit;background:#fff;color:inherit;width:100%;box-sizing:border-box}
  #ppl button{min-height:44px;border-radius:10px;border:1px solid #b8c2d4;background:#fff;color:#0f1f3d;font:inherit;font-weight:600;padding:0 14px}
  #ppl button.main{background:#0f1f3d;color:#fff;border-color:#0f1f3d} #ppl button.red{color:#b00020;border-color:#e2a3ad}
  #ppl button:disabled{opacity:.5}
  #ppl .box{background:#f2f5fa;border-radius:12px;padding:12px;margin-top:12px;display:grid;gap:8px} #ppl .msg{color:#b00020;min-height:1.5em}`;
  document.head.appendChild(st);
  const d = document.createElement('dialog'); d.id = 'ppl'; d.setAttribute('aria-label', L('Kişiler', 'People', '人员')); document.body.appendChild(d);

  async function call(body) {
    const { data, error } = await sb.functions.invoke('uyelik', { body });
    if (error) throw new Error((error.context && error.context.status === 400 && L('Bilgileri kontrol et.', 'Check the details.', '请检查填写的信息。')) || L('İşlem yapılamadı, tekrar dene.', 'That did not work. Try again.', '操作失败，请重试。'));
    return data;
  }
  const roleName = (r) => (r === 'owner' ? L('Panel sahibi', 'Owner', '所有者') : r === 'viewer' ? L('Yalnızca görür', 'View only', '仅查看') : L('Görür ve değiştirir', 'Can edit', '可查看和编辑'));
  let link = null, note = '';

  function paint(r) {
    const waiting = r.kisiler.filter((k) => !k.hazir).length, me = r.kisiler.find((k) => k.ben) || {};
    d.innerHTML = `<div class="top"><h2>${esc(L('Kişiler', 'People', '人员'))}</h2><button data-a="x">${esc(L('Kapat', 'Close', '关闭'))}</button></div>
    ${link ? `<div class="box"><b>${esc(link.email)}</b><p>${esc(L('Bu bağlantıyı yalnızca bu kişiye gönder. 48 saat geçerli, bir kez kullanılır.', 'Send this link only to this person. It works once, within 48 hours.', '仅将此链接发送给此人。48 小时内有效，只能使用一次。'))}</p>
      <input readonly aria-label="${esc(L('Davet bağlantısı', 'Invite link', '邀请链接'))}" value="${esc(link.url)}"><button class="main" data-a="copy">${esc(L('Bağlantıyı kopyala', 'Copy link', '复制链接'))}</button></div>` : ''}
    <h3>${esc(L('Paneli kullananlar', 'Who can sign in', '可登录人员'))}</h3>
    ${r.kisiler.map((k) => `<div class="row"><div><b>${esc(k.name || k.email)}</b><small>${esc(k.name ? k.email + ' · ' : '')}${esc(roleName(k.role))} · ${esc(k.hazir ? L('Girişi hazır', 'Sign-in ready', '登录已就绪') : L('Girişini henüz kurmadı', 'Not set up yet', '尚未完成设置'))}</small></div>
      <div class="acts">${k.ben ? `<button data-a="self" class="${k.hazir ? '' : 'main'}">${esc(k.hazir ? L('Girişimi sıfırla', 'Reset my sign-in', '重置我的登录') : L('Kendi girişimi kur', 'Set up my sign-in', '设置我的登录'))}</button>` : k.role === 'owner' ? '' : `<button data-a="again" data-e="${esc(k.email)}">${esc(L('Yeni bağlantı', 'New link', '新链接'))}</button><button class="red" data-a="del" data-e="${esc(k.email)}">${esc(L('Çıkar', 'Remove', '移除'))}</button>`}</div></div>`).join('')}
    <h3>${esc(L('Kişi ekle', 'Add a person', '添加人员'))}</h3>
    <form><input name="n" required minlength="2" maxlength="60" autocomplete="off" placeholder="${esc(L('Ad Soyad', 'Full name', '姓名'))}" aria-label="${esc(L('Ad Soyad', 'Full name', '姓名'))}"><input name="e" type="email" required autocomplete="off" placeholder="${esc(L('E-posta', 'Email', '邮箱'))}" aria-label="${esc(L('E-posta', 'Email', '邮箱'))}">
      <select name="r" aria-label="${esc(L('Yetki', 'Access', '权限'))}"><option value="editor">${esc(roleName('editor'))}</option><option value="viewer">${esc(roleName('viewer'))}</option></select><button class="main">${esc(L('Davet bağlantısı oluştur', 'Create invite link', '创建邀请链接'))}</button></form>
    ${r.eskiAcik ? `<div class="box"><b>${esc(L('Ortak giriş bağlantısı açık', 'The shared link is still on', '共享登录链接仍处于开启状态'))}</b><p>${esc(!r.aal2 ? L('Kapatmak için önce kendi girişini kur ve onunla gir.', 'To turn it off, first set up your own sign-in and use it.', '要关闭它，请先设置并使用您自己的登录方式。') : waiting ? L(`${waiting} kişi girişini henüz kurmadı. Şimdi kapatırsan kurana kadar giremezler.`, `${waiting} not set up yet. They cannot sign in until they finish.`, `还有 ${waiting} 人尚未完成设置，关闭后需完成设置才能登录。`) : L('Herkes hazır, kapatabilirsin.', 'Everyone is ready. You can turn it off.', '所有人已就绪，可以关闭。'))}</p>
      <button class="red" data-a="close" ${r.aal2 ? '' : 'disabled'}>${esc(L('Ortak bağlantıyı kapat', 'Turn off the shared link', '关闭共享链接'))}</button></div>` : ''}
    <p class="msg" role="alert">${esc(note)}</p>`;
    note = '';
  }
  async function load() { paint(await call({ action: 'liste' })); }
  const invite = async (email, name, role) => { const r = await call({ action: 'davet', email, name, role }); return location.origin + '/#davet=' + r.token; };
  async function run(fn) {
    for (const b of d.querySelectorAll('button')) b.disabled = true;
    try { await fn(); } catch (e) { note = e.message; }
    try { await load(); } catch (e) { d.innerHTML = `<p class="msg" role="alert">${esc(e.message)}</p><button data-a="x">${esc(L('Kapat', 'Close', '关闭'))}</button>`; }
  }
  btn.addEventListener('click', (e) => { e.preventDefault(); link = null; d.innerHTML = `<p>${esc(L('Yükleniyor…', 'Loading…', '加载中…'))}</p>`; d.showModal(); run(async () => {}); });
  d.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target, email = f.elements.e.value.trim().toLowerCase(), name = f.elements.n.value.trim(), role = f.elements.r.value;
    run(async () => { link = { email, url: await invite(email, name, role) }; });
  });
  d.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const a = b.dataset.a, email = b.dataset.e;
    if (a === 'x') return d.close();
    if (a === 'copy') { try { await navigator.clipboard.writeText(link.url); b.textContent = L('Kopyalandı', 'Copied', '已复制'); } catch (_) { d.querySelector('.box input').select(); } return; }
    if (a === 'self') {
      if (!confirm(L('Yeni bir şifre belirleyip telefonuna doğrulama uygulaması kuracaksın. Telefonun yanında mı?', 'You will choose a new password and set up an authenticator app. Do you have your phone?', '您将设置新密码并在手机上安装验证器应用。手机在身边吗？'))) return;
      return run(async () => { history.replaceState(null, '', await invite(window.REVEA_USER.email)); location.reload(); });
    }
    if (a === 'again') return run(async () => { link = { email, url: await invite(email) }; });
    if (a === 'del') { if (confirm(L(`${email} panelden çıkarılsın mı? Erişimi hemen kesilir.`, `Remove ${email}? Access ends right away.`, `要移除 ${email} 吗？其访问权限将立即终止。`))) run(() => call({ action: 'cikar', email })); return; }
    if (a === 'close' && confirm(L('Ortak bağlantı kapansın mı? Onunla giren bütün cihazlar çıkar, herkes kendi girişini kullanır.', 'Turn off the shared link? Every device using it is signed out and everyone uses their own sign-in.', '要关闭共享链接吗？所有使用它的设备将退出，之后每个人都需使用自己的登录方式。'))) run(() => call({ action: 'eskiyi-kapat' }));
  });
})();
