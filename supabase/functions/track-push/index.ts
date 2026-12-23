// Yerel kargonun verdiği güncel takip numarasını (tracking[].last.code) Etsy, Amazon ve Craksi'ye gönderir.
// Her gün 20.00'de (İstanbul) çalışır; önce track-scan'i çağırıp yeni numaraları tazeler. Yalnızca zamanlayıcı anahtarıyla çağrılır.
// Emre'nin kuralı: Craksi'de 1030'dan küçük siparişlere gönderilmez. Teslim edilmiş, iade ve kapalı siparişler atlanır.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const URL_ = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const env = (k: string) => (Deno.env.get(k) || "").trim().replace(/^["']|["']$/g, "").replace(/^[A-Za-z0-9_]+\s*=\s*/, "").trim();
const SETUP_KEY = Deno.env.get("SETUP_KEY") || "";
const CRAKSI_MIN = 1030, MAX_TRIES = 5;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nowS = () => Math.floor(Date.now() / 1000);
const norm = (s: string) => String(s || "").replace(/\s+/g, "").toUpperCase();

async function mutate(path: string, fn: (d: any) => any) {
  for (let i = 0; i < 6; i++) {
    const { data: cur } = await sb.from("docs").select("data,version").eq("path", path).maybeSingle();
    if (!cur) return;
    const { data, error } = await sb.from("docs").update({ data: fn({ ...cur.data }) }).eq("path", path).eq("version", cur.version).select("version");
    if (error) throw error;
    if (data && data.length) return;
  }
  throw new Error("version_conflict " + path);
}
const mark = (j: any, patch: any) => mutate(j.path, (d) => ({ ...d, tracking: (d.tracking || []).map((t: any) => (t.code === j.t.code && t.last?.code === j.nw ? { ...t, last: { ...t.last, ...patch } } : t)) }));
async function done(j: any, how: string) {
  await mark(j, { sent: nowS(), sent_how: how, err: null });
  await sb.from("docs").upsert({ path: `log/trk-${j.id}-${j.nw}`, collection: "log", data: { ts: Date.now(), sku: "", name: "", delta: 0, after: 0, source: j.ch === "shopify" ? "craksi" : j.ch, note: `#${j.id} güncel takip no gönderildi: ${j.t.code} → ${j.nw} (${j.carrier})` } });
}

// ---- Etsy: sipariş başına yeni numara eklenir (Etsy eskisini silmez) ----
const KEYSTRING = env("ETSY_KEYSTRING") || "hxn12ca699k7o3tkwzcuf4az";
const SECRET = env("ETSY_SHARED_SECRET").split(":").pop()!.trim();
async function etsyHdr() {
  for (let i = 0; i < 2; i++) {
    const { data } = await sb.rpc("kv_get", { p_key: "etsy_access" });
    try { const c = JSON.parse(data); if (c.token && c.exp > Date.now() + 90000) return { "x-api-key": `${KEYSTRING}:${SECRET}`, authorization: `Bearer ${c.token}` }; } catch { /* sync yeniler */ }
    // Anahtarı tek yerden (sync) yenile: Etsy her yenilemede eski anahtarı geçersiz kılar
    await fetch(`${URL_}/functions/v1/sync`, { method: "POST", headers: { "content-type": "application/json", "x-revea-cron": SETUP_KEY }, body: '{"mode":"fast"}' });
    await sleep(3000);
  }
  throw new Error("Etsy anahtarı alınamadı");
}
async function etsy(j: any) {
  const base = `https://openapi.etsy.com/v3/application/shops/68784714/receipts/${j.id}`, h = await etsyHdr();
  const g = await fetch(base, { headers: h });
  if (!g.ok) throw new Error("Etsy siparişi okunamadı: " + g.status);
  if (((await g.json()).shipments || []).some((s: any) => norm(s.tracking_code) === j.nw)) return "zaten vardı";
  const r = await fetch(base + "/tracking", { method: "POST", headers: { ...h, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ tracking_code: j.nw, carrier_name: j.carrier, send_bcc: "false" }) });
  const t = await r.text();
  if (!r.ok) throw new Error(`Etsy ${r.status}: ${t.slice(0, 200)}`);
  const ok = (JSON.parse(t).shipments || []).some((s: any) => norm(s.tracking_code) === j.nw);
  if (!ok) throw new Error("Etsy isteği kabul etti ama numara siparişte görünmüyor");
  return "eklendi";
}

