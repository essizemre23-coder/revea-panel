// Revea panel — Ana sayfa (günlük özet), isim ekranı ve Çince dil desteği.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let lang = 'tr';
  try { lang = localStorage.getItem('stokLang') || 'tr'; } catch (_) {}
  const L = (tr, en, zh) => (lang === 'en' ? en : lang === 'zh' ? zh : tr);
  const LOC = () => (lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'tr-TR');

  /* ---------- Çince çeviri (mevcut ekranlar için) ---------- */
  const ZH_NAMES = { 'RV-CZD-01': 'Revea 超薄钱包（14卡位）', 'RV-CZD-02': 'Revea 极简金属超薄钱包', 'RV-CZD-03': 'Revea 智能钱包 13卡位+追踪器', 'RV-CZD-04': 'Revea 智能钱包 14卡位+追踪器（A）', 'RV-CZD-05': 'Revea 智能钱包 14卡位+追踪器（B）', 'RV-CZD-06': 'Revea 高级钱包（带零钱袋）', 'RV-KMR-01': '透明尺子腰带', 'RV-KMR-02': '蝙蝠侠扣黑色腰带', 'RV-KMR-03': '英国国旗扣压纹腰带', 'RV-KMR-04': '白色抽象印花腰带（A）', 'RV-KMR-05': '白色抽象印花腰带（B）', 'RV-KMR-06': '黑色哥特链条腰带', 'RV-KMR-07': '白色哥特链条腰带', 'RV-CKM-01': '扑克牌打火机', 'RV-CKM-02': '骷髅打火机', 'RV-CKM-03': '十字架打火机', 'RV-CKM-04': '老虎打火机–银色', 'RV-CKM-05': '老虎打火机–金色', 'RV-CKM-06': '龙纹打火机（哥特）', 'RV-CKM-07': '龙打火机', 'RV-CKM-08': '蝎子打火机', 'RV-CKM-09': '绯红游戏打火机', 'RV-CKM-10': '幸运游戏打火机', 'RV-CKM-11': '手枪打火机', 'RV-CKM-12': '双枪打火机' };
  const Z = {
    'Çıkış': '退出', 'Stok paneli': '库存面板', 'Stok': '库存', 'Siparişler': '订单', 'Ciro & Kâr': '营收与利润', 'Ana sayfa': '首页',
    'ürün': '产品', 'toplam adet': '总件数', 'toplam satış': '总销量', 'kritik stok (≤2)': '低库存 (≤2)',
    'Tümü': '全部', 'Cüzdan': '钱包', 'Kemer': '腰带', 'Çakmak': '打火机', 'En çok satanlar': '畅销品', 'Kritik stok': '低库存', 'Liste': '列表', 'Kart': '卡片',
    'Bu filtrede ürün yok.': '此筛选下没有产品。', "Etsy'deki tüm satışlara göre sıralı. Yeni siparişler her saat eklenir.": '按 Etsy 全部销量排序。新订单每小时更新。',
    'Stok güncelle': '更新库存', 'Sayımı gir': '输入盘点数', 'Stok ekle': '增加库存', 'Stok düş': '减少库存', 'Adet': '数量', 'Not': '备注',
    'Sayım düzeltmesi': '盘点修正', 'Stok yenileme': '补货', 'Hasarlı / iade': '损坏 / 退货', 'Diğer satış kanalı': '其他销售渠道', 'Diğer': '其他', 'Vazgeç': '取消', 'Kaydet': '保存',
    'Son stok hareketleri': '最近库存变动', 'Zaman': '时间', 'SKU': 'SKU', 'Ürün': '产品', 'Değişim': '变动', 'Kaynak': '来源', 'Henüz hareket yok.': '暂无变动。',
    'Elle': '手动', 'Kritik': '低', 'adet': '件', 'Değişiklik yok': '没有变化', 'Hızlı +1': '快速 +1', 'Eksik': '缺货', 'Hızlı −1': '快速 −1',
    'REVEACO · Veriler yükleniyor…': 'REVEACO · 加载中…', 'REVEACO · Veriler yüklenemedi, sayfayı yenileyin.': 'REVEACO · 无法加载数据，请刷新。',
    'Gönderilecek': '待发货', 'ödenmemiş toplam': '未付款总额', 'Güncel no': '最新单号', 'ilk no': '原单号', 'Ödendi': '已付款', 'Ödenmedi': '未付款', 'Fiyat': '价格', 'Fiyat (dolar)': '价格（美元）', 'Ödeme durumu': '付款状态', 'Fiyat kaydedildi': '价格已保存', 'Gönderim günü geçti': '已过发货日', 'Kargoya verildi': '已发货', 'Teslim edildi': '已送达', 'İade / iptal': '退款 / 取消', 'Tüm siparişler': '全部订单',
    'Bugün gönderilmeli': '今天必须发货', 'Gönderildi': '已发货', 'Takip et': '追踪', 'Kopyala': '复制', 'Takip no kopyalandı': '已复制追踪号', 'Henüz takip no yok': '暂无追踪号', 'Takip no girilmemiş': '未填写追踪号', 'Kargo': '快递', 'Bu filtrede sipariş yok.': '此筛选下没有订单。',
    'Kargo durumları 17track\'ten her saat güncellenir (gümrükte, yolda, dağıtımda, teslim edildi). Ayrıntılı geçmiş için "Takip et". En yeni sipariş en üstte. Siparişler Etsy, Amazon ve Craksi’den birkaç dakikada bir otomatik gelir.': '物流状态每小时从 17track 更新（清关、运输中、派送中、已送达）。点击“追踪”查看详情。最新订单在最上方。Etsy、Amazon 和 Craksi 的订单每几分钟自动更新。',
    'Kargo bilgisi alındı': '已收到物流信息', 'Kargoya teslim edildi': '已揽收', 'Yola çıktı': '已出发', 'Varış ülkesine ulaştı': '已到达目的国', 'Gümrükte': '清关中', 'Gümrükten çıktı': '已清关', 'Gümrük bilgi istiyor': '海关需要信息', 'Yolda': '运输中', 'Bilgi bekleniyor': '等待信息', 'Teslim noktasında bekliyor': '待取件', 'Dağıtımda': '派送中', 'Teslim edilemedi': '投递失败', 'Sorun var': '异常', 'Takip süresi doldu': '追踪已过期', 'Takip edilemiyor': '无法追踪',
    'Bugün': '今天', 'Dün': '昨天', 'Son 7 gün': '最近7天', 'Son 30 gün': '最近30天', 'Bu ay': '本月', 'Net kâr': '净利润', 'Ciro': '营收', 'Ürün maliyeti': '产品成本', 'Kargo maliyeti': '运费成本', 'Etsy kesintileri': 'Etsy 费用', 'tahmini': '估算', 'Reklam harcaması': '广告支出', 'Ortalama sipariş': '平均订单', 'ciroya katılmadı': '未计入营收',
    'Günlük ciro ve kâr': '每日营收和利润', 'Net kâr (reklam dahil)': '净利润（含广告）', 'Bu dönemde sipariş yok.': '此期间没有订单。', 'Ürün bazında kâr ve reklam': '按产品的利润和广告', 'Maliyet + kargo + kesinti': '成本 + 运费 + 费用', 'Reklam': '广告', 'Reklam satışı': '广告销售', 'ROAS': 'ROAS', 'Toplam': '合计', 'GENEL': '通用', 'Ürüne bağlanmamış reklam': '未关联产品的广告',
    'Reklam harcaması gir': '添加广告支出', 'Tarih': '日期', 'Harcama': '支出', 'Para birimi': '货币', 'Reklamdan gelen satış ($, isteğe bağlı)': '广告带来的销售（$，可选）', 'Ekle': '添加', 'Genel (tüm ürünler)': '通用（全部产品）', 'Tüm ürünler': '全部产品', 'Girilen': '录入', 'Sil': '删除', 'Silindi': '已删除', 'Silinemedi': '无法删除', 'Kaydedilemedi': '无法保存',
    'Maliyet, kargo, kur ve Etsy kesinti ayarları': '成本、运费、汇率和 Etsy 费用设置', 'Ayarları kaydet': '保存设置', 'Ayarlar kaydedildi': '设置已保存',
    'Kemer (çakmaksız)': '腰带（无打火机）', 'Çakmaklı kemer': '打火机腰带', 'Cüzdan (takip cihazsız)': '钱包（无追踪器）', 'Cüzdan (takip cihazlı)': '钱包（带追踪器）', 'Kargo, 1 ürünlü sipariş ($)': '运费，1件订单（$）', 'Kargo, 2 ürünlü sipariş ($)': '运费，2件订单（$）', '1 $ kaç yuan': '1$ 兑人民币', '1 $ kaç TL': '1$ 兑土耳其里拉', '1 $ kaç euro': '1$ 兑欧元', 'Etsy işlem ücreti oranı': 'Etsy 交易费率', 'Ödeme işleme oranı': '支付处理费率', 'Ödeme işleme sabit ($)': '支付处理固定费（$）', 'İlan yenileme, ürün başı ($)': '每件商品上架续期费（$）', "Takip cihazlı cüzdan SKU'ları": '带追踪器钱包的 SKU',
    'Ürün adı veya SKU ara': '搜索产品名或 SKU', 'Sipariş no, müşteri, takip no veya ürün ara': '搜索订单号、客户、追踪号或产品', 'Ara': '搜索', 'Görünüm': '视图', 'Sipariş ara': '搜索订单', '1 azalt': '减 1', '1 artır': '加 1', 'Stok gir': '输入库存',
  };
  const ZRX = [
    [/^(\d+) satış( · Amazon)?$/, '已售 $1$2'], [/^(\d+) sipariş · (\d+) adet$/, '$1 个订单 · $2 件'], [/^Şu an (\d+) adet$/, '当前 $1 件'], [/^(\d+) → (\d+) adet$/, '$1 → $2 件'],
    [/^([A-Z0-9-]+): (\d+) adet$/, '$1：$2 件'], [/^Marj %(.+)$/, '利润率 $1%'], [/^(.+) gönderildi · (\d+) gündür yolda$/, '$1 已发货 · 运输 $2 天'], [/^(.+) gönderildi$/, '$1 已发货'],
    [/^(\d+) gün gecikti \(son gün (.+)\)$/, '已延迟 $1 天（截止 $2）'], [/^Son gönderim (.+) · (\d+) gün kaldı$/, '最晚发货 $1 · 剩 $2 天'], [/^Etsy \+ Amazon \+ Craksi · Son sipariş kontrolü: (.+)$/, 'Etsy + Amazon + Craksi · 最近订单检查：$1'], [/^Etsy sipariş #(\d+)$/, 'Etsy 订单 #$1'],
  ];
  let ZN = [];
  function trZ(s) {
    const t = s.trim(); if (!t) return null;
    let r = Z[t];
    if (r == null) for (const [re, rep] of ZRX) if (re.test(t)) { r = t.replace(re, rep); break; }
    if (r == null) { let x = t; for (const [a, b] of ZN) if (x.includes(a)) x = x.split(a).join(b); if (x !== t) r = x; }
    return r == null ? null : s.replace(t, () => r);
  }
  function zNode(n) {
    if (n.nodeType === 3) { if (n.parentNode && /^(SCRIPT|STYLE|CODE)$/.test(n.parentNode.nodeName)) return; const v = trZ(n.nodeValue); if (v != null && v !== n.nodeValue) n.nodeValue = v; return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.nodeName) || n.closest?.('#vHome')) return;
    for (const a of ['placeholder', 'aria-label', 'title']) { if (!n.hasAttribute(a)) continue; const v = trZ(n.getAttribute(a)); if (v != null && v !== n.getAttribute(a)) n.setAttribute(a, v); }
    for (const c of n.childNodes) zNode(c);
  }
  if (lang === 'zh') {
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') zNode(m.target); else for (const a of m.addedNodes) zNode(a); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
    zNode(document.body);
  }

  /* ---------- Dil düğmeleri (TR / EN / 中文) ---------- */
  const sw = $('#langSw');
  if (sw && !sw.querySelector('[data-l=zh]')) {
    const b = document.createElement('button'); b.dataset.l = 'zh'; b.textContent = '中文'; b.setAttribute('aria-pressed', 'false'); sw.appendChild(b);
  }
  const markLang = () => { for (const b of document.querySelectorAll('#langSw button')) b.setAttribute('aria-pressed', String(b.dataset.l === lang)); };
  markLang();
  sw && sw.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const next = b.dataset.l; if (next === lang) return;
    const wasZh = lang === 'zh';
    try { localStorage.setItem('stokLang', next); } catch (_) {}
    lang = next;
    if (next === 'zh' || wasZh) { setTimeout(() => location.reload(), 30); return; }
    markLang(); renderHome(); renderName();
  });

  /* ---------- İsim ekranı ---------- */
  let NAME = '';
  try { NAME = localStorage.getItem('reveaName') || ''; } catch (_) {}
  const first = () => (NAME.trim().split(/\s+/)[0] || '');
  function renderName() {
    const who = $('#whoami');
    if (who && NAME) { who.hidden = false; const sp = who.querySelector('span'); if (sp) sp.textContent = NAME; }
  }
  function askName() {
    if (NAME || $('#nameGate')) return;
    const g = document.createElement('div');
    g.id = 'nameGate';
    g.innerHTML = `<form class="ng"><div class="ngLogo">R</div><h1>${esc(L('Hoş geldin', 'Welcome', '欢迎'))}</h1>
      <p>${esc(L('Panelde seni tanıyabilmemiz için adını ve soyadını yaz.', 'Enter your first and last name so the panel knows who you are.', '请输入您的姓名，以便面板识别您。'))}</p>
      <input id="ngName" autocomplete="name" required minlength="2" maxlength="60" placeholder="${esc(L('Ad Soyad', 'First and last name', '姓名'))}">
      <button type="submit">${esc(L('Devam et', 'Continue', '继续'))}</button></form>`;
    document.body.appendChild(g);
    $('#ngName').focus();
    g.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('#ngName').value.replace(/\s+/g, ' ').trim();
      if (v.length < 2) return;
      NAME = v.replace(/(^|\s)(\S)/g, (m, a, c) => a + c.toLocaleUpperCase('tr-TR'));
      try { localStorage.setItem('reveaName', NAME); } catch (_) {}
      g.remove(); renderName(); renderHome();
    });
  }

  /* ---------- Stil ---------- */
  const st = document.createElement('style');
  st.textContent = `
  #nameGate{position:fixed;inset:0;z-index:60;background:radial-gradient(1200px 600px at 80% -10%,#24427a 0%,#0f1f3d 55%,#081226 100%);color:#fff;display:grid;place-items:center;padding:24px;font:16px/1.5 Inter,system-ui,sans-serif}
  #nameGate .ng{width:min(420px,100%);display:grid;gap:14px}
  #nameGate .ngLogo{width:56px;height:56px;border-radius:14px;background:#fff;color:#0f1f3d;display:grid;place-items:center;font-weight:900;font-size:30px;box-shadow:inset 0 -6px 0 #d0021b}
  #nameGate h1{margin:6px 0 0;font-size:36px;line-height:1.05;font-weight:800;letter-spacing:-.02em}
  #nameGate p{margin:0;color:#b9c4dc}
  #nameGate input{min-height:52px;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;padding:0 16px;font-size:18px}
  #nameGate input::placeholder{color:#8d9ab6}
  #nameGate button{min-height:52px;border-radius:12px;border:0;background:#fff;color:#0f1f3d;font-weight:800;font-size:17px}
  .langsw button[data-l=zh]{min-width:52px}
  nav.nav .wrap{gap:8px;padding-top:10px;padding-bottom:12px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
  nav.nav .wrap::-webkit-scrollbar{display:none}
  nav.nav a{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;background:#eef1f5;color:#0a0a0a;border:0;border-radius:12px;padding:10px 18px;font-size:15px;font-weight:700;line-height:1.2}
  nav.nav a:hover{background:#ffffff}
  nav.nav a[aria-current=page]{background:#ffffff;color:#0a0a0a;box-shadow:inset 0 -3px 0 #d0021b}
  nav.nav a b{position:absolute;top:-7px;right:-5px;margin:0;font-size:11px;line-height:1.4;padding:0 6px;box-shadow:0 0 0 2px var(--navy)}
  @media(max-width:560px){
    nav.nav .wrap{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;overflow:visible}
    nav.nav a{padding:10px 4px;font-size:13px;min-width:0}
    #vHome .hK{grid-template-columns:1fr 1fr;gap:8px}
    #vHome .hK .c{padding:12px;border-radius:14px}
    #vHome .hK .v{font-size:26px}
    #vHome .hK .lb{font-size:11px}
    #vHome .hK .sub{font-size:12px;gap:6px}
    #vHome .qa{display:grid;grid-template-columns:1fr 1fr}
    #vHome .qa a{justify-content:center}
  }
  body.home-on header .stats{display:none}
  #vHome[hidden]{display:none}
  #vHome{padding:18px 0 48px}
  .hHero{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:16px}
  .hHero h2{margin:0;font-size:clamp(26px,4vw,38px);line-height:1.05;font-weight:800;letter-spacing:-.02em}
  .hHero p{margin:6px 0 0;color:var(--mute);font-size:15px}
  .hSync{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--mute);border:1px solid var(--line);border-radius:999px;padding:6px 12px}
  .hSync i{width:8px;height:8px;border-radius:50%;background:#1f9d5c;display:inline-block}
  .hSync.bad i{background:var(--red)}
  .hK{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}
  .hK .c{border:1px solid var(--line);border-radius:16px;padding:16px;display:grid;gap:6px;background:var(--bg)}
  .hK .c.hero{background:linear-gradient(135deg,#0f1f3d,#1d3a6e);color:#fff;border-color:transparent}
  .hK .c.hero .lb,.hK .c.hero .sub{color:#c6d1e8}
  .hK .lb{font-size:13px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:.04em}
  .hK .v{font-size:34px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
  .hK .sub{font-size:13px;color:var(--mute);display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .dl{font-weight:800;font-size:12px;padding:2px 8px;border-radius:999px;background:var(--panel);color:var(--mute)}
  .dl.up{background:light-dark(#e3f5ec,#0f2a1d);color:#1f7a4d}
  .dl.down{background:var(--redbg);color:var(--red)}
  .hero .dl{background:rgba(255,255,255,.14);color:#fff}
  .neg .v{color:var(--red)}
  .hero.neg{background:linear-gradient(135deg,#8a0114,#d0021b)}
  .hero.neg .v{color:#fff}
  .hG{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:12px;margin-top:12px}
  @media(max-width:900px){.hG{grid-template-columns:1fr}}
  .hP{border:1px solid var(--line);border-radius:16px;padding:16px;background:var(--bg);min-width:0}
  .hP h3{margin:0 0 12px;font-size:16px;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .hP h3 a{font-size:13px;font-weight:700;color:var(--navy2);text-decoration:none}
  .todo{display:grid;gap:8px}
  .todo a{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:center;text-decoration:none;color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--panel)}
  .todo a b{font-size:22px;font-weight:800;text-align:center;font-variant-numeric:tabular-nums}
  .todo a span{font-weight:700;font-size:14px}
  .todo a small{display:block;color:var(--mute);font-weight:500;font-size:12px}
  .todo a em{font-style:normal;color:var(--mute);font-size:20px}
  .todo a.r{border-color:var(--red);background:var(--redbg)} .todo a.r b{color:var(--red)}
  .todo a.y b{color:#b07a00}
  .todo a.ok{opacity:.7}
  .todo a.mny{grid-template-columns:auto minmax(0,1fr) auto} .todo a.mny b{font-size:18px;min-width:44px}
  .ch svg{width:100%;height:auto;display:block}
  .ch .lg2{display:flex;gap:14px;font-size:12px;color:var(--mute);margin-top:6px}
  .ch .lg2 i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
  .mon{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
  .mon div{background:var(--panel);border-radius:12px;padding:10px 12px}
  .mon span{font-size:12px;color:var(--mute);font-weight:700}
  .mon b{display:block;font-size:20px;font-variant-numeric:tabular-nums}
  .ro{display:grid;gap:6px}
  .ro a{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:10px;align-items:center;text-decoration:none;color:var(--ink);padding:6px 4px;border-bottom:1px solid var(--line)}
  .ro a:last-child{border-bottom:0}
  .ro img,.ro .ph{width:40px;height:40px;border-radius:8px;object-fit:cover;background:var(--panel)}
  .ro .t{display:grid;min-width:0}
  .ro .t b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ro .t small{color:var(--mute);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ro .p{text-align:right;font-variant-numeric:tabular-nums;font-weight:800;font-size:14px}
  .ro .p small{display:block;font-weight:700;font-size:11px;color:var(--mute)}
  .ts{display:grid;gap:8px}
  .ts div{display:grid;grid-template-columns:22px 36px minmax(0,1fr) auto;gap:10px;align-items:center;font-size:14px}
  .ts img,.ts .ph{width:36px;height:36px;border-radius:8px;object-fit:cover;background:var(--panel)}
  .ts .n{font-weight:800;color:var(--navy2)}
  .ts .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
  .ts .q{font-weight:800;font-variant-numeric:tabular-nums}
  .qa{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
  .qa a{min-height:44px;display:inline-flex;align-items:center;gap:8px;padding:0 16px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);text-decoration:none;font-weight:700;font-size:14px}
  .qa a.pri{background:var(--navy);border-color:var(--navy);color:#fff}
  .stv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .stv div{background:var(--panel);border-radius:12px;padding:10px 12px}
  .stv span{font-size:12px;color:var(--mute);font-weight:700}
  .stv b{display:block;font-size:20px;font-variant-numeric:tabular-nums}
  .empty2{color:var(--mute);font-size:14px;padding:8px 0}
  `;
  document.head.appendChild(st);

  /* ---------- Ana sayfa görünümü ve yönlendirme ---------- */
  const nav = $('.nav .wrap');
  if (nav && !$('#nHome')) {
    const a = document.createElement('a'); a.href = '#ana'; a.id = 'nHome'; a.textContent = L('Ana sayfa', 'Home', '首页');
    nav.insertBefore(a, nav.firstChild);
  }
  const home = document.createElement('div');
  home.id = 'vHome'; home.hidden = true;
  home.innerHTML = '<div class="wrap" id="hWrap"></div>';
  const vStock = $('#vStock');
  vStock.parentNode.insertBefore(home, vStock);

  const isHome = () => location.hash === '' || location.hash === '#' || location.hash === '#ana';
  function route() {
    const h = isHome();
    home.hidden = !h;
    document.body.classList.toggle('home-on', h);
    if (h) { vStock.hidden = true; $('#vOrders').hidden = true; $('#vFin').hidden = true; }
    $('#nHome')?.setAttribute('aria-current', h ? 'page' : 'false');
    if (h) $('#nStock')?.setAttribute('aria-current', 'false');
    if (h) renderHome();
  }
  addEventListener('hashchange', route);

  /* ---------- Veriler ---------- */
  let products = [], orders = [], ads = [], fin = null, sync = {}, syncErr = null; let opays = [];
  const DEF_FIN = { rates: { CNY: 6.70, TRY: 51.24, EUR: 0.927 }, cost: { kemer: { amt: 19.8, cur: 'CNY' }, cakmak: { amt: 28, cur: 'CNY' }, cuzdan: { amt: 47, cur: 'CNY' }, cuzdan_takip: { amt: 69, cur: 'CNY' } }, tracker_skus: ['RV-CZD-03', 'RV-CZD-04', 'RV-CZD-05'], ship1: 9.7, ship2: 14.8, fee_tx: 0.065, fee_pay_pct: 0.03, fee_pay_fix: 0.25, fee_listing: 0.20 };
  const F = () => ({ ...DEF_FIN, ...(fin || {}) });
  const toUsd = (a, c) => { a = +a || 0; if (!c || c === 'USD') return a; const r = (F().rates || {})[c]; return r ? a / r : a; };
  const usd = (v, d = 2) => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const dkey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayKey = (off) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + off); return dkey(d); };
  const CATK = { kemer: 'kemer', cakmak: 'cakmak', cuzdan: 'cuzdan' };
  const bySku = () => Object.fromEntries(products.map((p) => [p.sku, p]));
  function unitCost(sku, P) { const p = P[sku]; if (!p) return 0; const f = F(); const k = (f.tracker_skus || []).includes(sku) ? 'cuzdan_takip' : CATK[p.category]; const c = (f.cost || {})[k]; return c ? toUsd(c.amt, c.cur) : 0; }
  const shipCost = (q) => { const f = F(); return q <= 0 ? 0 : q === 1 ? +f.ship1 : (+f.ship2) + (q - 2) * ((+f.ship2) - (+f.ship1)); };
  const isRef = (o) => /refund|cancel/i.test(o.status || '') || o.refunded;
  function ofin(o, P) {
    const f = F();
    const q = o.qty || (o.items || []).reduce((a, i) => a + (+i.qty || 0), 0) || 1;
    const net = (+o.sub || 0) + (+o.ship_chg || 0), ref = isRef(o);
    const fees = window.isMkt && window.isMkt(o) ? (ref ? 0 : window.amzFee(o, f, net)) : (ref ? 0 : f.fee_tx * net) + f.fee_pay_pct * (+o.total || 0) + (+f.fee_pay_fix) + f.fee_listing * q;
    const cogs = (o.items || []).reduce((a, i) => a + unitCost(i.sku, P) * (+i.qty || 0), 0);
    const rev = ref ? 0 : net;
    return { q, rev, ref, profit: rev - fees - cogs - shipCost(q), date: dkey(new Date(o.created * 1000)) };
  }
  function stage(o) {
    if (isRef(o)) return 'ref';
    if ((o.tracking || []).some((t) => t.status === 'Teslim edildi')) return 'done';
    if (o.is_shipped) return 'ship';
    if (o.expected_ship && o.expected_ship < Date.now() / 1000) return 'late';
    return 'prep';
  }
  const STG = () => ({ prep: L('Gönderilecek', 'To ship', '待发货'), late: L('Gecikti', 'Late', '已延迟'), ship: L('Yolda', 'In transit', '运输中'), done: L('Teslim edildi', 'Delivered', '已送达'), ref: L('İade / iptal', 'Refunded', '退款') });
  const pName = (p) => (lang === 'zh' && ZH_NAMES[p.sku]) || (lang === 'en' && p.name_en) || p.name;
  const imgOf = (p) => { const s = p && (p.img_url || p.img); return typeof s === 'string' && (/^https:\/\/i\.etsystatic\.com\//.test(s) || /^img\/\d+\.jpg$/.test(s)) ? s : ''; };
  const fmtTime = (ms) => (ms ? new Date(ms).toLocaleString(LOC(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–');

  function delta(cur, prev, money) {
    if (!prev && !cur) return '';
    if (!prev) return `<span class="dl up">${esc(L('yeni', 'new', '新'))}</span>`;
    const p = ((cur - prev) / Math.abs(prev)) * 100;
    const cls = p > 0.5 ? 'up' : p < -0.5 ? 'down' : '';
    return `<span class="dl ${cls}">${p > 0 ? '▲' : p < 0 ? '▼' : '•'} ${Math.abs(p).toFixed(0)}%</span>`;
  }

  function renderHome() {
    const w = $('#hWrap'); if (!w || home.hidden) return;
    const P = bySku();
    const T0 = dayKey(0), T1 = dayKey(-1);
    const fo = orders.map((o) => ({ o, f: ofin(o, P), s: stage(o) }));
    const day = (k) => {
      const xs = fo.filter((x) => x.f.date === k);
      const live = xs.filter((x) => !x.f.ref);
      const ad = ads.filter((a) => a.date === k).reduce((s, a) => s + (+a.spend_usd || 0), 0);
      const rev = live.reduce((s, x) => s + x.f.rev, 0);
      return { n: live.length, units: live.reduce((s, x) => s + x.f.q, 0), rev, ad, profit: xs.reduce((s, x) => s + x.f.profit, 0) - ad };
    };
    const a = day(T0), b = day(T1);
    // Ay
    const mk = T0.slice(0, 7);
    const mo = fo.filter((x) => x.f.date.startsWith(mk));
    const moAd = ads.filter((x) => (x.date || '').startsWith(mk)).reduce((s, x) => s + (+x.spend_usd || 0), 0);
    const moRev = mo.reduce((s, x) => s + x.f.rev, 0), moPr = mo.reduce((s, x) => s + x.f.profit, 0) - moAd, moN = mo.filter((x) => !x.f.ref).length;
    // Yapılacaklar
    const prep = fo.filter((x) => x.s === 'prep').length, late = fo.filter((x) => x.s === 'late').length;
    const warnRe = /Gümrük bilgi istiyor|Sorun var|Teslim edilemedi|Teslim noktasında bekliyor/;
    const issues = fo.filter((x) => x.s === 'ship' && (x.o.tracking || []).some((t) => warnRe.test(t.status || ''))).length;
    const now = Date.now() / 1000;
    const slow = fo.filter((x) => x.s === 'ship' && x.o.shipped_at && now - x.o.shipped_at > 20 * 86400 && !(window.isAmz && window.isAmz(x.o) && !(x.o.tracking || []).length)).length;
    const low = products.filter((p) => (+p.stock || 0) <= 2);
    const owed = opays.reduce((a, p) => a + (p.paid ? 0 : Math.round((+p.amount || 0) * 100)), 0) / 100;
    const todo = [
      { n: late, cls: late ? 'r' : 'ok', t: L('Gönderim günü geçen sipariş', 'Orders past ship-by date', '已过发货日的订单'), s: L('Hemen kargola', 'Ship right away', '请尽快发货'), h: '#siparisler' },
      { n: prep, cls: prep ? 'y' : 'ok', t: L('Kargolanacak sipariş', 'Orders to ship', '待发货订单'), s: L('Bugün hazırlanacaklar', 'To prepare', '待准备'), h: '#siparisler' },
      { n: issues, cls: issues ? 'r' : 'ok', t: L('Kargoda sorun', 'Shipment problems', '物流异常'), s: L('Gümrük, teslim edilemedi, şubede bekliyor', 'Customs, failed delivery, awaiting pickup', '海关、投递失败、待取件'), h: '#siparisler' },
      { n: slow, cls: slow ? 'y' : 'ok', t: L('20 günü geçen kargo', 'Shipments over 20 days', '超过20天的包裹'), s: L('Müşteriyle iletişime geç', 'Consider contacting the buyer', '考虑联系买家'), h: '#siparisler' },
      { n: low.length, cls: low.length ? 'r' : 'ok', t: L('Kritik stok (≤2)', 'Low stock (≤2)', '低库存 (≤2)'), s: low.length ? low.slice(0, 4).map((p) => p.sku).join(', ') + (low.length > 4 ? '…' : '') : L('Her şey yolunda', 'All good', '一切正常'), h: '#stok' },
      { n: '$' + owed.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), cls: owed > 0 ? 'y mny' : 'ok mny', t: L('Ödenmemiş toplam', 'Unpaid total', '未付款总额'), s: owed > 0 ? L('Fiyatı yazılmış, ödenmemiş siparişler', 'Orders with a price, not yet paid', '已填价格但未付款的订单') : L('Bekleyen ödeme yok', 'Nothing outstanding', '没有待付款'), h: '#siparisler' },
    ];
    // 7 gün grafiği
    const days = []; for (let i = 6; i >= 0; i--) { const k = dayKey(-i); days.push({ k, ...day(k) }); }
    const mx = Math.max(1, ...days.map((d) => Math.max(d.rev, Math.abs(d.profit))));
    const W = 560, H = 190, pad = 26, bw = (W - pad * 2) / 7;
    const y = (v) => H - 28 - (Math.max(0, v) / mx) * (H - 52);
    const bars = days.map((d, i) => {
      const x = pad + i * bw + bw * 0.18, w = bw * 0.64;
      const dt = new Date(d.k + 'T00:00:00');
      const lbl = dt.toLocaleDateString(LOC(), { weekday: 'short' });
      const ry = y(d.rev), py = y(d.profit);
      return `<rect x="${x}" y="${ry}" width="${w}" height="${H - 28 - ry}" rx="5" fill="var(--navy2)" opacity=".28"><title>${esc(usd(d.rev))}</title></rect>` +
        `<rect x="${x + w * 0.22}" y="${py}" width="${w * 0.56}" height="${Math.max(0, H - 28 - py)}" rx="4" fill="${d.profit < 0 ? 'var(--red)' : 'var(--navy2)'}"><title>${esc(usd(d.profit))}</title></rect>` +
        (d.rev ? `<text x="${x + w / 2}" y="${ry - 6}" text-anchor="middle" font-size="11" fill="var(--mute)" font-weight="700">${esc(usd(d.rev, 0))}</text>` : '') +
        `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="${d.k === T0 ? 'var(--ink)' : 'var(--mute)'}" font-weight="${d.k === T0 ? 800 : 500}">${esc(lbl)}</text>`;
    }).join('');
    // Son siparişler
    const recent = [...fo].sort((x, y2) => y2.o.created - x.o.created).slice(0, 6);
    const ro = recent.map(({ o, s }) => {
      const it = (o.items || [])[0] || {}; const p = P[it.sku];
      const im = imgOf(p);
      const nm = p ? pName(p) : it.name || '';
      const more = (o.items || []).length > 1 ? ` +${o.items.length - 1}` : '';
      const tm = new Date(o.created * 1000).toLocaleString(LOC(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      return `<a href="#siparisler">${im ? `<img src="${esc(im)}" alt="">` : '<span class="ph"></span>'}<span class="t"><b>${esc(nm)}${esc(more)}</b><small>${esc(o.buyer || '')} · ${esc(o.country || '')} · ${esc(tm)}</small></span><span class="p">${esc(usd(+o.total || 0))}<small>${esc(STG()[s])}</small></span></a>`;
    }).join('') || `<div class="empty2">${esc(L('Henüz sipariş yok.', 'No orders yet.', '暂无订单。'))}</div>`;
    // 30 günün en çok satanları
    const from = dayKey(-29); const cnt = {};
    for (const x of fo) if (!x.f.ref && x.f.date >= from) for (const i of x.o.items || []) cnt[i.sku] = (cnt[i.sku] || 0) + (+i.qty || 0);
    const top = Object.entries(cnt).filter(([k]) => P[k]).sort((x, y2) => y2[1] - x[1]).slice(0, 5);
    const ts = top.map(([k, q], i) => { const p = P[k]; const im = imgOf(p); return `<div><span class="n">${i + 1}</span>${im ? `<img src="${esc(im)}" alt="">` : '<span class="ph"></span>'}<span class="nm" title="${esc(pName(p))}">${esc(pName(p))}</span><span class="q">${q}</span></div>`; }).join('') || `<div class="empty2">${esc(L('Son 30 günde satış yok.', 'No sales in the last 30 days.', '最近30天无销售。'))}</div>`;
    // Stok özeti
    const units = products.reduce((s, p) => s + Math.max(0, +p.stock || 0), 0);
    const value = products.reduce((s, p) => s + Math.max(0, +p.stock || 0) * unitCost(p.sku, P), 0);
    // Selam
    const hr = new Date().getHours();
    const hi = hr < 6 ? L('İyi geceler', 'Good night', '晚安') : hr < 12 ? L('Günaydın', 'Good morning', '早上好') : hr < 18 ? L('İyi günler', 'Good afternoon', '下午好') : L('İyi akşamlar', 'Good evening', '晚上好');
    const nm = first();
    const today = new Date().toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' });
    const lastRun = sync && sync.last_run;
    const stale = !lastRun || Date.now() - lastRun > 2 * 3600 * 1000;
    const errRecent = syncErr && syncErr.ts && (!lastRun || syncErr.ts > lastRun);
    const syncTxt = errRecent ? L('Senkron hatası', 'Sync error', '同步错误') : L('Son senkron', 'Last sync', '最近同步') + ': ' + fmtTime(lastRun);

    w.innerHTML = `
      <div class="hHero">
        <div><h2>${esc(L('Hoş geldin', 'Welcome', '欢迎'))}${nm ? ', ' + esc(nm) : ''} 👋</h2>
        <p>${esc(hi)} · ${esc(today)}</p></div>
        <span class="hSync${errRecent || stale ? ' bad' : ''}" title="${esc(errRecent ? syncErr.message || '' : '')}"><i></i>${esc(syncTxt)}</span>
      </div>
      <div class="hK">
        <div class="c"><span class="lb">${esc(L('Bugünkü sipariş', "Today's orders", '今日订单'))}</span><span class="v">${a.n}</span><span class="sub">${esc(L(`${a.units} ürün`, `${a.units} items`, `${a.units} 件`))} ${delta(a.n, b.n)} <span>${esc(L('düne göre', 'vs yesterday', '较昨日'))}</span></span></div>
        <div class="c"><span class="lb">${esc(L('Bugünkü ciro', "Today's revenue", '今日营收'))}</span><span class="v">${esc(usd(a.rev))}</span><span class="sub">${delta(a.rev, b.rev)} <span>${esc(L('Dün', 'Yesterday', '昨天'))}: ${esc(usd(b.rev))}</span></span></div>
        <div class="c hero${a.profit < 0 ? ' neg' : ''}"><span class="lb">${esc(L('Bugünkü net kâr', "Today's net profit", '今日净利润'))}</span><span class="v">${esc(usd(a.profit))}</span><span class="sub">${delta(a.profit, b.profit)} <span>${esc(L('Dün', 'Yesterday', '昨天'))}: ${esc(usd(b.profit))}</span></span></div>
        <div class="c"><span class="lb">${esc(L('Bugünkü reklam', "Today's ad spend", '今日广告支出'))}</span><span class="v">${esc(usd(a.ad))}</span><span class="sub"><span>${esc(L('Dün', 'Yesterday', '昨天'))}: ${esc(usd(b.ad))}</span>${b.ad && b.rev ? `<span class="dl">ROAS ${(b.rev / b.ad).toFixed(2)}</span>` : ''}</span></div>
      </div>
      <div class="qa">
        <a class="pri" href="#siparisler">📦 ${esc(L('Siparişler', 'Orders', '订单'))}</a>
        <a href="#stok">🗂️ ${esc(L('Stok gir', 'Update stock', '更新库存'))}</a>
        <a href="#finans">📈 ${esc(L('Ciro & Kâr', 'Revenue & Profit', '营收与利润'))}</a>
        <a href="https://www.etsy.com/your/orders/sold" target="_blank" rel="noopener">↗ Etsy</a>
      </div>
      <div class="hG">
        <section class="hP ch"><h3>${esc(L('Son 7 gün', 'Last 7 days', '最近7天'))}<a href="#finans">${esc(L('Detaylar', 'Details', '详情'))} →</a></h3>
          <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L('Son 7 günün ciro ve kâr grafiği', 'Revenue and profit, last 7 days', '最近7天营收和利润'))}">${bars}</svg>
          <div class="lg2"><span><i style="background:var(--navy2);opacity:.28"></i>${esc(L('Ciro', 'Revenue', '营收'))}</span><span><i style="background:var(--navy2)"></i>${esc(L('Net kâr', 'Net profit', '净利润'))}</span></div>
          <div class="mon">
            <div><span>${esc(L('Bu ay ciro', 'Month revenue', '本月营收'))}</span><b>${esc(usd(moRev, 0))}</b></div>
            <div><span>${esc(L('Bu ay net kâr', 'Month profit', '本月净利润'))}</span><b style="color:${moPr < 0 ? 'var(--red)' : 'inherit'}">${esc(usd(moPr, 0))}</b></div>
            <div><span>${esc(L('Bu ay sipariş', 'Month orders', '本月订单'))}</span><b>${moN}</b></div>
          </div>
        </section>
        <section class="hP"><h3>${esc(L('Yapılacaklar', 'To do', '待办'))}</h3>
          <div class="todo">${todo.map((t) => `<a class="${t.cls}" href="${t.h}"><b>${t.n}</b><span>${esc(t.t)}<small>${esc(t.s)}</small></span><em>›</em></a>`).join('')}</div>
        </section>
        <section class="hP"><h3>${esc(L('Son siparişler', 'Latest orders', '最新订单'))}<a href="#siparisler">${esc(L('Tümü', 'All', '全部'))} →</a></h3><div class="ro">${ro}</div></section>
        <section class="hP"><h3>${esc(L('Son 30 günün yıldızları', 'Top sellers (30 days)', '30天畅销品'))}<a href="#stok">${esc(L('Stok', 'Stock', '库存'))} →</a></h3><div class="ts">${ts}</div>
          <h3 style="margin-top:16px">${esc(L('Stok durumu', 'Inventory', '库存概况'))}</h3>
          <div class="stv"><div><span>${esc(L('Ürün', 'Products', '产品'))}</span><b>${products.length}</b></div><div><span>${esc(L('Toplam adet', 'Units', '总件数'))}</span><b>${units}</b></div><div><span>${esc(L('Stok değeri', 'Stock value', '库存价值'))}</span><b>${esc(usd(value, 0))}</b></div></div>
        </section>
      </div>`;
  }

  /* ---------- Başlat ---------- */
  renderName();
  route();
  askName();
  setInterval(() => { if (isHome()) renderHome(); }, 60000);
  (async () => {
    const db = await window.reveaUse('db');
    if (!db) return;
    db.collection('products').onSnapshot((s) => { products = s.docs.map((d) => ({ ...d.data(), sku: d.data().sku || d.id })); ZN = products.filter((p) => ZH_NAMES[p.sku] && p.name).map((p) => [p.name, ZH_NAMES[p.sku]]).sort((x, y) => y[0].length - x[0].length); if (lang === 'zh') zNode(document.body); renderHome(); }, () => {});
    db.collection('orders').onSnapshot((s) => { orders = s.docs.map((d) => d.data()); renderHome(); }, () => {});
    db.collection('opay').onSnapshot((s) => { opays = s.docs.map((d) => d.data()); renderHome(); }, () => {});
    db.collection('ads').onSnapshot((s) => { ads = s.docs.map((d) => d.data()); renderHome(); }, () => {});
    db.doc('meta/finance').onSnapshot((s) => { fin = s.exists ? s.data() : null; renderHome(); }, () => {});
    db.doc('meta/sync').onSnapshot((s) => { sync = s.exists ? s.data() : {}; renderHome(); }, () => {});
    db.doc('meta/sync_error').onSnapshot((s) => { syncErr = s.exists ? s.data() : null; renderHome(); }, () => {});
  })();
})();
