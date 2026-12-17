// The private panel's server side. Every action except logging in needs a valid login.
import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { missing, db, readContent, clean, explain, send } from "../lib/store.js";
import { start } from "../start.js";

const DAY = 86400000;
const hash = (v) => createHash("sha256").update(String(v)).digest();
const same = (a, b) => timingSafeEqual(hash(a), hash(b));
const password = () => process.env.PANEL_PASSWORD || "";
const sign = (until) => createHmac("sha256", hash("panel:" + password() + process.env.SUPABASE_SECRET_KEY)).update(String(until)).digest("hex");
const cookie = (value, age) => `panel=${value}; Path=/api/panel; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

function loggedIn(req) {
  const [until, mark] = (/(?:^|;\s*)panel=([^;]+)/.exec(req.headers.cookie || "")?.[1] || "").split(".");
  return Number(until) > Date.now() && same(mark || "", sign(until));
}
async function body(req) {
  if (req.body !== undefined) return typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  const parts = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 2e6) throw new Error("too large"); parts.push(c); }
  return JSON.parse(Buffer.concat(parts).toString() || "{}");
}

export default async function handler(req, res) {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  const need = missing();
  if (password().length < 12) need.push("PANEL_PASSWORD (at least 12 characters)");
  if (need.length) return send(res, 503, { error: "Setup is not finished. Add these in Vercel, then redeploy: " + need.join(", ") });

  try {
    if (req.method === "GET") {
      if (!loggedIn(req)) return send(res, 401, { error: "Please log in." });
      const saved = await readContent();
      return send(res, 200, { content: clean(saved || start), first: !saved });
    }
    if (req.method !== "POST") return send(res, 405, { error: "Not allowed." });
    // Only this website's own pages may send changes.
    const from = req.headers.origin;
    if (!from || new URL(from).host !== req.headers.host || !/^application\/json/.test(req.headers["content-type"] || "")) return send(res, 403, { error: "Not allowed." });
    const b = await body(req);

    if (b.action === "login") {
      await new Promise((r) => setTimeout(r, 800)); // slows down guessing
      if (!same(b.password ?? "", password())) return send(res, 401, { error: "That password is not right." });
      const until = Date.now() + DAY;
      res.setHeader("Set-Cookie", cookie(until + "." + sign(until), DAY / 1000));
      return send(res, 200, { ok: true });
    }
    if (b.action === "logout") { res.setHeader("Set-Cookie", cookie("", 0)); return send(res, 200, { ok: true }); }
    if (!loggedIn(req)) return send(res, 401, { error: "Your login has ended. Log in again." });

    if (b.action === "save") {
      const content = clean(b.content);
      await db("site_content?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ id: "main", data: content, updated_at: new Date().toISOString() }) });
      return send(res, 200, { ok: true, content });
    }
    if (b.action === "logo") {
      const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(b.image || "");
      if (!m || m[2].length > 800000) return send(res, 400, { error: "Use a PNG, JPG or WebP image." });
      const [row] = await db("site_media?select=id", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ type: m[1], data: m[2] }) });
      return send(res, 200, { id: row.id });
    }
    send(res, 400, { error: "Unknown action." });
  } catch (e) {
    console.error(e.message);
    send(res, 502, { error: explain(e) });
  }
}
