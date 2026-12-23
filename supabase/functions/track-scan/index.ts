// Güncel (yerel kargo) takip numarası tarayıcı.
// Sunyou paketi yerel kargoya devrederken yeni numara verir ("Carrier Tracking Number: ..."). Bu fonksiyon o numarayı bulur,
// tracking[].last = {code, carrier, status, detail, ts} olarak yazar. Hangi durumun geçerli olduğuna veritabanındaki docs_track_merge karar verir.
// Zamanlayıcı saatte bir çağırır; panel üyesi tek sipariş için {path} ile çağırabilir. Pazaryerlerinde hiçbir şey değiştirmez.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const env = (k: string) => (Deno.env.get(k) || "").trim().replace(/^["']|["']$/g, "").replace(/^[A-Za-z0-9_]+\s*=\s*/, "").trim();
const SETUP_KEY = Deno.env.get("SETUP_KEY") || "", KEY = env("TRACK17_KEY");
const SUNYOU = 190072, GOFO = 100996;
const SUB: Record<string, string> = { InTransit_PickedUp: "Kargoya teslim edildi", InTransit_Departure: "Yola çıktı", InTransit_Arrival: "Varış ülkesine ulaştı", InTransit_CustomsProcessing: "Gümrükte", InTransit_CustomsReleased: "Gümrükten çıktı", InTransit_CustomsRequiringInformation: "Gümrük bilgi istiyor" };
const MAIN: Record<string, string> = { NotFound: "Bilgi bekleniyor", InfoReceived: "Kargo bilgisi alındı", InTransit: "Yolda", Expired: "Takip süresi doldu", AvailableForPickup: "Teslim noktasında bekliyor", OutForDelivery: "Dağıtımda", DeliveryFailure: "Teslim edilemedi", Delivered: "Teslim edildi", Exception: "Sorun var" };
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type, x-revea-cron", "access-control-allow-methods": "POST, OPTIONS" };
const nowS = () => Math.floor(Date.now() / 1000);

