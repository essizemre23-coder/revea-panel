// Panel kişileri: davet, davet kabulü (şifre belirleme), çıkarma, eski ortak bağlantıyı kapatma.
// "kabul" dışındaki her işlem panel sahibinin oturumunu ister. Şifreler saklanmaz, yalnızca Supabase Auth'a iletilir.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type", "access-control-allow-methods": "POST, OPTIONS" };
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json", "cache-control": "no-store" } });
const must = (r: any) => { if (r.error) throw r.error; return r.data; };
const low = (v: unknown) => String(v ?? "").trim().toLowerCase();
async function sha(t: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function users() {
  const out: any[] = [];
  for (let page = 1; ; page++) {
    const u = must(await sb.auth.admin.listUsers({ page, perPage: 200 })).users;
    out.push(...u);
    if (u.length < 200) return out;
  }
}
function weak(p: string, email: string, name: string) {
  if (p.length < 12 || new TextEncoder().encode(p).length > 72) return "length";
  if (!/\p{Ll}/u.test(p) || !/\p{Lu}/u.test(p) || !/\d/.test(p) || !/[^\p{L}\d\s]/u.test(p)) return "mix";
  const parts = [email.split("@")[0], ...name.split(/\s+/)].map(low).filter((x) => x.length > 2);
  return parts.some((x) => p.toLowerCase().includes(x)) ? "name" : "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  try {
    const b = await req.json().catch(() => ({})), act = String(b.action || "");

    if (act === "kabul") {
      const token = String(b.token || "");
      if (!/^[a-f0-9]{64}$/.test(token)) return j({ error: "invite" }, 403);
      const hash = await sha(token), nowIso = new Date().toISOString();
      const inv = must(await sb.from("member_invites").select("email,expires_at,used_at").eq("token_hash", hash).maybeSingle());
      if (!inv || inv.used_at || inv.expires_at < nowIso) return j({ error: "invite" }, 403);
      const m = must(await sb.from("members").select("email,name").eq("email", inv.email).maybeSingle());
      if (!m) return j({ error: "invite" }, 403);
      if (!b.password) return j({ ok: true, email: m.email, name: m.name });
      const w = weak(String(b.password), m.email, m.name);
      if (w) return j({ error: "weak", why: w }, 400);
      // Tek kullanım: aynı anda gelen ikinci istek buradan geçemez
      const won = must(await sb.from("member_invites").update({ used_at: nowIso }).eq("token_hash", hash).is("used_at", null).select("email"));
      if (!won.length) return j({ error: "invite" }, 403);
      try {
        const u = (await users()).find((x) => low(x.email) === low(m.email));
        if (u) {
          must(await sb.auth.admin.updateUserById(u.id, { password: String(b.password), email_confirm: true }));
          // Yeni davet = sıfırlama: eski doğrulama cihazı geçersiz olur
          for (const f of must(await sb.auth.admin.mfa.listFactors({ userId: u.id })).factors) must(await sb.auth.admin.mfa.deleteFactor({ id: f.id, userId: u.id }));
        } else must(await sb.auth.admin.createUser({ email: m.email, password: String(b.password), email_confirm: true }));
      } catch (e) {
        await sb.from("member_invites").update({ used_at: null }).eq("token_hash", hash);
        throw e;
      }
      return j({ ok: true, email: m.email });
    }

    // Buradan sonrası yalnızca panel sahibi
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: gu } = await sb.auth.getUser(jwt); // imza ve oturum burada doğrulanır
    const me = low(gu?.user?.email);
    if (!me) return j({ error: "auth" }, 401);
    const mine = must(await sb.from("members").select("role,mfa_required").eq("email", me).maybeSingle());
    const aal2 = JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal === "aal2";
    if (mine?.role !== "owner" || (mine.mfa_required && !aal2)) return j({ error: "forbidden" }, 403);

    if (act === "liste") {
      const us = await users(), list = must(await sb.from("members").select("email,name,role,mfa_required").order("email"));
      const kisiler = list.map((m: any) => {
        const u = us.find((x) => low(x.email) === low(m.email));
        return { ...m, ben: low(m.email) === me, hazir: !!(u?.factors || []).some((f: any) => f.status === "verified") };
      });
      return j({ ok: true, kisiler, eskiAcik: !mine.mfa_required, aal2 });
    }

    const email = low(b.email);
    if (act === "davet") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return j({ error: "email" }, 400);
      const cur = must(await sb.from("members").select("role").eq("email", email).maybeSingle());
      if (cur) { if (cur.role !== "owner" && ["editor", "viewer"].includes(b.role)) must(await sb.from("members").update({ role: b.role }).eq("email", email).select("email")); }
      else must(await sb.from("members").insert({ email, name: String(b.name || "").trim().slice(0, 60), role: b.role === "viewer" ? "viewer" : "editor", mfa_required: true }).select("email"));
      const token = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");
      must(await sb.from("member_invites").delete().eq("email", email).select("email")); // önceki davetler geçersiz
      must(await sb.from("member_invites").insert({ token_hash: await sha(token), email, expires_at: new Date(Date.now() + 48 * 3600000).toISOString() }).select("email"));
      return j({ ok: true, token });
    }
    if (act === "cikar") {
      const cur = must(await sb.from("members").select("email,role").eq("email", email).maybeSingle());
      if (!cur || cur.role === "owner") return j({ error: "forbidden" }, 403);
      must(await sb.from("members").delete().eq("email", cur.email).select("email")); // erişim bu anda kesilir
      const u = (await users()).find((x) => low(x.email) === email);
      if (u) must(await sb.auth.admin.deleteUser(u.id));
      return j({ ok: true });
    }
    if (act === "eskiyi-kapat") {
      if (!aal2) return j({ error: "aal2" }, 403); // sahip önce kendi kişisel girişini kurmuş olmalı
      must(await sb.from("members").update({ mfa_required: true }).neq("email", "").select("email"));
      must(await sb.auth.admin.signOut(jwt, "others"));
      return j({ ok: true });
    }
    return j({ error: "action" }, 400);
  } catch (e) {
    console.error("uyelik", String((e as Error)?.message || e).slice(0, 200));
    return j({ error: "server" }, 500);
  }
});
