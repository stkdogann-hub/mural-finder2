// Mural Defterim bulut eşitlemesi — Cloudflare Pages Functions sürümü.
// GET  -> { data: {state, custom} | null, updatedAt: <ms> }
// PUT  { data } -> { ok, updatedAt }
// Erişim: anahtarsız (kullanıcı isteği, 2026-12-19) — hiçbir cihazda anahtar sorulmaz.
// Güvenlik ağı: her gün ilk kayıttan önce önceki hâl "yedek-YYYY-AA-GG" olarak 30 gün saklanır.
// MURAL_ANAHTAR (varsa) yalnızca eski Netlify kaydını bir kez taşımak için kullanılır.
// Depo: KV namespace, bağlama adı MURAL_KV.
// Taşıma: KV boşsa ilk doğru anahtarlı GET'te eski Netlify kaydı bir kez buraya kopyalanır.

const KEY = "defter-v2";
const ESKI = "https://mural-defterim-stk.netlify.app/api/sync";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

async function eskiVeriyiTasi(env, anahtar) {
  try {
    const r = await fetch(ESKI, { headers: { "x-mural-anahtar": anahtar }, cf: { cacheTtl: 0 } });
    if (!r.ok) return null;
    const eski = await r.json();
    const d = eski && eski.data;
    if (!d || typeof d.state !== "object" || !Array.isArray(d.custom)) return null;
    const kayit = { data: { state: d.state, custom: d.custom }, updatedAt: eski.updatedAt || Date.now() };
    await env.MURAL_KV.put(KEY, JSON.stringify(kayit));
    return kayit;
  } catch {
    return null;
  }
}

// Günün ilk yazımından önce mevcut kaydı yedekler (30 gün tutulur).
async function gunlukYedek(env) {
  try {
    const yk = "yedek-" + new Date().toISOString().slice(0, 10);
    if (await env.MURAL_KV.get(yk)) return;
    const simdiki = await env.MURAL_KV.get(KEY);
    if (simdiki) await env.MURAL_KV.put(yk, simdiki, { expirationTtl: 60 * 60 * 24 * 30 });
  } catch {}
}

export async function onRequest({ request, env }) {
  const secret = env.MURAL_ANAHTAR || "";
  if (!env.MURAL_KV) return json({ error: "Sunucuda MURAL_KV bağlı değil." }, 500);

  if (request.method === "GET") {
    let saved = await env.MURAL_KV.get(KEY, { type: "json" });
    if (!saved && secret) saved = await eskiVeriyiTasi(env, secret);
    return json(saved ?? { data: null, updatedAt: 0 });
  }

  if (request.method === "PUT") {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Geçersiz veri." }, 400);
    }
    const d = body && body.data;
    if (!d || typeof d !== "object" || typeof d.state !== "object" || !Array.isArray(d.custom)) {
      return json({ error: "Geçersiz veri." }, 400);
    }
    const updatedAt = Date.now();
    await gunlukYedek(env);
    await env.MURAL_KV.put(KEY, JSON.stringify({ data: { state: d.state, custom: d.custom }, updatedAt }));
    return json({ ok: true, updatedAt });
  }

  return json({ error: "Desteklenmeyen istek." }, 405);
}
