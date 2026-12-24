// Gönderilecek siparişlerin teslimat adresleri: Etsy, Amazon, Craksi (Shopify) → docs "oaddr/<sipariş>".
// Zamanlayıcı "x-revea-cron: <SETUP_KEY>" başlığıyla 2 dakikada bir çağırır. Adresler yalnızca panel üyelerine görünür (docs RLS).
// Kargolandıktan 30 gün sonra adres silinir. Elle yapıştırılan adresin (manual) üzerine yazılmaz.
// Etsy/Shopify erişim anahtarını yenilemez; sync ve shopify-sync'in sakladığı geçerli anahtarı kullanır.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const env = (k: string) => (Deno.env.get(k) || "").trim().replace(/^["']|["']$/g, "").replace(/^[A-Za-z0-9_]+\s*=\s*/, "").trim();
const SETUP_KEY = Deno.env.get("SETUP_KEY")!;
const AMZ = "https://sellingpartnerapi-na.amazon.com";
const RETRY = 3 * 3600000, KEEP = 30 * 86400, V = 2, MAX = 40; // eksik adres 3 saatte bir yeniden sorulur
const s = (v: any) => String(v ?? "").trim();

async function kvToken(k: string) {
  const { data } = await sb.rpc("kv_get", { p_key: k });
  try { const c = JSON.parse(data); if (c.token && c.exp > Date.now() + 15000) return c.token as string; } catch { /* yok */ }
  throw new Error(k + " hazır değil");
}
async function rows(coll: string) {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from("docs").select("path,data,version").eq("collection", coll).order("path").range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

async function etsy(o: any) {
  const raw = env("ETSY_SHARED_SECRET"), sec = raw.includes(":") ? raw.split(":").pop()!.trim() : raw;
  const r = await fetch(`https://openapi.etsy.com/v3/application/shops/68784714/receipts/${o.receipt_id}`, {
    headers: { "x-api-key": `${env("ETSY_KEYSTRING") || "hxn12ca699k7o3tkwzcuf4az"}:${sec}`, authorization: `Bearer ${await kvToken("etsy_access")}` },
  });
  if (!r.ok) throw new Error("Etsy " + r.status);
  const j = await r.json();
  return { name: s(j.name), l1: s(j.first_line), l2: s(j.second_line), city: s(j.city), state: s(j.state), zip: s(j.zip), cc: s(j.country_iso), phone: "", email: s(j.buyer_email), note: s(j.message_from_buyer).slice(0, 500) }; // Etsy API telefon alanı içermez, e-posta ayrı onay ister
}
async function shopify(o: any) {
  const r = await fetch("https://xc17un-cd.myshopify.com/admin/api/2026-10/graphql.json", {
    method: "POST", headers: { "content-type": "application/json", "x-shopify-access-token": await kvToken("shopify_access") },
    body: JSON.stringify({ query: "query($id:ID!){order(id:$id){email phone note shippingAddress{name company address1 address2 city province zip countryCodeV2 phone}}}", variables: { id: "gid://shopify/Order/" + o.shopify_id } }),
  });
  if (!r.ok) throw new Error("Shopify " + r.status);
  const j = await r.json(), od = j.data?.order, a = od?.shippingAddress; // izin verilmemiş alanlar boş gelir
  if (!j.data?.order) throw new Error("Shopify " + JSON.stringify(j.errors || "").slice(0, 120));
  return { name: s(a?.name), l1: s(a?.address1), l2: [s(a?.address2), s(a?.company)].filter(Boolean).join(", "), city: s(a?.city), state: s(a?.province), zip: s(a?.zip), cc: s(a?.countryCodeV2), phone: s(a?.phone) || s(od.phone), email: s(od.email), note: s(od.note).slice(0, 500) };
}
let lwa = "";
async function amazon(o: any) {
  if (!lwa) {
    const r = await fetch("https://api.amazon.com/auth/o2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: env("AMZ_REFRESH_TOKEN"), client_id: env("AMZ_LWA_CLIENT_ID"), client_secret: env("AMZ_LWA_CLIENT_SECRET") }) });
    if (!r.ok) throw new Error("Amazon yetki " + r.status);
    lwa = (await r.json()).access_token;
  }
  const path = `/orders/v0/orders/${o.receipt_id}/address`;
  const rd = await fetch(AMZ + "/tokens/2021-03-01/restrictedDataToken", { method: "POST", headers: { "x-amz-access-token": lwa, "content-type": "application/json" }, body: JSON.stringify({ restrictedResources: [{ method: "GET", path }] }) });
  const tok = rd.ok ? (await rd.json()).restrictedDataToken : lwa;
  const r = await fetch(AMZ + path, { headers: { "x-amz-access-token": tok } });
  if (!r.ok) throw new Error("Amazon " + r.status);
  const a = (await r.json()).payload?.ShippingAddress || {}; // "Direct-to-Consumer Shipping" rolü yoksa yalnızca şehir/eyalet gelir
  return { name: s(a.Name), l1: s(a.AddressLine1), l2: [s(a.AddressLine2), s(a.AddressLine3)].filter(Boolean).join(", "), city: s(a.City), state: s(a.StateOrRegion), zip: s(a.PostalCode), cc: s(a.CountryCode), phone: s(a.Phone), email: "", note: "" };
}

Deno.serve(async (req) => {
  if (!SETUP_KEY || req.headers.get("x-revea-cron") !== SETUP_KEY) return new Response("forbidden", { status: 403 });
  lwa = ""; // sıcak kalan örnekte süresi dolmuş anahtar kullanılmasın
  const rep = { full: 0, partial: 0, deleted: 0, errors: [] as string[] };
  try {
    const orders = await rows("orders"), have = new Map((await rows("oaddr")).map((r: any) => [r.path, r]));
    const nowS = Date.now() / 1000, byKey = new Map(orders.map((r: any) => ["oaddr/" + r.path.slice(7), r.data]));
    let done = 0;
    for (const [path, o] of byKey) {
      if (o.refunded || o.closed || o.status === "Pending" || /refund|cancel/i.test(o.status || "")) continue;
      // Kargolananlar: son 30 gün, bir kez. Amazon kargolanan siparişte açık adres vermez.
      if (o.is_shipped && (o.channel === "amazon" || (o.shipped_at || 0) < nowS - KEEP + 86400)) continue;
      const cur: any = have.get(path), c = cur?.data;
      if (c?.manual) continue;
      if (o.is_shipped && c?.v === V) continue;
      if (c && c.v === V && c.src_updated === (o.updated || 0) && (c.full || Date.now() - c.ts < RETRY)) continue;
      if (c && c.v === V && !c.full && Date.now() - c.ts < 600000) continue;
      if (++done > MAX) break; // kalanlar bir sonraki çalışmada
      try {
        const ch = o.channel || "etsy";
        const a = ch === "amazon" ? await amazon(o) : ch === "shopify" ? await shopify(o) : await etsy(o);
        const full = !!(a.name && a.l1 && a.city);
        // Eldeki tam adresi eksikle değiştirme
        const keep = c?.full && !full;
        const data = { ...(keep ? c : { ...a, phone: a.phone || c?.phone || "", email: a.email || c?.email || "", full }), v: V, // elle eklenen telefon/e-posta korunur
          channel: ch, order: path.slice(6), src_updated: o.updated || 0, ts: Date.now() };
        // Araya elle kayıt girdiyse üzerine yazma
        const { error } = cur
          ? await sb.from("docs").update({ data }).eq("path", path).eq("version", cur.version)
          : await sb.from("docs").insert({ path, collection: "oaddr", data });
        if (error && error.code !== "23505") throw error;
        full ? rep.full++ : rep.partial++;
      } catch (e) { rep.errors.push(path.slice(6) + ": " + String((e as Error).message || e).slice(0, 120)); }
      await new Promise((r) => setTimeout(r, 250));
    }
    for (const path of have.keys()) {
      const o: any = byKey.get(path);
      const end = !o ? 0 : o.is_shipped ? (o.shipped_at || o.updated || 0) : (o.refunded || /refund|cancel/i.test(o.status || "")) ? (o.updated || o.created || 0) : nowS;
      if (end > nowS - KEEP) continue;
      const { error } = await sb.from("docs").delete().eq("path", path);
      if (!error) rep.deleted++;
    }
    return Response.json({ ok: true, ...rep });
  } catch (e) { return Response.json({ ok: false, error: String((e as Error).message || e), ...rep }, { status: 500 }); }
});
