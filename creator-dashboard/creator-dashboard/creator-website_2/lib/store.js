// Talks to your Supabase database. Runs only on the server.
const env = (k) => process.env[k]?.trim();
export const missing = () => ["SUPABASE_URL", "SUPABASE_SECRET_KEY"].filter((k) => !env(k));

export async function db(path, options = {}) {
  const key = env("SUPABASE_SECRET_KEY"), base = new URL(env("SUPABASE_URL")).origin;
  const headers = { apikey: key, "Content-Type": "application/json", ...options.headers };
  if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key; // older service_role keys
  const r = await fetch(`${base}/rest/v1/${path}`, { ...options, headers, signal: AbortSignal.timeout(8000) });
  const text = await r.text();
  if (!r.ok) {
    const err = new Error(`Supabase answered ${r.status}`);
    err.status = r.status;
    try { err.code = JSON.parse(text).code; } catch {}
    throw err;
  }
  return text ? JSON.parse(text) : null;
}
export const readContent = async () => (await db("site_content?id=eq.main&select=data"))[0]?.data || null;

export function explain(e) {
  if (e.code === "PGRST205" || e.code === "42P01") return "The tables are missing. Run setup.sql in Supabase's SQL Editor.";
  if (e.code === "42501") return "Supabase refused access to the tables. Run setup.sql again in the SQL Editor.";
  if (e.status === 401 || e.status === 403) return "SUPABASE_SECRET_KEY is wrong. Copy the secret key again from Supabase, then redeploy.";
  return "The database did not answer. Try again in a moment.";
}

const text = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "");
const rows = (v, max, make) => (Array.isArray(v) ? v.slice(0, max).map((x) => make(x || {})) : []);
const price = (x) => ({ name: text(x.name, 80), price: text(x.price, 40) });
const post = (x) => ({ link: /^https:\/\/((www|m)\.)?(instagram\.com|youtube\.com|youtu\.be)\//.test(x.link || "") ? text(x.link, 300) : "", views: text(x.views, 40) });
// Keeps only the fields the website knows, at sensible lengths.
export function clean(c = {}) {
  const s = (k) => ({ show: c[k]?.show === true, title: text(c[k]?.title, 100) });
  return {
    brands: { ...s("brands"), items: rows(c.brands?.items, 60, (x) => ({ name: text(x.name, 60), logo: /^[0-9a-f-]{36}$/.test(x.logo || "") ? x.logo : "" })) },
    commercials: { ...s("commercials"), text: text(c.commercials?.text, 300), prices: rows(c.commercials?.prices, 20, price), posts: rows(c.commercials?.posts, 24, post) },
    reels: { ...s("reels"), prices: rows(c.reels?.prices, 20, price), posts: rows(c.reels?.posts, 24, post) },
    carousels: { ...s("carousels"), prices: rows(c.carousels?.prices, 20, price), posts: rows(c.carousels?.posts, 24, post) },
    speaker: { ...s("speaker"), items: rows(c.speaker?.items, 20, (x) => ({ ...price(x), extra: text(x.extra, 80), text: text(x.text, 400) })) },
  };
}

export function send(res, status, body, cache = "no-store") {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.end(JSON.stringify(body));
}
