// Revea panel — Yenile butonu (tüm sekmeler), Rapor'da "Yapılacaklar" (Oscar) ve "Kargo ödemeleri".
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let lang = 'tr';
  try { lang = localStorage.getItem('stokLang') || 'tr'; } catch (_) {}
  const L = (tr, en, zh) => (lang === 'en' ? en : lang === 'zh' ? zh : tr);
  const LOC = lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'tr-TR';
  const sb = window.sb;
  const BUCKET = 'revea-files';
  const myName = () => { try { return localStorage.getItem('reveaName') || ''; } catch (_) { return ''; } };
  const myPush = () => { try { return localStorage.getItem('reveaPushId') || ''; } catch (_) { return ''; } };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const when = (ms) => new Date(ms).toLocaleString(LOC, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const usd = (v) => '$' + (+v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ---------- Stil ---------- */
  const st = document.createElement('style');
  st.textContent = `
  .rfBtn{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff;border-radius:999px;min-height:34px;padding:0 14px;font-weight:800;font-size:13px;cursor:pointer;margin-top:8px}
  .rfBtn:hover{background:rgba(255,255,255,.18)}
  .rfBtn[disabled]{opacity:.75;cursor:wait}
  .rfBtn .ic{display:inline-block;font-size:15px;line-height:1}
  .rfBtn.spin .ic{animation:rfSpin .9s linear infinite}
  @keyframes rfSpin{to{transform:rotate(360deg)}}
  .rfToast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:60;background:#0f1f3d;color:#fff;border-radius:12px;padding:12px 18px;font-weight:700;font-size:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);max-width:calc(100vw - 32px)}
  .rfToast.good{background:#1f7a4d}
  #tWrap{padding-top:16px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px}
  @media(max-width:860px){#tWrap{grid-template-columns:minmax(0,1fr);gap:12px}}
  #tWrap[hidden]{display:none}
  .tP{border:1px solid var(--line);border-radius:16px;padding:14px 16px;min-width:0;display:grid;gap:10px;align-content:start}
  .tP h3{margin:0;font-size:16px;display:flex;justify-content:space-between;gap:8px;align-items:center}
  .tP h3 small{font-size:12px;color:var(--mute);font-weight:600}
  .tAdd{display:grid;gap:6px}
  .tAdd textarea,.tAdd input[type=number],.pRow input[type=number]{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--bg);color:var(--ink);font:inherit;font-size:15px;width:100%}
  .tAdd textarea{min-height:44px;resize:vertical}
  .tAdd .bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .tAdd .go{min-height:40px;border:0;border-radius:10px;background:var(--navy);color:#fff;font-weight:800;padding:0 16px;cursor:pointer}
  .tAdd .go[disabled]{opacity:.6}
  .tList{list-style:none;margin:0;padding:0;display:grid;gap:6px}
  .tItem{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:start;padding:8px 0;border-bottom:1px solid var(--line)}
  .tItem:last-child{border-bottom:0}
  .tChk{width:34px;height:34px;border-radius:50%;border:2px solid #1f7a4d;background:transparent;color:#1f7a4d;font-size:18px;font-weight:900;cursor:pointer;display:grid;place-items:center}
  .tChk:hover{background:#e6f4ec}
  .tItem.done .tChk{background:#1f7a4d;color:#fff}
  .tItem .tx{white-space:pre-wrap;word-break:break-word;font-size:15px}
  .tItem.done .tx{text-decoration:line-through;color:var(--mute)}
  .tItem small{display:block;color:var(--mute);font-size:12px;margin-top:2px}
  .xBtn{border:0;background:transparent;color:var(--mute);font-size:16px;cursor:pointer;padding:4px 6px;border-radius:8px}
  .xBtn:hover{background:var(--panel);color:var(--red)}
  .tMore{border:0;background:transparent;color:var(--mute);font-weight:700;font-size:13px;cursor:pointer;justify-self:start;padding:4px 0}
  .tE{color:var(--mute);font-size:14px;margin:0}
  .imgBtn{display:inline-flex;align-items:center;gap:6px;min-height:40px;border:1px dashed var(--line);border-radius:10px;padding:0 12px;background:var(--panel);color:var(--ink);font-weight:700;font-size:13px;cursor:pointer}
  .imgBtn img{width:28px;height:28px;object-fit:cover;border-radius:6px}
  .amt{display:flex;align-items:center;gap:4px;border:1px solid var(--line);border-radius:10px;padding:0 8px;background:var(--bg);min-height:40px}
  .amt b{color:var(--mute)}
  .amt input{border:0!important;padding:0!important;width:90px!important;min-height:38px;background:transparent!important}
  .pSum{display:flex;gap:6px;flex-wrap:wrap}
  .pSum span{font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;background:var(--panel)}
  .pSum .g{background:#e6f4ec;color:#1f7a4d}.pSum .r{background:#fde8ea;color:var(--red)}
  .pRow{display:grid;grid-template-columns:180px minmax(0,1fr);gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}
  .pRow:last-child{border-bottom:0}
  .pRow .th{width:180px;height:180px;border-radius:12px;border:1px dashed var(--line);background:var(--panel) center/contain no-repeat;display:grid;place-items:center;font-size:30px;cursor:pointer;color:var(--mute);padding:0}
  .pRow .th.has{border-style:solid}
  @media(max-width:520px){.pRow{grid-template-columns:1fr}.pRow .th{width:100%;height:240px}}
  .tHero{grid-column:1/-1;text-align:center;margin:4px 0 2px;font-size:clamp(26px,5vw,38px);font-weight:800;letter-spacing:-.01em}
  .tEdit{display:grid;gap:6px}
  .tEdit textarea{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--bg);color:var(--ink);font:inherit;font-size:15px;width:100%;min-height:60px;resize:vertical}
  .tEdit .bar{display:flex;gap:6px}
  .tEdit button{min-height:36px;border-radius:9px;padding:0 14px;font-weight:800;cursor:pointer;border:1px solid var(--line);background:var(--bg);color:var(--ink)}
  .tEdit button.sv{background:var(--navy);color:#fff;border-color:var(--navy)}
  .pRow .tx{white-space:pre-wrap;word-break:break-word;font-size:14px}
  .pRow .meta{color:var(--mute);font-size:12px}
  .pRow .ctl{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px}
  .pOk,.pNo{width:40px;height:40px;border-radius:10px;font-size:20px;font-weight:900;cursor:pointer;display:grid;place-items:center}
  .pOk{border:2px solid #1f7a4d;color:#1f7a4d;background:transparent}
  .pNo{border:2px solid var(--red);color:var(--red);background:transparent}
  .pRow.approved .pOk{background:#1f7a4d;color:#fff}
  .pRow.rejected .pNo{background:var(--red);color:#fff}
  .pRow.approved{background:linear-gradient(90deg,rgba(31,122,77,.07),transparent)}
  .pRow.rejected{background:linear-gradient(90deg,rgba(208,2,27,.06),transparent)}
  .pSt{font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:var(--panel);color:var(--mute)}
  .pRow.approved .pSt{background:#1f7a4d;color:#fff}.pRow.rejected .pSt{background:var(--red);color:#fff}
  .udN{justify-self:start;min-height:40px;border:0;border-radius:10px;background:var(--navy);color:#fff;font-weight:800;padding:0 16px;cursor:pointer}
  .udR{display:grid;grid-template-columns:190px 90px minmax(0,1fr) 210px minmax(0,1fr);gap:12px;align-items:center;padding:9px 0 9px 10px;border-bottom:1px solid var(--line);border-left:4px solid #e0a100;font-size:14px}
  .udR.k{border-left-color:var(--red)}
  .udR code{word-break:break-all;font-size:13px}
  .udR small{display:block;color:var(--mute);font-size:12px}
  @media(max-width:860px){.udR{grid-template-columns:1fr auto}.udR>:nth-child(n+3){grid-column:1/-1}}
  .pLb{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.85);display:grid;place-items:center;padding:16px}
  .pLb img{max-width:100%;max-height:100%;border-radius:8px}
  `;
  document.head.appendChild(st);

  function toast(msg, ok) {
    const t = document.createElement('div');
    t.className = 'rfToast' + (ok ? ' good' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
  }

  /* ---------- 1) Yenile butonu (başlıkta, her sekmede) ---------- */
  // Diğer dosyalar (ship.js, report.js) farklı sırayla yüklenebilir: başlık şeridini ve Rapor sayfasını bekle.
  const until = (fn, ms = 8000) => new Promise((r) => { const t0 = Date.now(); (function k() { const v = fn(); if (v || Date.now() - t0 > ms) r(v); else setTimeout(k, 100); })(); });
  (async () => {
  await until(() => $('.hInfo') && $('#vReport'));
  const nr = $('#nReport'); if (nr) nr.textContent = 'For Oscar ❤️';
  const rf = document.createElement('button');
  rf.type = 'button'; rf.className = 'rfBtn'; rf.id = 'rfBtn';
  rf.innerHTML = `<span class="ic">⟳</span><span class="lb2">${esc(L('Yenile', 'Refresh', '刷新'))}</span>`;
  const strip = $('.hInfo');
  const host = strip ? strip.parentNode : ($('header .wrap > div') || $('header'));
  host.insertBefore(rf, strip ? strip.nextSibling : null);
  rf.addEventListener('click', async () => {
    rf.disabled = true; rf.classList.add('spin');
    rf.querySelector('.lb2').textContent = L('Etsy, Amazon ve Craksi güncelleniyor…', 'Updating Etsy, Amazon and Craksi…', '正在更新 Etsy、Amazon 和 Craksi…');
    // Üç mağaza aynı anda güncellenir; biri başarısız ya da geç kalırsa adı sayfa yenilenince söylenir
    const left = new Set(['Etsy', 'Amazon', 'Craksi']);
    const run = (name, fn, body) => sb.functions.invoke(fn, { body }).then((r) => { if (r && !r.error) left.delete(name); }).catch(() => {});
    await Promise.race([Promise.all([run('Etsy', 'sync', { mode: 'fast', force: true }), run('Craksi', 'shopify-sync', {}), run('Amazon', 'amazon-sync', {})]), new Promise((r) => setTimeout(r, 25000))]);
    try { sessionStorage.setItem('reveaRefreshed', left.size ? [...left].join(', ') : '1'); } catch (_) {}
    location.reload();
  });
  try {
    const res = sessionStorage.getItem('reveaRefreshed');
    if (res) { sessionStorage.removeItem('reveaRefreshed'); setTimeout(() => (res === '1' ? toast('✓ ' + L('Etsy, Amazon ve Craksi güncellendi', 'Etsy, Amazon and Craksi updated', 'Etsy、Amazon 和 Craksi 已更新'), true) : toast(L('Şu an güncellenemedi: ', 'Could not update now: ', '暂时无法更新：') + res + L('. Birkaç dakikada bir otomatik denenir.', '. It retries automatically every few minutes.', '。系统每隔几分钟会自动重试。'))), 600); }
  } catch (_) {}

  /* ---------- Rapor'da iki bölüm ---------- */
  const view = $('#vReport'); if (!view) return;
  const wrap = document.createElement('div');
  wrap.className = 'wrap'; wrap.id = 'tWrap';
  view.insertBefore(wrap, $('#rWrap'));
  wrap.innerHTML = `
    <h2 class="tHero">For Oscar ❤️</h2>
    <section class="tP" id="udP" style="grid-column:1/-1">
      <h3>📦 ${esc(L('Uzun süredir teslim edilmeyenler', 'Long undelivered orders', '长期未送达的包裹'))}<small id="udCnt"></small></h3>
      <button type="button" class="udN" id="udN" hidden>🔔 ${esc(L('Bu listeyi her gün bildirim olarak al', 'Get this list as a daily notification', '点击这里开启每日通知'))}</button>
      <div id="udL"></div>
    </section>
    <section class="tP" id="todoP">
      <h3>📋 ${esc(L('Yapılacaklar · Oscar', 'To-do · Oscar', '待办事项 · Oscar'))}<small id="todoCnt"></small></h3>
      <form class="tAdd" id="todoF">
        <textarea name="t" rows="2" placeholder="${esc(L('Yeni iş yaz… (Oscar için Çince ya da İngilizce yazmak daha iyi)', 'New task…', '新任务…'))}" required></textarea>
        <div class="bar"><button class="go" type="submit">＋ ${esc(L('Ekle', 'Add', '添加'))}</button></div>
      </form>
      <ul class="tList" id="todoL"></ul>
      <button type="button" class="tMore" id="todoMore" hidden></button>
      <ul class="tList" id="todoD" hidden></ul>
    </section>
    <section class="tP" id="payP">
      <h3>💵 ${esc(L('Kargo ödemeleri', 'Shipping payments', '运费付款'))}<small id="payCnt"></small></h3>
      <form class="tAdd" id="payF">
        <textarea name="t" rows="2" placeholder="${esc(L('Kargo bilgileri ve isimler…', 'Shipment details and names…', '快递信息和收件人姓名…'))}"></textarea>
        <div class="bar">
          <label class="imgBtn" id="payImgL"><span id="payImgPrev">📷</span> ${esc(L('Görsel', 'Photo', '图片'))}<input type="file" accept="image/*" name="img" hidden></label>
          <span class="amt"><b>$</b><input type="number" name="amt" step="0.01" min="0" inputmode="decimal" placeholder="0.00" aria-label="${esc(L('Tutar (dolar)', 'Amount (USD)', '金额（美元）'))}"></span>
          <button class="go" type="submit">＋ ${esc(L('Ekle', 'Add', '添加'))}</button>
        </div>
      </form>
      <div id="payL"></div>
    </section>`;
  const sync = () => { wrap.hidden = view.hidden; };
  new MutationObserver(sync).observe(view, { attributes: true, attributeFilter: ['hidden'] });
  sync();

  let todos = [], pays = [], showDone = false, editId = '', draft = '';

  /* ---------- 2) Yapılacaklar ---------- */
  function renderTodos() {
    const open = todos.filter((t) => !t.done).sort((a, b) => (a.created || 0) - (b.created || 0));
    const done = todos.filter((t) => t.done).sort((a, b) => (b.done_at || 0) - (a.done_at || 0)).slice(0, 30);
    $('#todoCnt').textContent = L(`${open.length} açık`, `${open.length} open`, `${open.length} 项未完成`);
    const item = (t) => `<li class="tItem${t.done ? ' done' : ''}" data-id="${esc(t.id)}">
      <button type="button" class="tChk" data-a="tick" aria-label="${esc(t.done ? L('Geri al', 'Undo', '撤销') : L('Tamamlandı', 'Done', '完成'))}">${t.done ? '✓' : ''}</button>
      <div>${editId === t.id ? `<div class="tEdit"><textarea data-e="txt" rows="3">${esc(draft)}</textarea><div class="bar"><button type="button" class="sv" data-a="save">${esc(L('Kaydet', 'Save', '保存'))}</button><button type="button" data-a="cancel">${esc(L('Vazgeç', 'Cancel', '取消'))}</button></div></div>` : `<div class="tx">${esc(t.text)}</div>`}<small>${esc(t.done ? L(`✓ ${t.done_by || ''} · ${when(t.done_at)}`, `✓ ${t.done_by || ''} · ${when(t.done_at)}`, `✓ ${t.done_by || ''} · ${when(t.done_at)}`) : L(`${t.created_by || ''} · ${when(t.created)}`, `${t.created_by || ''} · ${when(t.created)}`, `${t.created_by || ''} · ${when(t.created)}`))}</small></div>
      <div><button type="button" class="xBtn" data-a="edit" aria-label="${esc(L('Düzenle', 'Edit', '编辑'))}">✏️</button><button type="button" class="xBtn" data-a="del" aria-label="${esc(L('Sil', 'Delete', '删除'))}">✕</button></div></li>`;
    $('#todoL').innerHTML = open.length ? open.map(item).join('') : `<li class="tE">${esc(L('Açık iş yok 🎉', 'No open tasks 🎉', '没有待办 🎉'))}</li>`;
    const m = $('#todoMore'); m.hidden = !done.length;
    m.textContent = (showDone ? '▾ ' : '▸ ') + L(`Tamamlananlar (${done.length})`, `Completed (${done.length})`, `已完成（${done.length}）`);
    $('#todoD').hidden = !showDone || !done.length;
    $('#todoD').innerHTML = done.map(item).join('');
  }
  $('#todoMore').addEventListener('click', () => { showDone = !showDone; renderTodos(); });
  wrap.addEventListener('input', (e) => { if (e.target.dataset.e === 'txt') draft = e.target.value; });
  $('#todoF').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, text = f.t.value.trim(); if (!text) return;
    const btn = f.querySelector('.go'); btn.disabled = true;
    try {
      const db = await window.reveaUse('db'), id = newId();
      await db.doc('todos/' + id).set({ id, text, created: Date.now(), created_by: myName(), done: false });
      f.reset();
      sb.functions.invoke('notify', { body: { action: 'new', todo: id, dev: myPush() } }).catch(() => {});
    } catch (x) { toast(L('Eklenemedi: ', 'Could not add: ', '无法添加：') + (x.message || x)); }
    btn.disabled = false;
  });
  wrap.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const li = b.closest('.tItem'); if (!li) return;
    const id = li.dataset.id, t = todos.find((x) => x.id === id); if (!t) return;
    const db = await window.reveaUse('db');
    try {
      if (b.dataset.a === 'edit') {
        editId = id; draft = t.text || ''; renderTodos();
        const ta = wrap.querySelector('textarea[data-e=txt]'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
      } else if (b.dataset.a === 'cancel') {
        editId = ''; renderTodos();
      } else if (b.dataset.a === 'save') {
        const text = draft.trim(); if (!text) return;
        await db.doc('todos/' + id).update({ text, edited: Date.now(), edited_by: myName() });
        editId = ''; renderTodos(); toast('✓ ' + L('Kaydedildi', 'Saved', '已保存'), true);
      } else if (b.dataset.a === 'tick') {
        if (!t.done) {
          await db.doc('todos/' + id).update({ done: true, done_at: Date.now(), done_by: myName() });
          toast('✓ ' + L('İşlem tamamlandı', 'Task completed', '任务已完成'), true);
          sb.functions.invoke('notify', { body: { action: 'done', todo: id, dev: myPush() } }).catch(() => {});
        } else await db.doc('todos/' + id).update({ done: false, done_at: null, done_by: '' });
      } else if (b.dataset.a === 'del') {
        if (!confirm(L('Bu iş silinsin mi?', 'Delete this task?', '删除此任务？'))) return;
        await db.doc('todos/' + id).delete();
      }
    } catch (x) { toast(L('Hata: ', 'Error: ', '错误：') + (x.message || x)); }
  });

  /* ---------- Uzun süredir teslim edilmeyen siparişler (Oscar Çince görür; notify fonksiyonu aynı kuralla bildirim yollar) ---------- */
  let ords = [], onts = {};
  const UDS = {
    'Teslim noktasında bekliyor': ['Waiting for pickup', '待买家取件'], 'Sorun var': ['Problem', '运输异常'], 'Teslim edilemedi': ['Delivery failed', '投递失败'],
    'Gümrük bilgi istiyor': ['Customs needs information', '海关要求补充资料'], 'Takip süresi doldu': ['Tracking expired', '查询已过期'], 'Gümrükte': ['In customs', '清关中'],
    'Gümrükten çıktı': ['Cleared customs', '清关完成'], 'Yolda': ['In transit', '运输中'], 'Yola çıktı': ['Departed', '已发往目的国'], 'Varış ülkesine ulaştı': ['Arrived in country', '已到达目的国'],
    'Dağıtımda': ['Out for delivery', '派送中'], 'Takip edilemiyor': ['Cannot be tracked', '无法查询'], 'Bilgi bekleniyor': ['No information yet', '暂无物流信息'],
    'Kargo bilgisi alındı': ['Label created', '仅收到预报信息'], 'Kargoya teslim edildi': ['Picked up', '已揽收'],
  };
  const udList = () => {
    const now = Date.now() / 1000, dd = (x) => Math.floor((now - x) / 86400), out = [];
    for (const o of ords) {
      if (!o.is_shipped || !o.shipped_at || o.refunded || o.amz_refunded || o.closed || /refund|cancel/i.test(o.status || '')) continue;
      const tr = (o.tracking || []).filter((t) => t.code); if (!tr.length || tr.some((t) => t.status === 'Teslim edildi')) continue;
      const key = o.channel === 'amazon' ? 'amz-' + o.receipt_id : o.channel === 'shopify' ? 'shp-' + String(o.receipt_id).replace(/^CRK-/, '') : String(o.receipt_id);
      if (/teslim edil(i)?di/.test(((onts[key] || {}).text || '').toLocaleLowerCase('tr'))) continue; // elle "teslim edildi" notu
      const t = [...tr].sort((a, b) => (b.status_ts || 0) - (a.status_ts || 0))[0], s = t.status || '', d = dd(o.shipped_at), q = t.status_ts ? dd(t.status_ts) : null, tmp = /^TEMP/i.test(t.code);
      const bad = /^(Teslim edilemedi|Sorun var|Gümrük bilgi istiyor|Takip süresi doldu|Teslim noktasında bekliyor)$/.test(s);
      if (!(d >= 18 || bad || q >= 7 || (/^(Gümrükte|Dağıtımda)$/.test(s) && q >= 4) || tmp)) continue;
      out.push({ o, t, s, d, q, k: bad || d >= 21, no: (t.last && t.last.code) || t.track_code || t.code,
        act: tmp ? L('Sunyou\'dan kalıcı takip numarasını al', 'Get the permanent number from Sunyou', '请向顺友索取正式运单号（TEMP 为临时单号）')
          : /Teslim noktasında/.test(s) ? L('Alıcıya paketi almasını söyle', 'Ask the buyer to collect it', '包裹在邮局，由 Emre 通知买家取件')
          : /Teslim edilemedi|Sorun var/.test(s) ? L('Kargo firmasına sor, adresi teyit et', 'Ask the carrier, confirm the address', '请联系物流商确认原因，Emre 核对地址')
          : /Gümrük/.test(s) ? L('Gümrük durumunu sor', 'Ask about customs status', '请向物流商查询清关情况')
          : L('Kargo firmasına nerede olduğunu sor', 'Ask the carrier where it is', '请向物流商查询包裹位置') });
    }
    return out.sort((a, b) => (b.k - a.k) || (b.d - a.d));
  };
  function renderUd() {
    const l = udList(), kn = l.filter((x) => x.k).length;
    $('#udCnt').textContent = L(`${l.length} sipariş · ${kn} acil`, `${l.length} orders · ${kn} urgent`, `${l.length} 个订单 · ${kn} 个紧急`);
    $('#udL').innerHTML = l.length ? l.map((x) => `<div class="udR${x.k ? ' k' : ''}"><b>${esc(x.o.channel === 'amazon' ? 'Amazon' : x.o.channel === 'shopify' ? 'Craksi' : 'Etsy')}<small>${esc(x.o.receipt_id)}${x.o.country ? ' · ' + esc(x.o.country) : ''}</small></b><b>${esc(L(`${x.d} gün`, `${x.d} days`, `${x.d} 天`))}</b><span>${esc(lang === 'tr' ? x.s : (UDS[x.s] || [x.s, x.s])[lang === 'en' ? 0 : 1])}${x.q != null ? `<small>${esc(L(`son hareket ${x.q} gün önce`, `last update ${x.q} days ago`, `最后更新：${x.q} 天前`))}</small>` : ''}</span><a href="https://t.17track.net/${lang === 'zh' ? 'zh-cn' : lang}#nums=${encodeURIComponent(x.no)}" target="_blank" rel="noopener"><code>${esc(x.no)}</code></a><span>${esc(x.act)}</span></div>`).join('') : `<p class="tE">${esc(L('Uzun süredir bekleyen sipariş yok 🎉', 'No long-delayed orders 🎉', '没有长期未送达的包裹 🎉'))}</p>`;
    $('#udN').hidden = !('Notification' in window) || (Notification.permission === 'granted' && !!myPush());
  }
  $('#udN').addEventListener('click', () => { const c = $('#nCard'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); });

  /* ---------- 3) Kargo ödemeleri ---------- */
  const urlCache = new Map();
  async function signed(paths) {
    const need = paths.filter((p) => p && !urlCache.has(p));
    if (need.length) {
      const { data } = await sb.storage.from(BUCKET).createSignedUrls(need, 6 * 3600);
      for (const d of data || []) if (d.signedUrl) urlCache.set(d.path, d.signedUrl);
    }
  }
  async function shrink(file) {
    const img = await createImageBitmap(file).catch(() => null);
    if (!img) return file;
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.82));
  }
  async function upload(file, id) {
    const blob = await shrink(file);
    const path = `payments/${id}-${Date.now().toString(36)}.jpg`;
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: true });
    if (error) throw error;
    return path;
  }
  async function renderPays() {
    const list = [...pays].sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 60);
    await signed(list.map((p) => p.image)).catch(() => {});
    const sum = (s) => pays.filter((p) => (p.status || 'pending') === s).reduce((a, p) => a + (+p.amount || 0), 0);
    const nP = pays.filter((p) => (p.status || 'pending') === 'pending').length;
    $('#payCnt').textContent = L(`${nP} bekliyor`, `${nP} pending`, `${nP} 项待处理`);
    const stTxt = (s) => (s === 'approved' ? L('Onaylandı', 'Approved', '已确认') : s === 'rejected' ? L('Reddedildi', 'Rejected', '已拒绝') : L('Bekliyor', 'Pending', '待处理'));
    $('#payL').innerHTML = list.length ? list.map((p) => {
      const u = p.image && urlCache.get(p.image);
      const s = p.status || 'pending';
      return `<div class="pRow ${s}" data-id="${esc(p.id)}">
        <label class="th${u ? ' has' : ''}" style="${u ? `background-image:url('${esc(u)}')` : ''}" title="${esc(L('Görsel ekle / değiştir', 'Add / change photo', '添加/更换图片'))}">
          ${u ? '' : '📷'}<input type="file" accept="image/*" data-a="img" hidden></label>
        <div>
          <div class="tx">${esc(p.text || '') || `<span class="meta">${esc(L('(metin yok)', '(no text)', '（无文字）'))}</span>`}</div>
          <div class="meta">${esc(p.created_by || '')} · ${esc(when(p.created))}${p.decided_by ? ' · ' + esc(stTxt(s)) + ': ' + esc(p.decided_by) : ''}</div>
          <div class="ctl">
            <span class="amt"><b>$</b><input type="number" step="0.01" min="0" inputmode="decimal" data-a="amt" value="${p.amount != null && p.amount !== '' ? esc(p.amount) : ''}" placeholder="0.00" aria-label="${esc(L('Tutar (dolar)', 'Amount (USD)', '金额（美元）'))}"></span>
            <button type="button" class="pNo" data-a="no" aria-label="${esc(L('Reddet', 'Reject', '拒绝'))}">✕</button>
            <button type="button" class="pOk" data-a="ok" aria-label="${esc(L('Onayla', 'Approve', '确认'))}">✓</button>
            <span class="pSt">${esc(stTxt(s))}</span>
            ${u ? `<button type="button" class="xBtn" data-a="view" aria-label="${esc(L('Görseli aç', 'Open photo', '查看图片'))}">🔍</button>` : ''}
            <button type="button" class="xBtn" data-a="pdel" aria-label="${esc(L('Sil', 'Delete', '删除'))}">🗑</button>
          </div>
        </div></div>`;
    }).join('') : `<p class="tE">${esc(L('Henüz ödeme kaydı yok.', 'No payments yet.', '暂无付款记录。'))}</p>`;
  }
  // Yeni ödeme formu
  let newImg = null;
  $('#payF').img.addEventListener('change', (e) => {
    newImg = e.target.files[0] || null;
    const pv = $('#payImgPrev');
    if (newImg) { const u = URL.createObjectURL(newImg); pv.innerHTML = `<img src="${u}" alt="">`; } else pv.textContent = '📷';
  });
  $('#payF').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, text = f.t.value.trim(), amt = f.amt.value;
    if (!text && !newImg && !amt) return;
    const btn = f.querySelector('.go'); btn.disabled = true;
    try {
      const db = await window.reveaUse('db'), id = newId();
      const image = newImg ? await upload(newImg, id) : '';
      await db.doc('payments/' + id).set({ id, text, amount: amt === '' ? null : Math.round(+amt * 100) / 100, image, status: 'pending', created: Date.now(), created_by: myName() });
      f.reset(); newImg = null; $('#payImgPrev').textContent = '📷';
      toast('✓ ' + L('Ödeme eklendi', 'Payment added', '付款已添加'), true);
    } catch (x) { toast(L('Eklenemedi: ', 'Could not add: ', '无法添加：') + (x.message || x)); }
    btn.disabled = false;
  });
  // Liste üzerindeki işlemler
  $('#payL').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const row = b.closest('.pRow'); const id = row.dataset.id; const p = pays.find((x) => x.id === id); if (!p) return;
    const db = await window.reveaUse('db');
    try {
      if (b.dataset.a === 'ok' || b.dataset.a === 'no') {
        const want = b.dataset.a === 'ok' ? 'approved' : 'rejected';
        const next = p.status === want ? 'pending' : want;
        await db.doc('payments/' + id).update({ status: next, decided_by: next === 'pending' ? '' : myName(), decided_at: next === 'pending' ? null : Date.now() });
      } else if (b.dataset.a === 'view') {
        const u = urlCache.get(p.image); if (!u) return;
        const lb = document.createElement('div'); lb.className = 'pLb'; lb.innerHTML = `<img src="${esc(u)}" alt="">`;
        lb.addEventListener('click', () => lb.remove()); document.body.appendChild(lb);
      } else if (b.dataset.a === 'pdel') {
        if (!confirm(L('Bu ödeme kaydı silinsin mi?', 'Delete this payment?', '删除此付款记录？'))) return;
        await db.doc('payments/' + id).delete();
        if (p.image) sb.storage.from(BUCKET).remove([p.image]).catch(() => {});
      }
    } catch (x) { toast(L('Hata: ', 'Error: ', '错误：') + (x.message || x)); }
  });
  $('#payL').addEventListener('change', async (e) => {
    const el = e.target; const row = el.closest('.pRow'); if (!row) return;
    const id = row.dataset.id; const p = pays.find((x) => x.id === id); if (!p) return;
    const db = await window.reveaUse('db');
    try {
      if (el.dataset.a === 'amt') {
        await db.doc('payments/' + id).update({ amount: el.value === '' ? null : Math.round(+el.value * 100) / 100 });
        toast('✓ ' + L('Tutar kaydedildi', 'Amount saved', '金额已保存'), true);
      } else if (el.dataset.a === 'img' && el.files[0]) {
        toast(L('Görsel yükleniyor…', 'Uploading photo…', '正在上传图片…'));
        const old = p.image;
        const path = await upload(el.files[0], id);
        await db.doc('payments/' + id).update({ image: path });
        if (old) sb.storage.from(BUCKET).remove([old]).catch(() => {});
        toast('✓ ' + L('Görsel eklendi', 'Photo added', '图片已添加'), true);
      }
    } catch (x) { toast(L('Hata: ', 'Error: ', '错误：') + (x.message || x)); }
  });

  /* ---------- Veriler ---------- */
  (async () => {
    const db = await window.reveaUse('db'); if (!db) return;
    db.collection('todos').onSnapshot((s) => { todos = s.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id })); renderTodos(); }, () => {});
    db.collection('orders').onSnapshot((s) => { ords = s.docs.map((d) => d.data()); renderUd(); }, () => {});
    db.collection('onotes').onSnapshot((s) => { onts = Object.fromEntries(s.docs.map((d) => [d.id, d.data()])); renderUd(); }, () => {});
    db.collection('payments').onSnapshot((s) => { pays = s.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id })); renderPays(); }, () => {});
  })();
  })();
})();
