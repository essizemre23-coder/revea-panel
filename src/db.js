// Revea panel — Supabase bağlantı katmanı.
// Panel kodu Claude'daki veritabanı arayüzüyle (collection/doc/onSnapshot) yazıldı;
// bu dosya aynı arayüzü Supabase üzerinde sağlar, böylece panel kodu neredeyse hiç değişmez.
(function () {
  const C = window.REVEA_CONFIG;
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  window.sb = sb;

  const snapDoc = (row, path) => ({
    id: path.split('/').pop(),
    exists: !!row,
    metadata: { fromCache: false },
    data: () => (row ? Object.freeze({ ...row.data }) : undefined),
  });

  // Aynı koleksiyon için tek bir canlı kanal; değişiklik gelince ilgili dinleyicileri tazeler
  const listeners = new Map(); // key -> Set(fn)
  let channel = null;
  function ensureChannel() {
    if (channel) return;
    channel = sb.channel('docs-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, (p) => {
        const row = p.new && p.new.path ? p.new : p.old;
        if (!row) return;
        const path = row.path || '';
        const coll = row.collection || path.split('/')[0];
        drop(coll); drop(path.split('/')[0]);
        for (const key of [`c:${coll}`, `d:${path}`]) {
          const set = listeners.get(key);
          if (set) for (const fn of set) fn();
        }
      })
      .subscribe((st) => {
        // Bağlantı kopup geri geldiyse arada kaçan değişiklikleri al (ilk bağlantıda gerek yok)
        if (st === 'SUBSCRIBED') { if (joined) refreshAll(); joined = true; }
      });
  }
  // Uygulama arka plandayken canlı bildirimler kaçar; geri dönünce ekrandaki her şey yeniden okunur
  let joined = false, hiddenAt = 0;
  function refreshAll(only) {
    for (const [key, set] of listeners) {
      if (only && key !== only) continue;
      drop(key.slice(2).split('/')[0]);
      for (const fn of set) fn();
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 5000) refreshAll();
    hiddenAt = 0;
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) refreshAll(); });
  window.addEventListener('online', () => refreshAll());
  // Güvence: ekran açıkken stok 2 dakikada bir yeniden okunur
  setInterval(() => { if (!document.hidden) refreshAll('c:products'); }, 120000);
  function listen(key, fn) {
    ensureChannel();
    if (!listeners.has(key)) listeners.set(key, new Set());
    let t = null;
    const debounced = () => { clearTimeout(t); t = setTimeout(fn, 250); };
    listeners.get(key).add(debounced);
    return () => listeners.get(key).delete(debounced);
  }

  // Aynı koleksiyonu isteyen bölümler (sipariş, ana sayfa, rapor, Oscar) tek indirmeyi paylaşır
  const shared = new Map(); // koleksiyon -> { p, t }
  const drop = (coll) => shared.delete(coll);
  function rowsOf(coll) {
    const c = shared.get(coll);
    if (c && Date.now() - c.t < 1500) return c.p;
    const p = (async () => {
      const rows = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('docs').select('path,data,version').eq('collection', coll).range(from, from + 999);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 1000) return rows;
      }
    })();
    const e = { p, t: Date.now() };
    shared.set(coll, e);
    p.then(() => { e.t = Date.now(); }, () => { if (shared.get(coll) === e) drop(coll); });
    return p;
  }

  class Query {
    constructor(coll) { this.coll = coll; this.ord = null; this.lim = null; }
    orderBy(field, dir = 'asc') { const q = this.clone(); q.ord = { field, dir }; return q; }
    limit(n) { const q = this.clone(); q.lim = n; return q; }
    clone() { const q = new Query(this.coll); q.ord = this.ord; q.lim = this.lim; return q; }
    async get() {
      const rows = await rowsOf(this.coll);
      let docs = rows;
      if (this.ord) {
        const { field, dir } = this.ord, s = dir === 'desc' ? -1 : 1;
        docs = [...docs].sort((a, b) => ((a.data[field] > b.data[field]) - (a.data[field] < b.data[field])) * s);
      }
      if (this.lim) docs = docs.slice(0, this.lim);
      return { docs: docs.map((r) => snapDoc(r, r.path)), metadata: { fromCache: false } };
    }
    onSnapshot(cb, err) {
      const run = () => this.get().then(cb, (e) => err && err(e));
      run();
      return listen(`c:${this.coll}`, run);
    }
  }

  class DocRef {
    constructor(path) { this.path = path; }
    async get() {
      const { data, error } = await sb.from('docs').select('path,data,version').eq('path', this.path).maybeSingle();
      if (error) throw error;
      return snapDoc(data, this.path);
    }
    onSnapshot(cb, err) {
      const run = () => this.get().then(cb, (e) => err && err(e));
      run();
      return listen(`d:${this.path}`, run);
    }
    async set(data) {
      drop(this.path.split('/')[0]);
      const { error } = await sb.from('docs').upsert({ path: this.path, collection: this.path.split('/')[0], data });
      if (error) throw error;
    }
    async update(patch) {
      drop(this.path.split('/')[0]);
      const { error } = await sb.rpc('doc_merge', { p_path: this.path, p_patch: patch });
      if (error) throw error;
    }
    async delete() {
      drop(this.path.split('/')[0]);
      const { error } = await sb.from('docs').delete().eq('path', this.path);
      if (error) throw error;
    }
  }

  const db = {
    collection: (p) => new Query(p),
    doc: (p) => new DocRef(p),
  };

  // Panel kodu "claude.use('db')" ile veritabanını ister; aynı çağrıyı burada karşılıyoruz.
  let ready;
  const readyP = new Promise((r) => (ready = r));
  window.reveaUse = async (name) => (name === 'db' ? (await readyP, db) : null);
  window.__reveaDbReady = ready;
})();
