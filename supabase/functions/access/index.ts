// Tek tıkla giriş: gizli bağlantıdaki anahtar doğruysa panel sahibinin oturumunu açar (e-posta göndermeden).
// Sahip kişisel girişe geçip eski bağlantıyı kapattığında (members.mfa_required) bu yol tamamen kapanır.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
};
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  let key = "";
  try { key = String((await req.json()).key || ""); } catch { /* boş */ }
  const { data: real } = await sb.rpc("kv_get", { p_key: "access_key" });
  if (!real || key.length < 20 || key !== real) {
    await new Promise((r) => setTimeout(r, 800));
    return j({ error: "invalid" }, 403);
  }
  const { data: own, error: oe } = await sb.from("members").select("email").eq("role", "owner").eq("mfa_required", false).limit(1).maybeSingle();
  if (oe) return j({ error: "server" }, 500);
  if (!own) return j({ error: "closed" }, 403);
  const { data, error } = await sb.auth.admin.generateLink({ type: "magiclink", email: own.email });
  if (error || !data?.properties?.hashed_token) return j({ error: error?.message || "link" }, 500);
  return j({ token_hash: data.properties.hashed_token });
});
