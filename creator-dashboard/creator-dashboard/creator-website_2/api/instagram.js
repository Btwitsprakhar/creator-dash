// Asks Instagram for the numbers and keeps the creator's token secret.
import { creators } from "../creators.js";

// New Meta apps use "Unified login" (graph.facebook.com).
// Older "Instagram login" tokens start with IG and use graph.instagram.com.
const isOld = (token) => token.startsWith("IG");
const api = (token) => `https://graph.${isOld(token) ? "instagram" : "facebook"}.com/v26.0/`;
const REFRESH_SECONDS = 900; // 15 minutes

async function instagram(path, params, token) {
  const r = await fetch(`${api(token)}${path}?${new URLSearchParams({ ...params, access_token: token })}`, { signal: AbortSignal.timeout(8000) });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(`Instagram answered ${r.status}, code ${body.error?.code ?? "unknown"}`);
    err.code = body.error?.code;
    throw err;
  }
  return body;
}

function send(res, status, body, cache = "no-store") {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.end(JSON.stringify(body));
}

// Views and reach for one post. If Instagram has none yet, the post still shows.
async function insights(id, token) {
  try {
    const r = await instagram(`${id}/insights`, { metric: "views,reach" }, token);
    return Object.fromEntries((r.data || []).map((m) => [m.name, m.values?.[0]?.value ?? m.total_value?.value ?? null]));
  } catch (e) {
    console.error("insights:", e.message);
    return {};
  }
}

const total = (r) => r.data?.[0]?.total_value;

// Adds up the last 90 days, asked for in three 30-day parts.
async function last90(account, metric, token) {
  try {
    const now = Math.floor(Date.now() / 1000), part = 30 * 86400;
    const parts = await Promise.all([0, 1, 2].map((i) => instagram(`${account}/insights`, {
      metric, period: "day", metric_type: "total_value", since: now - part * (i + 1), until: now - part * i - 1,
    }, token)));
    const values = parts.map((p) => total(p)?.value);
    return values.every((v) => v == null) ? null : values.reduce((a, v) => a + (v || 0), 0);
  } catch (e) {
    console.error(metric + ":", e.message);
    return null;
  }
}

// Share of followers by age, gender or country, in percent. Needs 100+ followers.
async function audience(account, breakdown, token) {
  try {
    const r = await instagram(`${account}/insights`, {
      metric: "follower_demographics", period: "lifetime", metric_type: "total_value", timeframe: "this_month", breakdown,
    }, token);
    const rows = (total(r)?.breakdowns?.[0]?.results || []).map((x) => [x.dimension_values.at(-1), x.value]).filter((x) => x[0] !== "U");
    const sum = rows.reduce((a, x) => a + x[1], 0);
    return sum ? Object.fromEntries(rows.map(([k, v]) => [k, Math.round((v / sum) * 1000) / 10])) : null;
  } catch (e) {
    console.error(breakdown + ":", e.message);
    return null;
  }
}

export default async function handler(req, res) {
  const id = new URL(req.url, "http://localhost").searchParams.get("c") || Object.keys(creators)[0];
  if (!Object.hasOwn(creators, id)) return send(res, 404, { error: "This creator is not in creators.js." });
  const setting = creators[id].instagramToken;
  if (!setting) return send(res, 200, { connected: false });
  const token = process.env[setting]?.trim();
  if (!token) return send(res, 500, { error: `${setting} is missing. Add it in Vercel, then redeploy.` });

  try {
    const fields = "username,name,profile_picture_url,followers_count,media_count";
    let me, account;
    if (isOld(token)) {
      const reply = await instagram("me", { fields: "user_id," + fields }, token);
      me = Array.isArray(reply.data) ? reply.data[0] : reply;
      account = me.user_id;
    } else {
      // With Unified login, first ask which Instagram account this token belongs to.
      const list = await instagram("me/assigned_instagram_accounts", { fields: "id,username" }, token);
      account = list.data?.[0]?.id;
      if (!account) return send(res, 502, { error: "No Instagram account is linked to this token. Add the account in Meta, then generate the token again." });
      me = await instagram(account, { fields }, token);
    }

    const extra = Promise.all([
      last90(account, "views", token), last90(account, "total_interactions", token),
      audience(account, "gender", token), audience(account, "age", token), audience(account, "country", token),
    ]);
    let posts = [];
    try {
      const media = await instagram(`${account}/media`, {
        fields: "id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,like_count,comments_count", limit: "6",
      }, token);
      posts = await Promise.all((media.data || []).slice(0, 6).map(async (p) => {
        const i = await insights(p.id, token);
        return {
          link: p.permalink,
          caption: p.caption || "",
          thumb: p.thumbnail_url || (p.media_type === "VIDEO" ? "" : p.media_url) || "",
          reel: p.media_product_type === "REELS",
          views: i.views ?? null, reach: i.reach ?? null,
          likes: p.like_count ?? null, comments: p.comments_count ?? null,
        };
      }));
    } catch (e) {
      console.error("media:", e.message); // followers still show without the posts
    }

    // Engagement rate: average likes + comments on the latest posts, as a share of followers.
    const rated = posts.filter((p) => p.likes != null);
    const engagement = rated.length && me.followers_count
      ? Math.round((rated.reduce((a, p) => a + p.likes + (p.comments || 0), 0) / rated.length / me.followers_count) * 1000) / 10 : null;

    const [views90, interactions90, gender, age, country] = await extra;
    send(res, 200, {
      connected: true, engagement, ratedPosts: rated.length, views90, interactions90, gender, age, country,
      name: me.name || me.username, username: me.username, photo: me.profile_picture_url || "",
      followers: me.followers_count ?? null, postCount: me.media_count ?? null,
      email: creators[id].email || "", posts, updatedAt: new Date().toISOString(),
    }, `public, s-maxage=${REFRESH_SECONDS}, stale-while-revalidate=86400`);
  } catch (e) {
    console.error(e.message);
    send(res, 502, { error: e.code === 190 ? "The Instagram connection has expired. Generate a new token." : "Instagram did not answer. Trying again shortly." });
  }
}
