// Serves the brand logos uploaded in the private panel.
import { missing, db, send } from "../lib/store.js";

export default async function handler(req, res) {
  const id = new URL(req.url, "http://localhost").searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/.test(id) || missing().length) return send(res, 404, { error: "Not found." });
  try {
    const row = (await db(`site_media?id=eq.${id}&select=type,data`))[0];
    if (!row || !["image/png", "image/jpeg", "image/webp"].includes(row.type)) return send(res, 404, { error: "Not found." });
    res.statusCode = 200;
    res.setHeader("Content-Type", row.type);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable");
    res.end(Buffer.from(row.data, "base64"));
  } catch (e) {
    console.error(e.message);
    send(res, 502, { error: "Not available right now." });
  }
}
