// Asks YouTube Analytics for the channel's private numbers: watch time, audience, traffic and more.
// Needs the channel owner's permission, saved in Vercel as YT_CLIENT_ID, YT_CLIENT_SECRET and YT_REFRESH_TOKEN.
import { creators } from "../creators.js";

const REFRESH_SECONDS = 21600; // 6 hours; YouTube itself updates this data about once a day
const DAYS = 90;
const env = (k) => process.env[k]?.trim();

function send(res, status, body, cache = "no-store") {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.end(JSON.stringify(body));
}

async function ask(url, options = {}) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(`${new URL(url).hostname} answered ${r.status}`);
    err.status = r.status;
    err.reason = typeof body.error === "string" ? body.error
      : body.error?.details?.find((d) => d.reason)?.reason || body.error?.errors?.[0]?.reason || "";
    err.message += " " + err.reason;
    throw err;
  }
  return body;
}

// Plain next steps. No key, code or token is ever shown.
function explain(e) {
  const help = {
    invalid_grant: "The YouTube login has expired or was removed. Make a new refresh token. Check that the Google app is published, not in Testing.",
    invalid_client: "YT_CLIENT_ID or YT_CLIENT_SECRET is wrong. Copy both again from Google Cloud, then redeploy.",
    unauthorized_client: "The refresh token was made with a different client. Make it again with your own Client ID and secret.",
    API_KEY_INVALID: "The YouTube API key is not valid. Copy it again from Google Cloud into Vercel, then redeploy.",
    SERVICE_DISABLED: "YouTube Analytics API is switched off. Enable it in Google Cloud.",
    accessNotConfigured: "YouTube Analytics API is switched off. Enable it in Google Cloud.",
    ACCESS_TOKEN_SCOPE_INSUFFICIENT: "The login is missing the yt-analytics.readonly permission. Make a new refresh token with it.",
    insufficientPermissions: "The login is missing the yt-analytics.readonly permission. Make a new refresh token with it.",
    forbidden: "The Google login that was used does not own this channel. Sign in again and choose the right channel.",
  };
  return help[e.reason] || `YouTube Analytics did not answer${e.status ? ` (${e.status}${e.reason ? ", " + e.reason : ""})` : ""}. Trying again shortly.`;
}

export default async function handler(req, res) {
  const id = new URL(req.url, "http://localhost").searchParams.get("c") || Object.keys(creators)[0];
  if (!Object.hasOwn(creators, id)) return send(res, 404, { error: "This creator is not in creators.js." });
  // The login belongs to one channel, the first one in creators.js.
  const handle = creators[id].youtube;
  if (!handle || id !== Object.keys(creators)[0]) return send(res, 200, { connected: false });
  const missing = ["YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN", "YOUTUBE_API_KEY"].filter((k) => !env(k));
  if (missing.length) return send(res, 200, { connected: false, missing });

  try {
    const [login, found] = await Promise.all([
      ask("https://oauth2.googleapis.com/token", {
        method: "POST",
        body: new URLSearchParams({
          client_id: env("YT_CLIENT_ID"), client_secret: env("YT_CLIENT_SECRET"),
          refresh_token: env("YT_REFRESH_TOKEN"), grant_type: "refresh_token",
        }),
      }),
      ask("https://www.googleapis.com/youtube/v3/channels?" + new URLSearchParams({ part: "id", forHandle: handle, key: env("YOUTUBE_API_KEY") })),
    ]);
    const channel = found.items?.[0]?.id;
    if (!channel) return send(res, 404, { error: `No YouTube channel found for ${handle}.` });

    const day = (back) => new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
    const report = (params) => ask("https://youtubeanalytics.googleapis.com/v2/reports?" + new URLSearchParams({
      ids: "channel==" + channel, startDate: day(DAYS), endDate: day(0), ...params,
    }), { headers: { Authorization: "Bearer " + login.access_token } });

    // If one list is refused or too small, the others still show.
    const list = async (dimensions, metrics, more = {}) => {
      try { return (await report({ dimensions, metrics, ...more })).rows || []; }
      catch (e) { console.error(dimensions + ":", e.message); return []; }
    };

    const names = ["views", "estimatedMinutesWatched", "averageViewDuration", "averageViewPercentage", "likes", "comments", "shares", "subscribersGained"];
    const totals = await report({ metrics: names.join(",") }); // first, so a login problem is reported clearly
    const top = { sort: "-views", maxResults: "10" };
    const [age, gender, country, city, traffic, device] = await Promise.all([
      list("ageGroup", "viewerPercentage"), list("gender", "viewerPercentage"),
      list("country", "views", top), list("city", "views", top),
      list("insightTrafficSourceType", "views", { sort: "-views" }), list("deviceType", "views", { sort: "-views" }),
    ]);
    const row = totals.rows?.[0];
    send(res, 200, {
      connected: true, days: DAYS,
      totals: Object.fromEntries(names.map((k, i) => [k, row ? row[i] : null])),
      age, gender, country, city, traffic, device,
      updatedAt: new Date().toISOString(),
    }, `public, s-maxage=${REFRESH_SECONDS}, stale-while-revalidate=86400`);
  } catch (e) {
    console.error(e.message);
    send(res, 502, { error: explain(e) });
  }
}
