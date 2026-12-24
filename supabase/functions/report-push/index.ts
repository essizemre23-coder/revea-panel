// Raporlar: yeni günlük raporu (docs/reports/*) yalnızca Emre'nin cihazlarına bildirir.
// Ayrıca akşamki otomatik takip numarası gönderiminin (track-push) sonucunu rapor olarak yazar.
// Yalnızca zamanlayıcı anahtarıyla çağrılır (pg_cron, 5 dakikada bir).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SETUP_KEY = Deno.env.get("SETUP_KEY") || "";
const TZ = "Europe/Istanbul", MAX_AGE = 36 * 3600e3, MAX_TRIES = 5;
const dayOf = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
const CH: Record<string, string> = { etsy: "Etsy", amazon: "Amazon", shopify: "Craksi" };
const nice = (s: string) => s.replace(/^(etsy|amazon|shopify)\b/, (m) => CH[m]);

// Akşam 20.00 gönderimi bittikten 1 saat sonra (Amazon sonucu da belli olunca) tek rapor yazar
async function autoReport(now: number) {
  const { data: m } = await sb.from("docs").select("data").eq("path", "meta/track_push").maybeSingle();
  const d: any = m?.data;
  if (!d?.ts || now - d.ts < 3600e3 || now - d.ts > 12 * 3600e3) return;
  const day = dayOf(d.ts), fd = d.feed;
  const ok = (d.ok || []).map(nice), bad = (d.bad || []).map(nice), held = (d.held || []).map(String);
  if (fd?.done) {
    const errs = (fd.bad || []).map(String);
    for (const o of fd.orders || []) if (!errs.some((e: string) => e.startsWith(o.id))) ok.push(`Amazon ${o.id}: ${o.nw}`);
    for (const e of errs) bad.push("Amazon " + e);
  } else if (fd) held.push(`Amazon'a ${(fd.orders || []).length} numara gönderildi, sonucu henüz belli değil`);
  const sec = (h: string, l: string[]) => (l.length ? `## ${h}\n${l.map((x) => "- " + x).join("\n")}\n\n` : "");
  const body = sec("Güncellenen siparişler", ok) + sec("Güncellenemeyenler", bad) + sec("Bekleyenler", held) || "Bugün yeni takip numarası çıkmadı, değişiklik gerekmedi.";
  const sum = ok.length || bad.length || held.length ? [`${ok.length} sipariş güncellendi`, bad.length ? `${bad.length} güncellenemedi` : "", held.length ? `${held.length} bekliyor` : ""].filter(Boolean).join(" · ") : "Yeni numara yok, her şey güncel.";
  // Aynı gün ikinci kez yazılmaz
  await sb.from("docs").upsert({ path: `reports/${day}-takip-aksam`, collection: "reports", data: { day, ts: now, kind: "takip", title: "Akşam takip numarası gönderimi", sum, body } }, { onConflict: "path", ignoreDuplicates: true });
}

Deno.serve(async (req) => {
  if (!SETUP_KEY || req.headers.get("x-revea-cron") !== SETUP_KEY) return new Response("forbidden", { status: 403 });
  try {
    const now = Date.now();
    await autoReport(now);
    const { data: rows, error } = await sb.from("docs").select("path,data,version").eq("collection", "reports").is("data->>pushed", null).gt("data->ts", now - MAX_AGE);
    if (error) throw error;
    const due = (rows || []).filter((r: any) => !r.data.old && (r.data.tries || 0) < MAX_TRIES).sort((a: any, b: any) => a.data.ts - b.data.ts);
    if (!due.length) return Response.json({ ok: true, sent: 0 });
    const { data: ps } = await sb.from("docs").select("path,data").eq("collection", "push");
    // Yalnızca Emre: adı "Emre" ile başlayan ve bildirimi açık cihazlar
    const subs = (ps || []).filter((r: any) => r.data?.sub && r.data.enabled !== false && /^emre(\s|$)/.test(String(r.data.name || "").trim().toLocaleLowerCase("tr")));
    if (!subs.length) return Response.json({ ok: true, sent: 0, note: "Emre'nin bildirimi açık cihazı yok" });
    const { data: pub } = await sb.rpc("kv_get", { p_key: "vapid_public" });
    const { data: priv } = await sb.rpc("kv_get", { p_key: "vapid_private" });
    if (!pub || !priv) throw new Error("vapid");
    webpush.setVapidDetails("https://panel.revea.life", pub, priv);
    let sent = 0;
    for (const r of due as any[]) {
      // Önce sahiplen: aynı rapor iki kez bildirilmesin
      const { data: c } = await sb.from("docs").update({ data: { ...r.data, pushed: now } }).eq("path", r.path).eq("version", r.version).select("version");
      if (!c?.length) continue;
      let n = 0, err = "";
      for (const s of subs as any[]) {
        try {
          await webpush.sendNotification(s.data.sub, JSON.stringify({ title: "REVEA · " + r.data.title, body: String(r.data.sum || "").slice(0, 300), url: (s.data.url || "/") + "#raporlar/" + r.path.split("/")[1], tag: r.path }), { TTL: 24 * 3600 });
          n++;
        } catch (e: any) {
          err = String(e?.statusCode || e?.message || e).slice(0, 100);
          if (e?.statusCode === 404 || e?.statusCode === 410) await sb.from("docs").delete().eq("path", s.path);
        }
      }
      sent += n;
      await sb.from("docs").update({ data: { ...r.data, pushed: n ? now : null, push_n: n, ...(n ? {} : { tries: (r.data.tries || 0) + 1, push_err: err }) } }).eq("path", r.path).eq("version", c[0].version);
    }
    return Response.json({ ok: true, sent });
  } catch (e) {
    return Response.json({ ok: false, error: String((e as Error).message || e).slice(0, 300) }, { status: 500 });
  }
});
