// Revea panel — Raporlar sekmesi: Claude'un hazırladığı günlük raporlar (docs/reports/*), en yenisi üstte.
// Yalnızca panel sahibine açılır (auth.js yükler, veritabanında docs_reports_owner kuralı korur).
// Yeni rapor gelince telefona bildirimi report-push işlevi gönderir.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let lang = 'tr', me = '';
  try { lang = localStorage.getItem('stokLang') || 'tr'; me = localStorage.getItem('reveaName') || ''; } catch (_) {}
  if (/oscar|奥斯卡/i.test(me)) return; // ortak bağlantıyla giren Oscar'a gösterilmez
  const L = (tr, en, zh) => (lang === 'en' ? en : lang === 'zh' ? zh : tr);
  const LOC = lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'tr-TR';
  const KIND = {
    reklam: { ic: '📣', t: L('Reklam', 'Ads', '广告') },
    takip: { ic: '📦', t: L('Takip numaraları', 'Tracking numbers', '物流单号') },
    diger: { ic: '📝', t: L('Rapor', 'Report', '报告') },
  };

  const st = document.createElement('style');
  st.textContent = `
  #vNotes[hidden]{display:none}
  #vNotes .wrap{padding-top:16px;padding-bottom:48px;max-width:820px}
  #vNotes h2.nH{margin:0 0 4px;font-size:clamp(22px,3.4vw,30px);font-weight:800;letter-spacing:-.01em}
  #vNotes .nS{margin:0 0 14px;color:var(--mute);font-size:14px}
  .nDay{margin:18px 0 8px;font-size:13px;font-weight:800;color:var(--mute)}
  .nItem{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;text-align:start;border:1px solid var(--line);border-radius:14px;background:var(--bg);color:var(--ink);padding:14px;margin-bottom:8px;cursor:pointer;font:inherit}
  .nItem:hover{background:var(--panel)}
  .nItem .ic{font-size:22px}
  .nItem b{display:block;font-size:16px}
  .nItem small{display:block;color:var(--mute);font-size:14px;line-height:1.4;margin-top:2px}
  .nItem .nw{background:var(--red);color:#fff;font-size:11px;font-weight:800;border-radius:999px;padding:3px 9px}
  .nItem .go{color:var(--mute);font-size:20px}
  .nBack{min-height:44px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);padding:0 14px;font-weight:700;margin-bottom:14px;cursor:pointer}
  .nBody{border:1px solid var(--line);border-radius:16px;padding:16px;font-size:15px;line-height:1.55;overflow-wrap:anywhere}
  .nBody h3{margin:20px 0 6px;font-size:17px}.nBody>:first-child{margin-top:0}.nBody>:last-child{margin-bottom:0}
  .nBody p{margin:0 0 10px}.nBody ul,.nBody ol{margin:0 0 10px;padding-inline-start:20px}.nBody li{margin:4px 0}
  .nBody .tb{overflow-x:auto;margin:0 0 12px}.nBody table{border-collapse:collapse;font-size:14px}
  .nBody th,.nBody td{border:1px solid var(--line);padding:7px 10px;text-align:start;white-space:nowrap}.nBody th{background:var(--panel)}
  @media(max-width:560px){body nav.nav .wrap{grid-template-columns:repeat(3,minmax(0,1fr))!important}}
  `;
  document.head.appendChild(st);

  // Basit metin biçimi: başlık, kalın, liste, tablo. Metin önce zararsız hale getirilir.
  const inl = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  function md(src) {
    const ls = String(src || '').split(/\r?\n/), out = [], stack = [];
    const close = (to = -1) => { while (stack.length && stack[stack.length - 1].ind > to) out.push(`</li></${stack.pop().tag}>`); };
    for (let i = 0; i < ls.length; i++) {
      const l = ls[i], h = l.match(/^#{1,6}\s+(.*)/), li = l.match(/^(\s*)([-*]|\d+\.)\s+(.*)/);
      if (!l.trim()) { if (!/^\s*([-*]|\d+\.)\s/.test(ls[i + 1] || '')) close(); continue; }
      if (li) {
        const ind = li[1].length, tag = /\d/.test(li[2]) ? 'ol' : 'ul', top = () => stack[stack.length - 1];
        close(ind);
        if (top() && top().ind === ind && top().tag === tag) out.push('</li>');
        else { if (top() && top().ind === ind) close(ind - 1); stack.push({ ind, tag }); out.push(`<${tag}>`); }
        out.push('<li>' + inl(li[3])); continue;
      }
      close();
      if (h) { out.push(`<h3>${inl(h[1])}</h3>`); continue; }
      if (/^\s*\|/.test(l) && /^\s*\|[\s:|-]+\|\s*$/.test(ls[i + 1] || '')) {
        const row = (x) => x.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const cells = (x, t) => '<tr>' + row(x).map((c) => `<${t}>${inl(c)}</${t}>`).join('') + '</tr>';
        let t = cells(l, 'th'); i += 2;
        for (; /^\s*\|/.test(ls[i] || ''); i++) t += cells(ls[i], 'td');
        i--; out.push(`<div class="tb"><table>${t}</table></div>`); continue;
      }
      out.push(`<p>${inl(l)}</p>`);
    }
    close();
    return out.join('');
  }

  const nav = $('.nav .wrap');
  const tab = document.createElement('a');
  tab.href = '#raporlar'; tab.id = 'nNotes';
  tab.innerHTML = `${esc(L('Raporlar', 'Reports', '报告'))}<b hidden></b>`;
  nav.appendChild(tab);
  const view = document.createElement('div');
  view.id = 'vNotes'; view.hidden = true;
  view.innerHTML = '<div class="wrap" id="ntWrap"></div>';
  const anchor = $('#vOrders'); anchor.parentNode.insertBefore(view, anchor);

  let list = null, err = false, read = [];
  try { read = JSON.parse(localStorage.getItem('reveaRepRead') || '[]'); } catch (_) {}
  const isNew = (r) => !r.old && !read.includes(r.id);
  function markRead(id) { if (read.includes(id)) return; read = [...read, id].slice(-400); try { localStorage.setItem('reveaRepRead', JSON.stringify(read)); } catch (_) {} }
  const fmtDay = (k) => new Date(k + 'T12:00:00').toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long' });
  const openId = () => (location.hash.match(/^#raporlar\/([\w-]+)$/) || [])[1] || '';
  const on = () => /^#raporlar(\/|$)/.test(location.hash);

  function badge() { const n = (list || []).filter(isNew).length, b = $('b', tab); b.textContent = n || ''; b.hidden = !n; }
  function render() {
    if (view.hidden) return badge();
    const w = $('#ntWrap'), id = openId(), r = id && (list || []).find((x) => x.id === id);
    if (r) {
      markRead(id);
      const k = KIND[r.kind] || KIND.diger;
      w.innerHTML = `<button type="button" class="nBack">‹ ${esc(L('Tüm raporlar', 'All reports', '所有报告'))}</button>
        <h2 class="nH">${k.ic} ${esc(r.title)}</h2><p class="nS">${esc(fmtDay(r.day))}</p><article class="nBody">${md(r.body)}</article>`;
      return badge();
    }
    let h = `<h2 class="nH">${esc(L('Raporlar', 'Reports', '报告'))}</h2><p class="nS">${esc(L('Günlük raporların burada. Okumak için dokun.', 'Your daily reports. Tap one to read it.', '您的每日报告，点击阅读。'))}</p>`;
    if (err) h += `<p>${esc(L('Raporlar yüklenemedi. Sayfayı yenile.', 'Could not load reports. Refresh the page.', '无法加载报告，请刷新页面。'))}</p>`;
    else if (!list) h += `<p>${esc(L('Yükleniyor…', 'Loading…', '加载中…'))}</p>`;
    else if (!list.length) h += `<p>${esc(L('Henüz rapor yok.', 'No reports yet.', '暂无报告。'))}</p>`;
    let day = '';
    for (const x of list || []) {
      const k = KIND[x.kind] || KIND.diger;
      if (x.day !== day) { day = x.day; h += `<h3 class="nDay">${esc(fmtDay(day))}</h3>`; }
      h += `<button type="button" class="nItem" data-id="${esc(x.id)}"><span class="ic" aria-hidden="true">${k.ic}</span><span><b>${esc(x.title)}</b><small>${esc(x.sum)}</small></span>${isNew(x) ? `<span class="nw">${esc(L('YENİ', 'NEW', '新'))}</span>` : '<span class="go" aria-hidden="true">›</span>'}</button>`;
    }
    w.innerHTML = h; badge();
  }
  view.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    location.hash = b.dataset.id ? '#raporlar/' + b.dataset.id : '#raporlar';
  });
  function route() {
    const o = on(), was = !view.hidden;
    view.hidden = !o;
    tab.setAttribute('aria-current', o ? 'page' : 'false');
    if (!o) return;
    for (const id of ['vStock', 'vOrders', 'vFin', 'vHome', 'vReport']) { const v = document.getElementById(id); if (v) v.hidden = true; }
    document.body.classList.remove('home-on');
    for (const id of ['nStock', 'nOrders', 'nFin', 'nHome', 'nReport']) document.getElementById(id)?.setAttribute('aria-current', 'false');
    render();
    if (was || openId()) scrollTo(0, 0);
  }
  addEventListener('hashchange', route);

  (async () => {
    const db = await window.reveaUse('db'); if (!db) return;
    db.collection('reports').onSnapshot((s) => {
      err = false;
      list = s.docs.map((d) => ({ ...d.data(), id: d.id })).filter((r) => /^\d{4}-\d\d-\d\d$/.test(r.day || ''))
        .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : (b.ts || 0) - (a.ts || 0)));
      render();
    }, () => { err = !list; render(); });
  })();
  route();
})();
