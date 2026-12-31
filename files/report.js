// Revea panel — Rapor sekmesi (seçilen günün raporu) ve kişiye özel saatte günlük rapor bildirimi.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let lang = 'tr';
  try { lang = localStorage.getItem('stokLang') || 'tr'; } catch (_) {}
  const L = (tr, en, zh) => (lang === 'en' ? en : lang === 'zh' ? zh : tr);
  const LOC = lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'tr-TR';
  const sb = window.sb;
  const VAPID = 'BGEv4H3RDTvHtOckJ5r6SS_YV6ZB-VxhHPD007Vlsu-8V95LjedBGjTvFwEwZbPH1McPxItXgunJgi6rKSGvLWs';
  const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul';
  const DEF_TIME = /^Asia\/(Shanghai|Chongqing|Harbin|Urumqi|Hong_Kong|Macau|Taipei)$/.test(TZ) ? '18:30' : '22:30';

  /* ---------- Stil ---------- */
  const st = document.createElement('style');
  st.textContent = `
  #vReport[hidden]{display:none}
  #vReport .wrap{padding-top:16px;padding-bottom:48px}
  .rTop{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px}
  .rTop h2{margin:0;font-size:clamp(22px,3.4vw,30px);font-weight:800;letter-spacing:-.01em}
  .rTop .ctl{display:flex;gap:6px;align-items:center}
  .rTop input[type=date]{min-height:40px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--panel);color:var(--ink);font-size:15px}
  .rTop button{min-height:40px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);padding:0 12px;font-weight:700}
  .rK{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
  .rK div{border:1px solid var(--line);border-radius:14px;padding:12px 14px;display:grid;gap:2px}
  .rK span{font-size:12px;color:var(--mute);font-weight:700}
  .rK b{font-size:24px;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
  .rK .hi{background:linear-gradient(135deg,#0f1f3d,#1d3a6e);color:#fff;border-color:transparent}
  .rK .hi span{color:#c6d1e8}
  .rK .hi.neg{background:linear-gradient(135deg,#8a0114,#d0021b)}
  .rK .hi.warn{background:linear-gradient(135deg,#8a5a00,#c98a00)}
  .rK .rSub{font-size:12px;color:var(--mute);font-weight:600}
  .rK .hi .rSub{color:#e6ecf7}
  .rG{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:12px;margin-top:12px}
  .rP{border:1px solid var(--line);border-radius:16px;padding:14px 16px;min-width:0}
  .rP h3{margin:0 0 10px;font-size:16px;display:flex;justify-content:space-between;gap:8px;align-items:center}
  .rP h3 small{font-size:12px;color:var(--mute);font-weight:600}
  .rL{display:grid;gap:6px;margin:0;padding:0;list-style:none}
  .rL li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;font-size:14px;padding:6px 0;border-bottom:1px solid var(--line)}
  .rL li:last-child{border-bottom:0}
  .rL li small{display:block;color:var(--mute);font-size:12px}
  .rL .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bd{font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;align-self:center;white-space:nowrap}
  .bd.r{background:var(--red);color:#fff}.bd.y{background:#fff1c7;color:#6b4d00}.bd.g{background:#1f7a4d;color:#fff}.bd.n{background:var(--panel);color:var(--mute)}
  .rE{color:var(--mute);font-size:14px}
  .nCard{border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin-top:12px;display:grid;gap:10px;background:var(--panel)}
  .nCard h3{margin:0;font-size:16px}
  .nCard p{margin:0;color:var(--mute);font-size:13px}
  .nCard .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .nCard input[type=time]{min-height:42px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--bg);color:var(--ink);font-size:16px}
  .nCard button{min-height:42px;border:0;border-radius:10px;padding:0 14px;font-weight:800;background:var(--navy);color:#fff}
  .nCard button.sec{background:var(--bg);color:var(--ink);border:1px solid var(--line)}
  .nCard .st{font-size:13px;font-weight:700}
  @media(max-width:560px){ body nav.nav .wrap{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:5px} body nav.nav a{font-size:12px;padding:10px 2px} }
  `;
  document.head.appendChild(st);

  /* ---------- Menü ve görünüm ---------- */
  const nav = $('.nav .wrap');
  if (nav && !$('#nReport')) { const a = document.createElement('a'); a.href = '#rapor'; a.id = 'nReport'; a.textContent = L('Rapor', 'Report', '报告'); nav.appendChild(a); }
  const view = document.createElement('div');
  view.id = 'vReport'; view.hidden = true;
  view.innerHTML = '<div class="wrap" id="rWrap"></div>';
  const anchor = $('#vOrders'); anchor.parentNode.insertBefore(view, anchor);
  let day = '';
  function route() {
    const on = location.hash === '#rapor';
    view.hidden = !on;
    $('#nReport')?.setAttribute('aria-current', on ? 'page' : 'false');
    if (on) {
      for (const id of ['vStock', 'vOrders', 'vFin', 'vHome']) { const v = document.getElementById(id); if (v) v.hidden = true; }
      document.body.classList.remove('home-on');
      for (const id of ['nStock', 'nOrders', 'nFin', 'nHome']) document.getElementById(id)?.setAttribute('aria-current', 'false');
      render();
    }
  }
  addEventListener('hashchange', () => setTimeout(route, 0));

  /* ---------- Hesap ---------- */
  let products = [], orders = [], ads = [], fin = null, myPush = null, visits = [], todosD = [], paysD = [];
  const DEF_FIN = { rates: { CNY: 6.70, TRY: 51.24, EUR: 0.927 }, cost: { kemer: { amt: 19.8, cur: 'CNY' }, cakmak: { amt: 28, cur: 'CNY' }, cuzdan: { amt: 47, cur: 'CNY' }, cuzdan_takip: { amt: 69, cur: 'CNY' } }, tracker_skus: ['RV-CZD-03', 'RV-CZD-04', 'RV-CZD-05'], ship1: 9.7, ship2: 14.8, fee_tx: 0.065, fee_pay_pct: 0.03, fee_pay_fix: 0.25, fee_listing: 0.20 };
  const F = () => ({ ...DEF_FIN, ...(fin || {}) });
  const toUsd = (a, c) => { a = +a || 0; if (!c || c === 'USD') return a; const r = (F().rates || {})[c]; return r ? a / r : a; };
  const usd = (v, d = 2) => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const dkey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dOf = (sec) => dkey(new Date(sec * 1000));
  const fmtD = (k) => new Date(k + 'T12:00:00').toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long' });
  const short = (sec) => new Date(sec * 1000).toLocaleDateString(LOC, { day: '2-digit', month: 'short' });
  function unitCost(sku, P) { const p = P[sku]; if (!p) return 0; const f = F(); const k = (f.tracker_skus || []).includes(sku) ? 'cuzdan_takip' : p.category; const c = (f.cost || {})[k]; return c ? toUsd(c.amt, c.cur) : 0; }
  const shipCost = (q) => { const f = F(); return q <= 0 ? 0 : q === 1 ? +f.ship1 : (+f.ship2) + (q - 2) * ((+f.ship2) - (+f.ship1)); };
  const isRef = (o) => /refund|cancel/i.test(o.status || '') || o.refunded;
  function ofin(o, P) {
    const f = F(), q = o.qty || (o.items || []).reduce((a, i) => a + (+i.qty || 0), 0) || 1;
    const net = (+o.sub || 0) + (+o.ship_chg || 0), ref = isRef(o);
    const fees = window.isMkt && window.isMkt(o) ? (ref ? 0 : window.amzFee(o, f, net)) : (ref ? 0 : f.fee_tx * net) + f.fee_pay_pct * (+o.total || 0) + (+f.fee_pay_fix) + f.fee_listing * q;
    const cogs = (o.items || []).reduce((a, i) => a + unitCost(i.sku, P) * (+i.qty || 0), 0);
    const rev = ref ? 0 : net, sh = shipCost(q);
    return { q, rev, ref, fees, cogs, sh, profit: rev - fees - cogs - sh };
  }
  const itemTxt = (o) => (o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ');

  function render() {
    const w = $('#rWrap'); if (!w || view.hidden) return;
    const today = dkey(new Date());
    if (!day) day = today;
    const P = Object.fromEntries(products.map((p) => [p.sku, p]));
    const fo = orders.map((o) => ({ o, f: ofin(o, P) }));
    const dayO = fo.filter((x) => dOf(x.o.created) === day);
    const live = dayO.filter((x) => !x.f.ref);
    const S = (xs, k) => xs.reduce((s, x) => s + x.f[k], 0);
    const ad = ads.filter((a) => a.date === day);
    const adS = ad.reduce((s, a) => s + (+a.spend_usd || 0), 0), adR = ad.reduce((s, a) => s + (+a.ad_sales_usd || 0), 0);
    const rev = S(live, 'rev'), profit = S(dayO, 'profit') - adS;
    const shipped = orders.filter((o) => o.shipped_at && dOf(o.shipped_at) === day);
    const delivered = []; for (const o of orders) for (const t of o.tracking || []) if (t.status === 'Teslim edildi' && t.status_ts && dOf(t.status_ts) === day) delivered.push({ o, t });
    const nowS = Date.now() / 1000;
    const todo = orders.filter((o) => !isRef(o) && !o.is_shipped && !(window.payWait && window.payWait(o))).sort((a, b) => (a.expected_ship || 9e9) - (b.expected_ship || 9e9));
    const from14 = nowS - 14 * 86400, sold14 = {};
    for (const o of orders) if (!isRef(o) && o.created >= from14) for (const i of o.items || []) sold14[i.sku] = (sold14[i.sku] || 0) + (+i.qty || 0);
    const risk = products.map((p) => { const v = (sold14[p.sku] || 0) / 14; return { p, v, days: v ? (+p.stock || 0) / v : Infinity }; })
      .filter((x) => (+x.p.stock || 0) <= 1 || x.days < 7).sort((a, b) => a.days - b.days);
    const mk = day.slice(0, 7);
    const mo = fo.filter((x) => dOf(x.o.created).startsWith(mk) && dOf(x.o.created) <= day);
    const moAd = ads.filter((a) => (a.date || '').startsWith(mk) && a.date <= day).reduce((s, a) => s + (+a.spend_usd || 0), 0);
    const topM = {}; for (const x of mo) if (!x.f.ref) for (const i of x.o.items || []) topM[i.sku] = (topM[i.sku] || 0) + (+i.qty || 0);
    const top3 = Object.entries(topM).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const card = (l, v, c = '') => `<div class="${c}"><span>${esc(l)}</span><b>${esc(v)}</b></div>`;
    const card2 = (l, v, sub, c = '') => `<div class="${c}"><span>${esc(l)}</span><b>${esc(v)}</b>${sub ? `<small class="rSub">${esc(sub)}</small>` : ''}</div>`;
    // Seçilen günün sınırları (yerel saat)
    const d0 = new Date(day + 'T00:00:00').getTime(), d1 = d0 + 86400000 - 1;
    const inDay = (ms) => ms && ms >= d0 && ms <= d1;
    // 1) Oscar'ın işleri: o gün açık olan ya da o gün bitirilen işler
    const tRel = todosD.filter((t) => t.text && (t.created || 0) <= d1 && (!t.done || (t.done_at || 0) >= d0));
    const tDone = tRel.filter((t) => t.done && (t.done_at || 0) <= d1).length;
    // 2) O gün eklenen kargo ödemeleri
    const pDay = paysD.filter((x) => inDay(x.created));
    const pSum = pDay.reduce((a, x) => a + (+x.amount || 0), 0);
    // 3) O gün gönderilmesi gereken kargolar: son günü o gün (ya da gecikmiş) olanlar + o gün gönderilenler
    const dueSet = orders.filter((o) => !isRef(o) && (
      (o.shipped_at && dOf(o.shipped_at) === day) ||
      (!(window.payWait && window.payWait(o)) && o.expected_ship && dOf(o.expected_ship) <= day && (!o.is_shipped || (o.shipped_at && o.shipped_at * 1000 >= d0)))
    ));
    const dueDone = dueSet.filter((o) => o.is_shipped && o.shipped_at && o.shipped_at * 1000 <= d1).length;
    // 4) O gün gönderilen kargoların kargo maliyeti
    const shipCostDay = shipped.filter((o) => !isRef(o)).reduce((a, o) => a + shipCost(o.qty || (o.items || []).reduce((q, i) => q + (+i.qty || 0), 0) || 1), 0);
    const li = (main, sub, badge) => `<li><span class="t">${esc(main)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${badge || ''}</li>`;
    const empty = (t) => `<p class="rE">${esc(t)}</p>`;

    w.innerHTML = `
      <div class="rTop"><h2>${esc(L('Günlük rapor', 'Daily report', '每日报告'))} · ${esc(fmtD(day))}</h2>
        <div class="ctl"><button type="button" data-d="-1" aria-label="${esc(L('Önceki gün', 'Previous day', '前一天'))}">‹</button><input type="date" id="rDay" value="${day}" max="${today}"><button type="button" data-d="1" aria-label="${esc(L('Sonraki gün', 'Next day', '后一天'))}" ${day >= today ? 'disabled' : ''}>›</button></div></div>
      <div class="rK">
        ${card2(L('Oscar · yapılan işler', 'Oscar · tasks done', 'Oscar · 已完成任务'), `${tDone}/${tRel.length}`, tRel.length ? (tDone === tRel.length ? L('Hepsi tamam ✓', 'All done ✓', '全部完成 ✓') : L(`${tRel.length - tDone} iş bekliyor`, `${tRel.length - tDone} open`, `${tRel.length - tDone} 项未完成`)) : L('İş yok', 'No tasks', '没有任务'), 'hi' + (tRel.length && tDone < tRel.length ? ' warn' : ''))}
        ${card2(L('Kargo ödemeleri', 'Shipping payments', '运费付款'), usd(pSum), L(`${pDay.length} ödeme`, `${pDay.length} payments`, `${pDay.length} 笔`))}
        ${card2(L('Gönderilmesi gereken kargolar', 'Parcels due', '应发货包裹'), `${dueDone}/${dueSet.length}`, dueSet.length ? (dueDone === dueSet.length ? L('Hepsi gönderildi ✓', 'All shipped ✓', '全部已发货 ✓') : L(`${dueSet.length - dueDone} gönderilmedi`, `${dueSet.length - dueDone} not shipped`, `${dueSet.length - dueDone} 个未发货`)) : L('Gönderilecek kargo yok', 'Nothing due', '没有应发货'))}
        ${card2(L('Günlük kargo maliyeti', 'Daily shipping cost', '每日运费'), usd(shipCostDay), L(`${shipped.length} kargo gönderildi`, `${shipped.length} parcels shipped`, `已发货 ${shipped.length} 个`))}
      </div>
      <div class="rG">
        <section class="rP"><h3>${esc(L('Bugün yapılacaklar', 'To do', '待办'))}<small>${todo.length}</small></h3>
          ${todo.length ? `<ul class="rL">${todo.slice(0, 12).map((o) => { const late = o.expected_ship && o.expected_ship < nowS; const last = o.expected_ship && dOf(o.expected_ship) === today; return li(`#${o.receipt_id} · ${itemTxt(o)}`, `${o.buyer || ''} · ${o.country || ''}${o.expected_ship ? ' · ' + L('son gün', 'ship by', '截止') + ' ' + short(o.expected_ship) : ''}`, late ? `<span class="bd r">${esc(L('GECİKTİ', 'LATE', '已延迟'))}</span>` : last ? `<span class="bd y">${esc(L('BUGÜN SON GÜN', 'DUE TODAY', '今天截止'))}</span>` : ''); }).join('')}</ul>` : empty(L('Gönderilecek sipariş yok.', 'Nothing to ship.', '没有待发货订单。'))}
        </section>
        <section class="rP"><h3>${esc(L('Kargoya verilenler', 'Shipped', '已发货'))}<small>${shipped.length}</small></h3>
          ${shipped.length ? `<ul class="rL">${shipped.map((o) => li(`#${o.receipt_id} · ${itemTxt(o)}`, `${o.country || ''} · ${(o.tracking || []).map((t) => `${t.carrier || ''} ${t.code || ''}`).join(', ')}`)).join('')}</ul>` : empty(L('Bu gün kargoya verilen sipariş yok.', 'Nothing shipped this day.', '当天没有发货。'))}
        </section>
        <section class="rP"><h3>${esc(L('Teslim edilenler', 'Delivered', '已送达'))}<small>${delivered.length}</small></h3>
          ${delivered.length ? `<ul class="rL">${delivered.map(({ o }) => li(`#${o.receipt_id} · ${itemTxt(o)}`, `${o.buyer || ''} · ${o.country || ''}`, `<span class="bd g">✓</span>`)).join('')}</ul>` : empty(L('Bu gün teslim edilen sipariş yok.', 'Nothing delivered this day.', '当天没有送达。'))}
        </section>
        <section class="rP"><h3>${esc(L('Stok uyarıları', 'Stock alerts', '库存提醒'))}<small>${risk.length}</small></h3>
          ${risk.length ? `<ul class="rL">${risk.map((x) => li(`${x.p.sku} · ${x.p.name}`, `${L('Stok', 'Stock', '库存')}: ${x.p.stock}` + (isFinite(x.days) ? ` · ${L('tahmini', 'about', '约')} ${Math.max(0, Math.floor(x.days))} ${L('günde biter', 'days left', '天后售罄')}` : ''), `<span class="bd ${(+x.p.stock || 0) <= 1 ? 'r' : 'y'}">${(+x.p.stock || 0) <= 1 ? esc(L('KRİTİK', 'LOW', '低')) : esc(L('AZALIYOR', 'RUNNING LOW', '即将售罄'))}</span>`)).join('')}</ul>` : empty(L('Stoklar yeterli.', 'Stock levels are fine.', '库存充足。'))}
        </section>
        <section class="rP"><h3>${esc(L('Ay başından bu güne', 'Month to date', '本月至今'))}</h3>
          <div class="rK">${card(L('Ciro', 'Revenue', '营收'), usd(mo.reduce((s, x) => s + x.f.rev, 0), 0))}${card(L('Net kâr', 'Net profit', '净利润'), usd(mo.reduce((s, x) => s + x.f.profit, 0) - moAd, 0))}${card(L('Sipariş', 'Orders', '订单'), String(mo.filter((x) => !x.f.ref).length))}</div>
          ${top3.length ? `<ul class="rL" style="margin-top:8px">${top3.map(([k, q], i) => li(`${i + 1}. ${(P[k] || {}).name || k}`, k, `<span class="bd n">${q}</span>`)).join('')}</ul>` : ''}
        </section>
      </div>
      <section class="rP" style="margin-top:12px"><h3>👥 ${esc(L('Uygulamaya girenler', 'Who opened the app', '打开应用的人'))}<small>${esc(fmtD(day))}</small></h3>${visitorsHtml()}</section>
      <div class="nCard" id="nCard"></div>
      <section class="rP" style="margin-top:12px"><h3>💰 ${esc(L('Finans özeti', 'Finance summary', '财务摘要'))}<small>${esc(fmtD(day))}</small></h3>
      <div class="rK">
        ${card(L('Net kâr', 'Net profit', '净利润'), usd(profit), 'hi' + (profit < 0 ? ' neg' : ''))}
        ${card(L('Ciro', 'Revenue', '营收'), usd(rev))}
        ${card(L('Sipariş / ürün', 'Orders / items', '订单 / 件数'), `${live.length} / ${live.reduce((s, x) => s + x.f.q, 0)}`)}
        ${card(L('Reklam', 'Ad spend', '广告'), usd(adS) + (adR && adS ? ` · ROAS ${(adR / adS).toFixed(2)}` : ''))}
        ${card(L('Pazaryeri kesintileri', 'Marketplace fees', '平台费用'), usd(S(dayO, 'fees')))}
        ${card(L('Ürün + kargo maliyeti', 'Product + shipping', '产品 + 运费'), usd(S(dayO, 'cogs') + S(dayO, 'sh')))}
      </div>
      </section>
`;
    renderNotify();
  }

  function visitorsHtml() {
    const vs = visits.filter((v) => v.start && dkey(new Date(v.start)) === day);
    if (!vs.length) return `<p class="rE">${esc(L('Bu gün kayıt yok.', 'No visits this day.', '当天没有记录。'))}</p>`;
    const by = {};
    for (const v of vs) {
      const k = (v.name || '').trim() || L('İsimsiz cihaz', 'Unnamed device', '未命名设备') + ' · ' + String(v.dev || '').slice(0, 4);
      const g = by[k] || (by[k] = { n: 0, min: 0, first: v.start, last: v.end || v.start, dev: new Set(), ua: v.ua || '' });
      g.n++; g.min += Math.max(1, Math.round(((v.end || v.start) - v.start) / 60000)); g.first = Math.min(g.first, v.start); g.last = Math.max(g.last, v.end || v.start); g.dev.add(v.dev);
    }
    const t = (ms) => new Date(ms).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
    return `<ul class="rL">${Object.entries(by).sort((a, b) => b[1].last - a[1].last).map(([k, g]) => `<li><span class="t">${esc(k)}<small>${esc(L(`${g.n} giriş · toplam ~${g.min} dk · ${t(g.first)}–${t(g.last)}`, `${g.n} visits · ~${g.min} min total · ${t(g.first)}–${t(g.last)}`, `${g.n} 次 · 共约 ${g.min} 分钟 · ${t(g.first)}–${t(g.last)}`))}${g.ua ? ' · ' + esc(g.ua) : ''}</small></span><span class="bd n">${g.n}×</span></li>`).join('')}</ul>`;
  }

  $('#vReport').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-d]'); if (!b) return;
    const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + +b.dataset.d);
    const k = dkey(d); if (k > dkey(new Date())) return; day = k; render();
  });
  $('#vReport').addEventListener('change', (e) => { if (e.target.id === 'rDay' && e.target.value) { day = e.target.value; render(); } });

  /* ---------- Bildirim ayarı ---------- */
  const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
  async function subId(endpoint) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)); return [...new Uint8Array(h)].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join(''); }
  let myId = ''; try { myId = localStorage.getItem('reveaPushId') || ''; } catch (_) {}
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  let nMsg = '';
  function renderNotify() {
    const c = $('#nCard'); if (!c) return;
    const on = myPush && myPush.enabled !== false && Notification.permission === 'granted';
    const time = (myPush && myPush.time) || DEF_TIME;
    let body;
    if (!supported) body = `<p>${esc(iOS && !standalone ? L('iPhone\'da bildirim almak için önce Safari\'de Paylaş → Ana Ekrana Ekle de, sonra uygulamayı ana ekrandaki ikondan aç.', 'On iPhone, first tap Share → Add to Home Screen in Safari, then open the app from the home screen icon.', '在 iPhone 上，请先在 Safari 中点击“分享 → 添加到主屏幕”，然后从主屏幕图标打开应用。') : L('Bu tarayıcı bildirimleri desteklemiyor.', 'This browser does not support notifications.', '此浏览器不支持通知。'))}</p>`;
    else body = `<p>${esc(L(`Her gün seçtiğin saatte günün özeti bu cihaza bildirim olarak gelir. Saat dilimin: ${TZ}.`, `A summary of the day arrives on this device every day at the time you choose. Your time zone: ${TZ}.`, `每天在您选择的时间，当天摘要会以通知形式发送到此设备。您的时区：${TZ}。`))}</p>
      <div class="row"><label>${esc(L('Saat', 'Time', '时间'))} <input type="time" id="nTime" value="${esc(time)}"></label>
      ${on ? `<button type="button" id="nTest">${esc(L('Test bildirimi gönder', 'Send test notification', '发送测试通知'))}</button><button type="button" class="sec" id="nOff">${esc(L('Kapat', 'Turn off', '关闭'))}</button>`
        : `<button type="button" id="nOn">🔔 ${esc(L('Bildirimleri aç', 'Turn on notifications', '开启通知'))}</button>`}</div>
      <span class="st">${esc(on ? L(`Açık · her gün ${time}`, `On · daily at ${time}`, `已开启 · 每天 ${time}`) : Notification.permission === 'denied' ? L('Bildirim izni tarayıcı ayarlarından kapatılmış.', 'Notifications are blocked in browser settings.', '通知已在浏览器设置中被阻止。') : L('Kapalı', 'Off', '已关闭'))}</span>`;
    c.innerHTML = `<h3>🔔 ${esc(L('Günlük rapor bildirimi', 'Daily report notification', '每日报告通知'))}</h3>${body}${nMsg ? `<span class="st">${esc(nMsg)}</span>` : ''}`;
  }
  async function savePush(extra) {
    const db = await window.reveaUse('db');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
    const id = await subId(sub.endpoint);
    let name = ''; try { name = localStorage.getItem('reveaName') || ''; } catch (_) {}
    const doc = { sub: sub.toJSON(), name, tz: TZ, time: ($('#nTime') && $('#nTime').value) || DEF_TIME, lang, url: location.origin + location.pathname, enabled: true, updated: Date.now(), ...(extra || {}) };
    await db.doc('push/' + id).set(doc);
    myId = id; myPush = doc; try { localStorage.setItem('reveaPushId', id); } catch (_) {}
  }
  $('#vReport').addEventListener('click', async (e) => {
    const t = e.target;
    try {
      if (t.id === 'nOn') {
        const p = await Notification.requestPermission();
        if (p !== 'granted') { nMsg = L('İzin verilmedi.', 'Permission not granted.', '未授予权限。'); renderNotify(); return; }
        await savePush(); nMsg = L('Bildirimler açıldı ✓', 'Notifications on ✓', '通知已开启 ✓'); renderNotify();
      } else if (t.id === 'nOff') {
        const db = await window.reveaUse('db');
        if (myId) await db.doc('push/' + myId).update({ enabled: false });
        myPush = { ...(myPush || {}), enabled: false }; nMsg = ''; renderNotify();
      } else if (t.id === 'nTest') {
        nMsg = L('Gönderiliyor…', 'Sending…', '发送中…'); renderNotify();
        const { data, error } = await sb.functions.invoke('notify', { body: { id: myId } });
        nMsg = data && data.ok && data.sent ? L('Test bildirimi gönderildi ✓', 'Test notification sent ✓', '测试通知已发送 ✓') : L('Gönderilemedi', 'Could not send', '无法发送') + (error ? ': ' + error.message : '');
        renderNotify();
      }
    } catch (x) { nMsg = L('Hata: ', 'Error: ', '错误：') + (x && x.message || x); renderNotify(); }
  });
  $('#vReport').addEventListener('change', async (e) => {
    if (e.target.id !== 'nTime' || !myId || !myPush || myPush.enabled === false) return;
    const db = await window.reveaUse('db');
    await db.doc('push/' + myId).update({ time: e.target.value, last_sent: '' });
    myPush.time = e.target.value; nMsg = L('Saat kaydedildi ✓', 'Time saved ✓', '时间已保存 ✓'); renderNotify();
  });

  /* ---------- Veriler ---------- */
  (async () => {
    const db = await window.reveaUse('db'); if (!db) return;
    db.collection('products').onSnapshot((s) => { products = s.docs.map((d) => ({ ...d.data(), sku: d.data().sku || d.id })); render(); }, () => {});
    db.collection('orders').onSnapshot((s) => { orders = s.docs.map((d) => d.data()); render(); }, () => {});
    db.collection('ads').onSnapshot((s) => { ads = s.docs.map((d) => d.data()); render(); }, () => {});
    db.doc('meta/finance').onSnapshot((s) => { fin = s.exists ? s.data() : null; render(); }, () => {});
    db.collection('visits').onSnapshot((s) => { visits = s.docs.map((d) => d.data()); render(); }, () => {});
    db.collection('todos').onSnapshot((s) => { todosD = s.docs.map((d) => d.data()); render(); }, () => {});
    db.collection('payments').onSnapshot((s) => { paysD = s.docs.map((d) => d.data()); render(); }, () => {});
    startVisit(db);
    if (myId) db.doc('push/' + myId).onSnapshot((s) => { myPush = s.exists ? s.data() : null; renderNotify(); }, () => {});
    if (supported && myId && Notification.permission === 'granted') { try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (!sub) { myId = ''; } } catch (_) {} }
  })();
  /* ---------- Giriş kaydı: kim, ne zaman, ne kadar ---------- */
  function devName() {
    const u = navigator.userAgent;
    const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Linux';
    return os + (standalone ? ' · ' + L('uygulama', 'app', '应用') : ' · ' + L('tarayıcı', 'browser', '浏览器'));
  }
  let dev = ''; try { dev = localStorage.getItem('reveaDev') || ''; if (!dev) { dev = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); localStorage.setItem('reveaDev', dev); } } catch (_) { dev = 'x' + Math.random().toString(36).slice(2, 10); }
  let visitId = '', visitStart = 0, hiddenAt = 0;
  const myName = () => { try { return localStorage.getItem('reveaName') || ''; } catch (_) { return ''; } };
  async function startVisit(db) {
    visitStart = Date.now(); visitId = `visits/${visitStart}-${dev.slice(0, 6)}`;
    try { await db.doc(visitId).set({ dev, name: myName(), start: visitStart, end: visitStart, ua: devName(), tz: TZ, lang }); } catch (_) {}
  }
  async function touchVisit() {
    if (!visitId) return;
    try { const db = await window.reveaUse('db'); await db.doc(visitId).update({ end: Date.now(), name: myName() }); } catch (_) {}
  }
  setInterval(() => { if (document.visibilityState === 'visible') touchVisit(); }, 120000);
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); touchVisit(); }
    else if (hiddenAt && Date.now() - hiddenAt > 30 * 60000) { const db = await window.reveaUse('db'); startVisit(db); }
    if (document.visibilityState === 'visible' && location.hash === '#siparisler') fastSync();
  });
  addEventListener('pagehide', () => touchVisit());

  /* ---------- Siparişler açıkken Etsy ile hızlı eşitleme ---------- */
  let lastFast = 0;
  async function fastSync() {
    if (Date.now() - lastFast < 30000) return; lastFast = Date.now();
    try { await sb.functions.invoke('sync', { body: { mode: 'fast' } }); } catch (_) {}
  }
  addEventListener('hashchange', () => { if (location.hash === '#siparisler') fastSync(); });
  setInterval(() => { if (location.hash === '#siparisler' && document.visibilityState === 'visible') fastSync(); }, 60000);
  if (location.hash === '#siparisler') fastSync();

  route();
})();
