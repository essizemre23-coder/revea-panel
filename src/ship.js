// Revea panel — Siparişlerden takip no girip Etsy'ye gönderme, REVEA PANEL başlığı ve başlık bilgi şeridi.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let lang = 'tr';
  try { lang = localStorage.getItem('stokLang') || 'tr'; } catch (_) {}
  const L = (tr, en, zh) => (lang === 'en' ? en : lang === 'zh' ? zh : tr);
  const sb = window.sb;

  /* ---------- Başlık: REVEA PANEL ---------- */
  const h1 = $('header h1');
  if (h1) h1.textContent = 'REVEA PANEL';
  document.title = 'REVEA PANEL';

  /* ---------- Stil ---------- */
  const st = document.createElement('style');
  st.textContent = `
  header h1{letter-spacing:.02em}
  .hInfo{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .hInfo span{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#c6d1e8;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:4px 10px;font-variant-numeric:tabular-nums;white-space:nowrap}
  .hInfo b{color:#fff;font-weight:700}
  .hInfo i{width:7px;height:7px;border-radius:50%;background:#1f9d5c;display:inline-block}
  .hInfo i.bad{background:#ff5a6a}
  .shipBtn{border:0!important;background:var(--navy)!important;color:#fff!important;border-radius:8px;min-height:36px;padding:0 12px;font-size:13px;font-weight:700;cursor:pointer}
  .shipF{display:grid;gap:6px;margin-top:6px;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--panel)}
  .shipF input,.shipF select{min-height:40px;border:1px solid var(--line);border-radius:9px;padding:0 10px;background:var(--bg);color:var(--ink);font-size:16px;width:100%}
  .shipF .row{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .shipF .go{min-height:40px;border:0;border-radius:9px;background:#1f7a4d;color:#fff;font-weight:800;font-size:14px;cursor:pointer}
  .shipF .go[disabled]{opacity:.6}
  .shipF small{color:var(--mute);font-size:12px;line-height:1.35}
  .shipF .msg{font-size:13px;font-weight:700}
  .shipF .msg.ok{color:#1f7a4d}.shipF .msg.err{color:var(--red)}
  `;
  document.head.appendChild(st);

  /* ---------- Başlık bilgi şeridi ---------- */
  let rates = { TRY: 51.24, CNY: 6.70 }, syncs = { Etsy: {}, Amazon: {}, Craksi: {} };
  const strip = document.createElement('div');
  strip.className = 'hInfo';
  const who = $('#whoami');
  (who && who.parentNode ? who.parentNode : $('header .wrap > div')).insertBefore(strip, who ? who.nextSibling : null);
  const clock = (tz) => new Date().toLocaleTimeString('tr-TR', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
  function renderStrip() {
    const okOf = (s) => s.run && Date.now() - s.run < 2 * 3600 * 1000 && !(s.err > s.run);
    const fmt = (v, d) => (+v || 0).toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
    strip.innerHTML =
      `<span>🇹🇷 ${esc(L('İstanbul', 'Istanbul', '伊斯坦布尔'))} <b>${clock('Europe/Istanbul')}</b></span>` +
      `<span>🇨🇳 ${esc(L('Çin', 'China', '中国'))} <b>${clock('Asia/Shanghai')}</b></span>` +
      `<span>🇺🇸 ${esc(L('New York', 'New York', '纽约'))} <b>${clock('America/New_York')}</b></span>` +
      `<span>💵 1$ = <b>${fmt(rates.TRY, 2)} ₺</b> · <b>${fmt(rates.CNY, 2)} ¥</b></span>` +
      Object.entries(syncs).map(([n, s]) => { const ok = okOf(s); return `<span><i class="${ok || !s.run ? '' : 'bad'}"></i>${n} ${esc(!s.run ? '…' : ok ? L('bağlı', 'connected', '已连接') : L('kontrol et', 'check', '请检查'))}</span>`; }).join('');
  }
  renderStrip();
  setInterval(renderStrip, 30000);

  /* ---------- Siparişlerde "Takip no gir" ---------- */
  const CARRIERS = ['YunExpress', 'Sunyou', '4PX', 'Yanwen', 'Cainiao', 'China Post', 'USPS', 'UPS', 'FedEx', 'DHL', 'Royal Mail', 'Evri', 'Canada Post', 'Australia Post'];
  let lastCarrier = 'YunExpress';
  try { lastCarrier = localStorage.getItem('reveaCarrier') || 'YunExpress'; } catch (_) {}
  const openForms = new Map(); // sipariş no -> { code, carrier, other }

  const AMZ = (id) => /^\d{3}-\d{7}-\d{7}$/.test(String(id));
  const CRK = (id) => /^CRK-\d+$/.test(String(id));
  function formHtml(id) {
    const s = openForms.get(id) || {};
    const car = s.carrier || lastCarrier;
    const opts = CARRIERS.map((c) => `<option${c === car ? ' selected' : ''}>${esc(c)}</option>`).join('') + `<option value="__other"${car === '__other' ? ' selected' : ''}>${esc(L('Diğer…', 'Other…', '其他…'))}</option>`;
    return `<form class="shipF" data-id="${esc(id)}">
      <input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${esc(L('Takip numarası', 'Tracking number', '追踪号'))}" value="${esc(s.code || '')}" required>
      <div class="row"><select name="carrier">${opts}</select><input name="other" placeholder="${esc(L('Kargo firması', 'Carrier name', '快递公司'))}" value="${esc(s.other || '')}" ${car === '__other' ? '' : 'hidden'}></div>
      <button class="go" type="submit">${esc(CRK(id) ? L("Craksi'ye (Shopify) gönder", 'Send to Craksi (Shopify)', '发送到 Craksi') : AMZ(id) ? L("Amazon'a gönder", 'Send to Amazon', '发送到 Amazon') : L("Etsy'ye gönder", 'Send to Etsy', '发送到 Etsy'))}</button>
      <small>${esc(CRK(id) ? L("Sipariş Shopify'da \"gönderildi\" olur ve müşteriye Shopify'dan kargo e-postası gider.", "The order is marked as fulfilled in Shopify and the customer gets Shopify's shipping email.", '订单将在 Shopify 标记为已发货。') : AMZ(id) ? L("Sipariş Amazon'da \"kargolandı\" olur ve müşteriye Amazon'dan kargo bilgisi gider. Amazon'un onayı birkaç dakika sürebilir.", "The order is marked as shipped on Amazon and the buyer gets Amazon's shipping update. Amazon may take a few minutes to confirm.", '订单将在 Amazon 标记为已发货。确认可能需要几分钟。') : L("Sipariş Etsy'de \"kargolandı\" olur ve müşteriye Etsy'den kargo e-postası gider.", 'The order is marked as shipped on Etsy and the buyer gets Etsy\'s shipping email.', '订单将在 Etsy 标记为已发货，买家会收到 Etsy 的发货邮件。'))}</small>
      <div class="msg" role="status"></div></form>`;
  }

  function decorate() {
    const list = $('#olist'); if (!list) return;
    for (const row of list.querySelectorAll('.or.s-prep, .or.s-late')) {
      const a = row.querySelector('.oid a'); const trk = row.querySelector('.trk');
      if (!a || !trk || trk.querySelector('.shipBtn, .shipF')) continue;
      const id = (a.textContent.match(/\d{3}-\d{7}-\d{7}/) || a.textContent.match(/CRK-\d+/) || a.textContent.match(/\d{6,}/) || [])[0]; if (!id) continue;
      if (openForms.has(id)) { trk.insertAdjacentHTML('beforeend', formHtml(id)); continue; }
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'shipBtn'; b.dataset.id = id;
      b.textContent = '🚚 ' + L('Takip no gir', 'Add tracking', '填写追踪号');
      trk.appendChild(b);
    }
  }
  const list = $('#olist');
  if (list) {
    new MutationObserver(() => decorate()).observe(list, { childList: true });
    decorate();
    list.addEventListener('click', (e) => {
      const b = e.target.closest('.shipBtn'); if (!b) return;
      const id = b.dataset.id; openForms.set(id, {});
      b.insertAdjacentHTML('afterend', formHtml(id)); b.remove();
      const f = list.querySelector(`.shipF[data-id="${id}"]`); f && f.querySelector('input[name=code]').focus();
    });
    list.addEventListener('input', (e) => {
      const f = e.target.closest('.shipF'); if (!f) return;
      const s = openForms.get(f.dataset.id) || {};
      s.code = f.code.value; s.carrier = f.carrier.value; s.other = f.other.value; openForms.set(f.dataset.id, s);
    });
    list.addEventListener('change', (e) => {
      const f = e.target.closest('.shipF'); if (!f || e.target.name !== 'carrier') return;
      f.other.hidden = f.carrier.value !== '__other';
      const s = openForms.get(f.dataset.id) || {}; s.carrier = f.carrier.value; openForms.set(f.dataset.id, s);
      if (!f.other.hidden) f.other.focus();
    });
    list.addEventListener('submit', async (e) => {
      const f = e.target.closest('.shipF'); if (!f) return;
      e.preventDefault();
      const id = f.dataset.id;
      const code = f.code.value.replace(/\s+/g, '').toUpperCase();
      const carrier = f.carrier.value === '__other' ? f.other.value.trim() : f.carrier.value;
      const msg = f.querySelector('.msg'); msg.className = 'msg';
      if (!/^[A-Z0-9-]{6,40}$/.test(code)) { msg.classList.add('err'); msg.textContent = L('Takip numarası geçersiz görünüyor.', 'The tracking number looks invalid.', '追踪号似乎无效。'); return; }
      if (!carrier) { msg.classList.add('err'); msg.textContent = L('Kargo firmasını yaz.', 'Enter the carrier.', '请输入快递公司。'); return; }
      const btn = f.querySelector('.go'); btn.disabled = true; msg.textContent = L('Gönderiliyor…', 'Sending…', '发送中…');
      try {
        const { data, error } = CRK(id)
          ? await sb.functions.invoke('shopify-sync', { body: { mode: 'ship', order_id: id, tracking: code, carrier } })
          : AMZ(id)
          ? await sb.functions.invoke('amazon-sync', { body: { mode: 'ship', order_id: id, tracking: code, carrier } })
          : await sb.functions.invoke('ship', { body: { receipt_id: id, tracking_code: code, carrier } });
        let body = data;
        if (error && error.context && typeof error.context.json === 'function') { try { body = await error.context.json(); } catch (_) {} }
        if (body && body.ok) {
          try { if (f.carrier.value !== '__other') localStorage.setItem('reveaCarrier', f.carrier.value); } catch (_) {}
          openForms.delete(id);
          msg.classList.add('ok'); msg.textContent = '✓ ' + (CRK(id) ? L("Craksi'ye gönderildi. Sipariş Shopify'da kargolandı olarak işaretlendi.", 'Sent to Craksi. The order is marked as fulfilled in Shopify.', '已发送到 Craksi。') : AMZ(id) ? L("Amazon'a gönderildi. Amazon birkaç dakika içinde siparişi kargolandı olarak işaretler.", 'Sent to Amazon. Amazon will mark the order as shipped within a few minutes.', '已发送到 Amazon，几分钟内将标记为已发货。') : L("Etsy'ye gönderildi. Sipariş kargolandı olarak işaretlendi.", 'Sent to Etsy. The order is marked as shipped.', '已发送到 Etsy，订单已标记为已发货。'));
          return;
        }
        const err = body && body.error;
        msg.classList.add('err');
        if (body && body.ok && body.already) { msg.className = 'msg ok'; msg.textContent = '✓ ' + L('Bu takip no Etsy\'de zaten kayıtlı.', 'This tracking number is already on Etsy.', '此追踪号已在 Etsy 上。'); openForms.delete(id); return; }
        if (err === 'already') { openForms.delete(id); msg.textContent = L('Bu siparişe Etsy\'de zaten takip no girilmiş: ', 'This order already has tracking on Etsy: ', '此订单在 Etsy 上已有追踪号：') + (body.tracking || []).map((t) => `${t.carrier} ${t.code}`).join(', ') + L(' · Panel güncellendi, tekrar gönderilmedi.', ' · Panel updated, not sent again.', ' · 面板已更新，未重复发送。'); return; }
        if (err === 'busy') { msg.textContent = L('Bu siparişe şu anda başka biri takip no giriyor. Birkaç saniye sonra listeye bak.', 'Someone else is adding tracking to this order right now. Check the list in a few seconds.', '其他人正在为此订单填写追踪号，请稍后查看。'); return; }
        msg.textContent = err === 'scope' ? L('Etsy yazma izni henüz verilmedi. Panel sahibinin Etsy bağlantısını yenilemesi gerekiyor.', 'Etsy write access has not been granted yet. The panel owner needs to reconnect Etsy.', '尚未授予 Etsy 写入权限，需要面板所有者重新连接 Etsy。')
          : err === 'forbidden' ? L('Bu işlem için yetkin yok.', 'You are not allowed to do this.', '您没有权限执行此操作。')
          : L('Etsy kabul etmedi: ', 'Etsy rejected it: ', 'Etsy 拒绝：') + ((body && (body.detail || body.error)) || (error && error.message) || '?');
      } catch (x) {
        msg.classList.add('err'); msg.textContent = L('Gönderilemedi: ', 'Could not send: ', '无法发送：') + (x && x.message || x);
      } finally { btn.disabled = false; }
    });
  }

  /* ---------- Veriler ---------- */
  (async () => {
    const db = await window.reveaUse('db'); if (!db) return;
    db.doc('meta/finance').onSnapshot((s) => { const r = s.exists && s.data().rates; if (r) rates = { ...rates, ...r }; renderStrip(); }, () => {});
    for (const [n, p] of [['Etsy', 'sync'], ['Amazon', 'amazon_sync'], ['Craksi', 'shopify_sync']]) {
      db.doc('meta/' + p).onSnapshot((s) => { syncs[n].run = (s.exists && s.data().last_run) || 0; renderStrip(); }, () => {});
      db.doc('meta/' + p + '_error').onSnapshot((s) => { syncs[n].err = (s.exists && s.data().ts) || 0; renderStrip(); }, () => {});
    }
  })();
})();
