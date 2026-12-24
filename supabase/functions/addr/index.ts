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
let lwa = "", amzNote = ""; // amzNote: Amazon açık adresi vermediyse sebebi (kişisel bilgi içermez)
async function amazon(o: any) {
  if (!lwa) {
    const r = await fetch("https://api.amazon.com/auth/o2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: env("AMZ_REFRESH_TOKEN"), client_id: env("AMZ_LWA_CLIENT_ID"), client_secret: env("AMZ_LWA_CLIENT_SECRET") }) });
    if (!r.ok) throw new Error("Amazon yetki " + r.status);
    lwa = (await r.json()).access_token;
  }
  // Yeni sipariş API'si: ad, açık adres, telefon ve e-posta tek istekte gelir; ayrı kısıtlı anahtar (RDT) gerekmez.
  // Hepsi "Direct-to-Consumer Shipping (Restricted)" rolüne bağlıdır; rol yoksa yalnızca şehir/ülke gelir ya da istek reddedilir.
  const h = { headers: { "x-amz-access-token": lwa } };
  const r = await fetch(`${AMZ}/orders/2026-01-01/orders/${o.receipt_id}?includedData=BUYER,RECIPIENT`, h);
  if (r.status === 429) throw new Error("Amazon 429");
  const j = await r.json().catch(() => ({})), od = j.order || j.payload?.order || j, a = od.recipient?.deliveryAddress || {};
  if (r.ok && (a.addressLine1 || a.city)) {
    amzNote = a.addressLine1 ? "" : "açık adres verilmedi (rol yok)";
    return { name: s(a.name), l1: s(a.addressLine1), l2: [a.addressLine2, a.addressLine3, a.companyName].map(s).filter(Boolean).join(", "), city: s(a.city), state: s(a.stateOrRegion), zip: s(a.postalCode), cc: s(a.countryCode), phone: s(a.phone), email: s(od.buyer?.buyerEmail), note: "" };
  }
  amzNote = r.ok ? "adres alanı boş" : `yeni API ${r.status} ${s(j.errors?.[0]?.code)} ${s(j.errors?.[0]?.message)}`.slice(0, 160);
  // Reddedilirse en azından şehir/eyalet
  const v0 = await fetch(`${AMZ}/orders/v0/orders/${o.receipt_id}/address`, h);
  if (!v0.ok) throw new Error(`Amazon ${v0.status}; ${amzNote}`);
  const b = (await v0.json()).payload?.ShippingAddress || {};
  return { name: s(b.Name), l1: s(b.AddressLine1), l2: [s(b.AddressLine2), s(b.AddressLine3)].filter(Boolean).join(", "), city: s(b.City), state: s(b.StateOrRegion), zip: s(b.PostalCode), cc: s(b.CountryCode), phone: s(b.Phone), email: "", note: "" };
}

Deno.serve(async (req) => {
  if (!SETUP_KEY || req.headers.get("x-revea-cron") !== SETUP_KEY) return new Response("forbidden", { status: 403 });
  lwa = ""; amzNote = ""; // sıcak kalan örnekte süresi dolmuş anahtar kullanılmasın
  const rep = { full: 0, partial: 0, deleted: 0, errors: [] as string[], amazon: "" };
  try {
    const orders = await rows("orders"), have = new Map((await rows("oaddr")).map((r: any) => [r.path, r]));
    const nowS = Date.now() / 1000, byKey = new Map(orders.map((r: any) => ["oaddr/" + r.path.slice(7), r.data]));
    let done = 0, busy = false; // busy: Amazon hız sınırı, kalanlar sonraki çalışmada
    for (const [path, o] of byKey) {
      if (o.refunded || o.closed || o.status === "Pending" || /refund|cancel/i.test(o.status || "")) continue;
      // Kargolananlar: son 30 gün, bir kez (Amazon: adres ve e-posta tamamlanana kadar RETRY aralığıyla).
      if (o.is_shipped && (o.shipped_at || 0) < nowS - KEEP + 86400) continue;
      const cur: any = have.get(path), c = cur?.data;
      if (c?.manual) continue;
      const amz = o.channel === "amazon", ok = c?.full && (!amz || c.email);
      if (amz && busy) continue;
      if (o.is_shipped && c?.v === V && (!amz || ok)) continue;
      if (c && c.v === V && c.src_updated === (o.updated || 0) && (ok || Date.now() - c.ts < RETRY)) continue;
      if (c && c.v === V && !ok && Date.now() - c.ts < 600000) continue;
      if (++done > MAX) break; // kalanlar bir sonraki çalışmada
      try {
        const ch = o.channel || "etsy";
        const a = ch === "amazon" ? await amazon(o) : ch === "shopify" ? await shopify(o) : await etsy(o);
        const full = !!(a.name && a.l1 && a.city);
        // Eldeki tam adresi eksikle değiştirme
        const keep = c?.full && !full;
        const data = { ...(keep ? { ...c, phone: c.phone || a.phone, email: c.email || a.email } : { ...a, phone: a.phone || c?.phone || "", email: a.email || c?.email || "", full }), v: V, // elle eklenen telefon/e-posta korunur
          channel: ch, order: path.slice(6), src_updated: o.updated || 0, ts: Date.now() };
        // Araya elle kayıt girdiyse üzerine yazma
        const { error } = cur
          ? await sb.from("docs").update({ data }).eq("path", path).eq("version", cur.version)
          : await sb.from("docs").insert({ path, collection: "oaddr", data });
        if (error && error.code !== "23505") throw error;
        full ? rep.full++ : rep.partial++;
      } catch (e) { if (/Amazon 429/.test(String(e))) busy = true; rep.errors.push(path.slice(6) + ": " + String((e as Error).message || e).slice(0, 120)); }
      await new Promise((r) => setTimeout(r, 250));
    }
    for (const path of have.keys()) {
      const o: any = byKey.get(path);
      const end = !o ? 0 : o.is_shipped ? (o.shipped_at || o.updated || 0) : (o.refunded || /refund|cancel/i.test(o.status || "")) ? (o.updated || o.created || 0) : nowS;
      if (end > nowS - KEEP) continue;
      const { error } = await sb.from("docs").delete().eq("path", path);
      if (!error) rep.deleted++;
    }
    rep.amazon = amzNote;
    return Response.json({ ok: true, ...rep });
  } catch (e) { return Response.json({ ok: false, error: String((e as Error).message || e), ...rep }, { status: 500 }); }
});