// ---- Amazon: aynı dosya beslemesi eski numaranın üzerine yazar ----
const AH = "https://sellingpartnerapi-na.amazon.com", MP = "ATVPDKIKX0DER";
let AT = "";
async function amz(path: string, init: RequestInit = {}) {
  if (!AT) {
    const r = await fetch("https://api.amazon.com/auth/o2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: env("AMZ_REFRESH_TOKEN"), client_id: env("AMZ_LWA_CLIENT_ID"), client_secret: env("AMZ_LWA_CLIENT_SECRET") }) });
    const j = await r.json(); if (!r.ok) throw new Error("Amazon yetkisi alınamadı"); AT = j.access_token;
  }
  for (let i = 0; i < 5; i++) {
    const r = await fetch(AH + path, { ...init, headers: { "x-amz-access-token": AT, "content-type": "application/json" } });
    if (r.status === 429) { await sleep(2000 * (i + 1)); continue; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Amazon ${r.status}: ${JSON.stringify(j.errors || j).slice(0, 200)}`);
    return j;
  }
  throw new Error("Amazon istek sınırı");
}
async function amazonFeed(js: any[]) {
  const rows: string[] = [];
  for (const j of js) {
    const it = (await amz(`/orders/v0/orders/${j.id}/orderItems`)).payload?.OrderItems || [];
    if (!it.length) throw new Error("Amazon kalemleri okunamadı: " + j.id);
    // Kargo tarihi değişmesin: ilk bildirilen tarih aynen gönderilir
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date((j.t.ts || j.d.shipped_at) * 1000));
    const usps = j.carrier === "USPS";
    for (const t of it) rows.push([j.id, t.OrderItemId, t.QuantityOrdered, date, usps ? "USPS" : "Other", usps ? "" : j.carrier, j.nw, "Standard"].join("\t"));
    await sleep(600);
  }
  const head = "order-id\torder-item-id\tquantity\tship-date\tcarrier-code\tcarrier-name\ttracking-number\tship-method";
  const doc = await amz("/feeds/2021-06-30/documents", { method: "POST", body: JSON.stringify({ contentType: "text/tab-separated-values; charset=UTF-8" }) });
  const up = await fetch(doc.url, { method: "PUT", headers: { "content-type": "text/tab-separated-values; charset=UTF-8" }, body: [head, ...rows].join("\n") + "\n" });
  if (!up.ok) throw new Error("Amazon dosyası yüklenemedi: " + up.status);
  return (await amz("/feeds/2021-06-30/feeds", { method: "POST", body: JSON.stringify({ feedType: "POST_FLAT_FILE_FULFILLMENT_DATA", marketplaceIds: [MP], inputFeedDocumentId: doc.feedDocumentId }) })).feedId as string;
}
async function feedReport(id: string) {
  const s = await amz(`/feeds/2021-06-30/feeds/${id}`);
  if (!["DONE", "FATAL", "CANCELLED"].includes(s.processingStatus)) return null;
  if (!s.resultFeedDocumentId) return { state: s.processingStatus, text: "" };
  const d = await amz(`/feeds/2021-06-30/documents/${s.resultFeedDocumentId}`);
  const r = await fetch(d.url);
  const text = d.compressionAlgorithm === "GZIP" ? await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).text() : await r.text();
  return { state: s.processingStatus, text };
}

// ---- Craksi (Shopify): gönderimin takip numarası değiştirilir ----
async function shopify(j: any) {
  const { data } = await sb.rpc("kv_get", { p_key: "shopify_access" });
  const tok = JSON.parse(data || "{}").token; if (!tok) throw new Error("Shopify anahtarı yok");
  const gql = async (query: string, variables: any) => {
    const r = await fetch("https://xc17un-cd.myshopify.com/admin/api/2026-10/graphql.json", { method: "POST", headers: { "content-type": "application/json", "x-shopify-access-token": tok }, body: JSON.stringify({ query, variables }) });
    const x = await r.json(); if (!r.ok || x.errors) throw new Error("Shopify: " + JSON.stringify(x.errors || r.status).slice(0, 200)); return x.data;
  };
  const o = await gql("query($id:ID!){order(id:$id){fulfillments(first:10){id trackingInfo(first:5){number}}}}", { id: `gid://shopify/Order/${j.d.shopify_id}` });
  const fs = o.order?.fulfillments || [];
  if (fs.some((f: any) => f.trackingInfo.some((t: any) => norm(t.number) === j.nw))) return "zaten vardı";
  const f = fs.find((f: any) => f.trackingInfo.some((t: any) => norm(t.number) === norm(j.t.code)));
  if (!f) throw new Error("Shopify gönderimi bulunamadı");
  const u = await gql("mutation($f:ID!,$t:FulfillmentTrackingInput!){fulfillmentTrackingInfoUpdate(fulfillmentId:$f,trackingInfoInput:$t,notifyCustomer:true){fulfillment{id} userErrors{message}}}", { f: f.id, t: { number: j.nw, company: j.carrier } });
  const e = u.fulfillmentTrackingInfoUpdate.userErrors; if (e.length) throw new Error("Shopify: " + e.map((x: any) => x.message).join("; "));
  return "değiştirildi";
}

Deno.serve(async (req) => {
  if (!SETUP_KEY || req.headers.get("x-revea-cron") !== SETUP_KEY) return new Response("forbidden", { status: 403 });
  const b = await req.json().catch(() => ({}));
  try {
    // Amazon sonucunu kontrol et (gönderimden ~15 dk sonra)
    if (b.mode === "check") {
      const { data: m } = await sb.from("docs").select("data").eq("path", "meta/track_push").maybeSingle();
      const fd = m?.data?.feed; if (!fd || fd.done) return Response.json({ ok: true, note: "bekleyen yok" });
      const rep = await feedReport(fd.id); if (!rep) return Response.json({ ok: true, note: "Amazon hâlâ işliyor" });
      const bad: string[] = [];
      for (const o of fd.orders) {
        const line = rep.text.split(/\r?\n/).find((l) => l.includes(o.id) && /\berror\b/i.test(l));
        const err = rep.state !== "DONE" ? "Amazon işlemi: " + rep.state : line ? line.replace(/\t/g, " ").slice(0, 200) : "";
        const j = { path: `orders/amz-${o.id}`, id: o.id, ch: "amazon", nw: o.nw, carrier: o.carrier, t: { code: o.code } };
        if (err) { bad.push(o.id + ": " + err); await mark(j, { feed: null, err }); } else await done(j, "değiştirildi");
      }
      await mutate("meta/track_push", (d) => ({ ...d, feed: { ...fd, done: Date.now(), bad } }));
      return Response.json({ ok: true, amazon: fd.orders.length, bad, text: b.verbose ? rep.text.slice(0, 1500) : undefined });
    }

    let scan: any = null;
    if (!b.noscan) scan = await (await fetch(`${URL_}/functions/v1/track-scan`, { method: "POST", headers: { "content-type": "application/json", "x-revea-cron": SETUP_KEY }, body: "{}" })).json().catch(() => null);
    const { data: rows, error } = await sb.from("docs").select("path,data").eq("collection", "orders");
    if (error) throw error;
    const jobs: any[] = [], held: string[] = [];
    for (const r of rows || []) {
      const d = r.data;
      if (b.only && !b.only.includes(r.path)) continue;
      if (!d.is_shipped || d.refunded || d.amz_refunded || d.closed || /refund|cancel/i.test(d.status || "")) continue;
      const ch = d.channel === "amazon" ? "amazon" : d.channel === "shopify" ? "shopify" : "etsy", id = String(d.receipt_id);
      if (ch === "amazon" && d.fulfillment === "AFN") continue;
      if (ch === "shopify" && !(parseInt(id.replace(/\D/g, ""), 10) >= CRAKSI_MIN)) continue;
      for (const t of d.tracking || []) {
        const nw = norm(t.last?.code);
        if (!nw || nw === norm(t.track_code || t.code) || t.status === "Teslim edildi" || t.last.sent || (t.last.tries || 0) >= MAX_TRIES) continue;
        if (t.last.feed && Date.now() / 1000 - t.last.feed < 20 * 3600) continue; // Amazon sonucu bekleniyor
        if (!t.last.carrier) { held.push(`${id}: ${nw} hangi kargo firmasının belli değil`); continue; }
        jobs.push({ path: r.path, id, ch, d, t, nw, carrier: t.last.carrier });
      }
    }
    const list = jobs.map((j) => `${j.ch} ${j.id}: ${j.t.code} → ${j.nw} (${j.carrier})`);
    if (b.dry) return Response.json({ ok: true, dry: true, scan, list, held });
    const ok: string[] = [], bad: string[] = [];
    const fail = async (j: any, e: any) => { const m = String(e?.message || e).slice(0, 200); bad.push(`${j.ch} ${j.id}: ${m}`); await mark(j, { err: m, tries: (j.t.last.tries || 0) + 1 }); };
    for (const j of jobs.filter((x) => x.ch !== "amazon")) {
      try { const how = await (j.ch === "etsy" ? etsy(j) : shopify(j)); await done(j, how); ok.push(`${j.ch} ${j.id}: ${how}`); } catch (e) { await fail(j, e); }
      await sleep(500);
    }
    const am = jobs.filter((x) => x.ch === "amazon"); let feed: any = null;
    if (am.length) {
      try {
        const fid = await amazonFeed(am);
        feed = { id: fid, ts: Date.now(), orders: am.map((j) => ({ id: j.id, nw: j.nw, code: j.t.code, carrier: j.carrier })) };
        for (const j of am) await mark(j, { feed: nowS(), tries: (j.t.last.tries || 0) + 1 });
      } catch (e) { for (const j of am) await fail(j, e); }
    }
    const report: any = { ts: Date.now(), ok, bad, held, ...(feed ? { feed } : {}) };
    await sb.from("docs").upsert({ path: "meta/track_push", collection: "meta", data: report });
    return Response.json({ ok: true, ...report });
  } catch (e) {
    return Response.json({ ok: false, error: String((e as Error).message || e) }, { status: 500 });
  }
});
