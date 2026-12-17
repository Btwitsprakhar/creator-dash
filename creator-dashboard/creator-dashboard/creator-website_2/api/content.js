// What visitors get: only the sections you have turned on. Hidden sections are never sent.
import { missing, readContent, clean, send } from "../lib/store.js";

export default async function handler(req, res) {
  if (missing().length) return send(res, 200, {});
  try {
    const c = clean((await readContent()) || {});
    const shown = Object.fromEntries(Object.entries(c).filter(([, s]) => s.show));
    for (const s of Object.values(shown)) if (s.posts) s.posts = s.posts.filter((p) => p.link);
    send(res, 200, shown, "public, s-maxage=20, stale-while-revalidate=60");
  } catch (e) {
    console.error(e.message);
    send(res, 502, { error: "Not available right now." });
  }
}
