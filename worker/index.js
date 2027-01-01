// Muoviti Insieme — Cloudflare Worker (pubblicazione primaria su muovitiinsieme.it)
// Serve il sito statico (assets) e l'API /api/* che scrive su Supabase.
// La chiave service_role vive SOLO come secret del Worker (SUPABASE_SERVICE_KEY),
// mai nel repo e mai nel browser. Il mirror Netlify chiama questa stessa API.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...CORS } });

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const romeToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });

function sb(env, path, opts = {}) {
  return fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      apikey: env.SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
}
async function sbJson(env, path, opts) {
  const r = await sb(env, path, opts);
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  return data;
}
async function authProfile(env, id, code) {
  if (!id || !code) return null;
  const rows = await sbJson(env, `muoviti_profiles?id=eq.${encodeURIComponent(id)}&select=id,name,ranking_consent,recovery_code_hash`);
  const p = rows && rows[0];
  if (!p || p.recovery_code_hash !== await sha256(code)) return null;
  return p;
}


const KV_META={"/app.js": {"chunks": 1, "type": "text/javascript"}, "/assets/alessandra-barone-parco.jpg": {"chunks": 10, "type": "image/jpeg"}, "/assets/alessandra-cuffie.jpg": {"chunks": 4, "type": "image/jpeg"}, "/assets/alessandra-equilibrio.jpg": {"chunks": 3, "type": "image/jpeg"}, "/assets/alessandra-parco.jpg": {"chunks": 2, "type": "image/jpeg"}, "/assets/casal-cuffie.jpg": {"chunks": 3, "type": "image/jpeg"}, "/assets/casal-mar.jpg": {"chunks": 2, "type": "image/jpeg"}, "/assets/casal-praia.jpg": {"chunks": 2, "type": "image/jpeg"}, "/assets/coppia-chi-siamo.jpg": {"chunks": 3, "type": "image/jpeg"}, "/assets/coppia-settimana.jpg": {"chunks": 3, "type": "image/jpeg"}, "/assets/foto-coppia-corretta.jpg": {"chunks": 10, "type": "image/jpeg"}, "/assets/trajano-danca.jpg": {"chunks": 1, "type": "image/jpeg"}, "/index.html": {"chunks": 1, "type": "text/html"}, "/manifest.webmanifest": {"chunks": 1, "type": "application/manifest+json"}, "/styles.css": {"chunks": 1, "type": "text/css"}};
async function serveStatic(request,env){
 const url=new URL(request.url); let path=decodeURIComponent(url.pathname); if(path==="/")path="/index.html";
 const meta=KV_META[path]||KV_META["/index.html"]; const key=KV_META[path]?path:"/index.html";
 let b64=""; for(let i=0;i<meta.chunks;i++){ const part=await env.ASSETS_KV.get(key+"#"+i); if(part==null) return new Response("Non trovato",{status:404}); b64+=part; }
 const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
 return new Response(bytes,{headers:{"Content-Type":meta.type,"Cache-Control":"public, max-age=3600"}});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (!url.pathname.startsWith("/api/")) return env.ASSETS ? env.ASSETS.fetch(request) : serveStatic(request,env);
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY)
      return json({ error: "Registro non ancora collegato" }, 503);

    try {
      if (url.pathname === "/api/health")
        return json({ ok: true, supabase: true });

      if (url.pathname === "/api/waitlist" && request.method === "POST") {
        const b = await request.json();
        if (!b.name || !b.email || !b.whatsapp || !b.consent)
          return json({ error: "Dati mancanti o consenso assente" }, 400);
        await sbJson(env, "muoviti_waitlist", {
          method: "POST", headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            name: String(b.name).slice(0, 120), age: Number(b.age) || null,
            email: String(b.email).slice(0, 200), whatsapp: String(b.whatsapp).slice(0, 40),
            availability: String(b.availability || "").slice(0, 80),
            consent: true, whatsapp_optin: !!b.whatsapp_optin,
          }),
        });
        return json({ ok: true });
      }

      if (url.pathname === "/api/profile" && request.method === "POST") {
        const b = await request.json();
        if (!b.name) return json({ error: "Nome mancante" }, 400);
        const code = crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
        const rows = await sbJson(env, "muoviti_profiles", {
          method: "POST", headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            name: String(b.name).slice(0, 80),
            ranking_consent: !!b.ranking_consent,
            recovery_code_hash: await sha256(code),
          }),
        });
        return json({ id: rows[0].id, name: rows[0].name, ranking_consent: rows[0].ranking_consent, recovery_code: code });
      }

      if (url.pathname === "/api/presence" && request.method === "POST") {
        const b = await request.json();
        const p = await authProfile(env, b.profile_id, b.recovery_code);
        if (!p) return json({ error: "Profilo non riconosciuto" }, 401);
        const today = romeToday();
        await sbJson(env, "muoviti_presences?on_conflict=profile_id,day", {
          method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
          body: JSON.stringify({ profile_id: p.id, day: today }),
        });
        const month = today.slice(0, 7);
        const [monthRows, totalRows] = await Promise.all([
          sbJson(env, `muoviti_presences?profile_id=eq.${p.id}&day=gte.${month}-01&select=day`),
          sbJson(env, `muoviti_presences?profile_id=eq.${p.id}&select=day`),
        ]);
        let sigillo = false;
        if (monthRows.length >= 25) {
          await sbJson(env, "muoviti_awards?on_conflict=profile_id,kind,period", {
            method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
            body: JSON.stringify({ profile_id: p.id, kind: "sigillo_mese", period: month }),
          });
          sigillo = true;
        }
        return json({ ok: true, month_presences: monthRows.length, total_presences: totalRows.length, sigillo });
      }

      if (url.pathname === "/api/ranking" && request.method === "GET") {
        const month = romeToday().slice(0, 7);
        const rows = await sbJson(env,
          `muoviti_presences?day=gte.${month}-01&select=profile_id,muoviti_profiles!inner(name,ranking_consent)`);
        const counts = new Map();
        for (const r of rows) {
          if (!r.muoviti_profiles?.ranking_consent) continue;
          const first = String(r.muoviti_profiles.name).split(" ")[0];
          counts.set(r.profile_id, { name: first, presences: (counts.get(r.profile_id)?.presences || 0) + 1 });
        }
        const ranking = [...counts.values()].sort((a, b) => b.presences - a.presences).slice(0, 20);
        return json({ month, ranking });
      }

      if (url.pathname === "/api/profile/ranking" && request.method === "POST") {
        const b = await request.json();
        const p = await authProfile(env, b.profile_id, b.recovery_code);
        if (!p) return json({ error: "Profilo non riconosciuto" }, 401);
        const rows = await sbJson(env, `muoviti_profiles?id=eq.${p.id}`, {
          method: "PATCH", headers: { Prefer: "return=representation" },
          body: JSON.stringify({ ranking_consent: !!b.ranking_consent }),
        });
        return json({ ok: true, ranking_consent: rows[0].ranking_consent });
      }

      if (url.pathname === "/api/profile/delete" && request.method === "POST") {
        const b = await request.json();
        const p = await authProfile(env, b.profile_id, b.recovery_code);
        if (!p) return json({ error: "Profilo non riconosciuto" }, 401);
        await sbJson(env, `muoviti_profiles?id=eq.${p.id}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
        return json({ ok: true });
      }

      return json({ error: "Non trovato" }, 404);
    } catch (e) {
      return json({ error: "Errore del registro, riprova" }, 502);
    }
  },
};