async function t17(path: string, items: any[]) {
  const out: any = { accepted: [], rejected: [] };
  for (let i = 0; i < items.length; i += 40) {
    const r = await fetch(`https://api.17track.net/track/v2.2/${path}`, { method: "POST", headers: { "17token": KEY, "content-type": "application/json" }, body: JSON.stringify(items.slice(i, i + 40)) });
    const j = await r.json();
    if (j.code !== 0) throw new Error("17track: " + JSON.stringify(j).slice(0, 200));
    out.accepted.push(...(j.data.accepted || [])); out.rejected.push(...(j.data.rejected || []));
    await new Promise((r) => setTimeout(r, 400));
  }
  return out;
}
const evsOf = (ti: any) => (ti?.tracking?.providers || []).flatMap((p: any) => p.events || []);
function read(ti: any) {
  const ls = ti?.latest_status || {}, le = ti?.latest_event || {};
  return {
    status: (ls.status === "InTransit" && SUB[ls.sub_status]) || MAIN[ls.status] || "Bilgi bekleniyor",
    detail: ((le.description || "") + (le.location ? " · " + le.location : "")).slice(0, 120),
    ts: le.time_iso ? Math.floor(new Date(le.time_iso).getTime() / 1000) : 0,
  };
}
const orig = (t: any) => t.track_code || String(t.code || "").replace(/^\d{10}-/, "");
const isSy = (c: string) => /^SY[A-Z]{2}\d{6,}$/.test(c);
const isSyNum = (t: any) => /^\d{18}$/.test(orig(t)) && /s(h)?unyou|^other$/i.test(t.carrier || "");
const carrierOf = (c: string) => (/^GFUS\d/.test(c) ? "GOFO" : /^92\d{20}$/.test(c) ? "USPS" : /^[A-Z]{2}\d{9}NL$/.test(c) ? "PostNL" : "");
async function mutate(path: string, fn: (d: any) => any) {
  for (let i = 0; i < 5; i++) {
    const { data: cur } = await sb.from("docs").select("data,version").eq("path", path).maybeSingle();
    if (!cur) return;
    const { data, error } = await sb.from("docs").update({ data: fn({ ...cur.data }) }).eq("path", path).eq("version", cur.version).select("version");
    if (error) throw error;
    if (data && data.length) return;
  }
  throw new Error("version_conflict " + path);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const body = await req.json().catch(() => ({}));
  const isCron = !!SETUP_KEY && req.headers.get("x-revea-cron") === SETUP_KEY;
  const one = String(body.path || "");
  if (!isCron) {
    const { data: u } = await sb.auth.getUser((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
    const email = (u?.user?.email || "").toLowerCase();
    const { data: m } = email ? await sb.from("members").select("role").eq("email", email).maybeSingle() : { data: null };
    if (!m) return new Response("forbidden", { status: 403, headers: cors });
    if (!/^orders\/[A-Za-z0-9-]+$/.test(one)) return Response.json({ ok: false, error: "Geçersiz sipariş" }, { status: 400, headers: cors });
  }
  try {
    let q = sb.from("docs").select("path,data").eq("collection", "orders");
    if (one) q = q.eq("path", one);
    const { data: rows, error } = await q;
    if (error) throw error;
    const jobs: any[] = [];
    for (const r of rows || []) {
      const d = r.data;
      if (!one && (!d.is_shipped || d.refunded || d.closed)) continue;
      for (const t of d.tracking || []) if (t.code && (one || t.status !== "Teslim edildi") && (isSy(orig(t)) || isSyNum(t))) jobs.push({ path: r.path, t, c: orig(t), days: (nowS() - (d.shipped_at || t.ts || nowS())) / 86400, last: t.last ? { ...t.last } : null, base: null });
    }
    // 1) İlk numaranın hareketleri: yeni numara burada yazar
    const first = await t17("gettrackinfo", [...new Set(jobs.filter((j) => isSy(j.c)).map((j) => j.c))].map((number) => ({ number })));
    const info = new Map(first.accepted.map((a: any) => [a.number, a.track_info]));
    let found = 0;
    for (const j of jobs) {
      if (!isSy(j.c)) { if (!j.last) j.last = { code: j.c, c17: SUNYOU, carrier: "Sunyou" }; continue; }
      const ti: any = info.get(j.c); if (!ti) continue;
      j.base = read(ti);
      let code = "";
      for (const e of evsOf(ti)) { const m = /carrier tracking number:?\s*([A-Z0-9-]{8,40})/i.exec(e.description || ""); if (m) { code = m[1].toUpperCase(); break; } }
      if (code && code !== j.c && code !== j.last?.code) { j.last = { code, carrier: carrierOf(code), found: nowS() }; found++; }
    }
    // 2) Yeni numarayı 17track'e kaydet. Kota sınırlı: Avrupa (PostNL) hemen; diğerleri yerel kargoya devredilince ya da hareket 3 gün durunca
    const ready = (j: any) => j.last.c17 || /NL$/.test(j.last.code) || /last mile|out for delivery|pickup|delivery/i.test(j.base?.detail || "") || (j.base?.ts && nowS() - j.base.ts > 3 * 86400) || j.days >= 14;
    const reg = jobs.filter((j) => j.last && !j.last.reg && !j.last.nope && ready(j));
    const rejects: string[] = [];
    if (reg.length) {
      const r = await t17("register", reg.map((j) => ({ number: j.last.code, ...(j.last.c17 ? { carrier: j.last.c17 } : /^GFUS/.test(j.last.code) ? { carrier: GOFO } : { auto_detection: true }) })));
      for (const j of reg) {
        const rj = r.rejected.find((x: any) => x.number === j.last.code);
        const m = rj?.error?.message || "", c = rj?.error?.code;
        // -18019901: numara zaten kayıtlı
        if (!rj || c === -18019901 || /registered/i.test(m)) j.last.reg = true;
        else if (/policy|cannot be detected|not support/i.test(m)) j.last.nope = true;
        else rejects.push(j.last.code + ": " + m.slice(0, 120));
      }
      if (one) await new Promise((r) => setTimeout(r, 2500));
    }
    // 3) Yeni numaranın durumu
    const ql = jobs.filter((j) => j.last?.reg);
    const li = await t17("gettrackinfo", ql.map((j) => ({ number: j.last.code, ...(j.last.c17 ? { carrier: j.last.c17 } : {}) })));
    const results: any[] = [];
    for (const j of ql) {
      const ti = li.accepted.find((a: any) => a.number === j.last.code)?.track_info; if (!ti) continue;
      Object.assign(j.last, read(ti));
      if (one) results.push({ code: j.last.code, carrier: j.last.carrier, status: j.last.status, events: evsOf(ti).map((e: any) => ({ t: e.time_iso || "", d: e.description || "", l: e.location || "" })).sort((a: any, b: any) => (new Date(b.t).getTime() || 0) - (new Date(a.t).getTime() || 0)).slice(0, 8) });
    }
    // 4) Yaz (yalnızca değişenler)
    let written = 0;
    for (const j of jobs) {
      const fix = j.base && j.base.status !== "Bilgi bekleniyor" && j.t.status === "Takip edilemiyor";
      if (!fix && JSON.stringify(j.last) === JSON.stringify(j.t.last || null)) continue;
      await mutate(j.path, (d) => ({ ...d, tracking: (d.tracking || []).map((t: any) => t.code !== j.t.code ? t : { ...t, track_code: j.c, ...(j.last ? { last: j.last } : {}), ...(fix ? { reg: true, status: j.base.status, status_detail: j.base.detail, status_ts: j.base.ts } : {}) }) }));
      written++;
    }
    const report = { ts: Date.now(), scanned: jobs.length, found, registered: reg.length, written, rejects };
    if (!one) await sb.from("docs").upsert({ path: "meta/track_scan", collection: "meta", data: report });
    return Response.json({ ok: true, ...report, results }, { headers: cors });
  } catch (e) {
    return Response.json({ ok: false, error: String((e as Error).message || e) }, { status: 500, headers: cors });
  }
});
