// The "helper": asks YouTube for the numbers and keeps your API key secret.
import { creators } from "../creators.js";

const API = "https://www.googleapis.com/youtube/v3/";
const REFRESH_SECONDS = 900; // 15 minutes

async function youtube(path, params) {
  const query = new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY.trim() });
  const r = await fetch(`${API}${path}?${query}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) {
    const body = await r.json().catch(() => ({}));
    const err = new Error(`YouTube ${path} answered ${r.status}`);
    err.reason = body.error?.details?.find((d) => d.reason)?.reason || body.error?.errors?.[0]?.reason || "";
    err.status = r.status;
    err.message += " " + err.reason;
    throw err;
  }
  return r.json();
}

// Turns YouTube's reason into a plain next step. The key itself is never shown.
function explain(e) {
  const help = {
    API_KEY_INVALID: "The YouTube API key is not valid. Copy it again from Google Cloud into Vercel, then redeploy.",
    API_KEY_SERVICE_BLOCKED: "This key is not allowed to use YouTube Data API v3. Edit the key's API restrictions in Google Cloud.",
    SERVICE_DISABLED: "YouTube Data API v3 is switched off. Enable it in the same Google Cloud project as the key.",
    accessNotConfigured: "YouTube Data API v3 is switched off. Enable it in the same Google Cloud project as the key.",
    API_KEY_HTTP_REFERRER_BLOCKED: "The key only works from certain websites. Set its application restrictions to None in Google Cloud.",
    API_KEY_IP_ADDRESS_BLOCKED: "The key only works from certain IP addresses. Set its application restrictions to None in Google Cloud.",
    quotaExceeded: "Today's free YouTube limit is used up. It resets by itself within a day.",
  };
  return help[e.reason] || `YouTube did not answer${e.status ? ` (${e.status}${e.reason ? ", " + e.reason : ""})` : ""}. Trying again shortly.`;
}

function send(res, status, body, cache = "no-store") {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  const id = new URL(req.url, "http://localhost").searchParams.get("c") || Object.keys(creators)[0];
  // Only creators in creators.js are allowed, so strangers can't use up your quota.
  if (!Object.hasOwn(creators, id)) return send(res, 404, { error: "This creator is not in creators.js." });
  if (!creators[id].youtube) return send(res, 200, { connected: false });
  if (!process.env.YOUTUBE_API_KEY?.trim()) return send(res, 500, { error: "YOUTUBE_API_KEY is missing. Add it in Vercel, then redeploy." });

  const creator = creators[id];
  try {
    const found = await youtube("channels", { part: "snippet,statistics,contentDetails", forHandle: creator.youtube });
    const channel = found.items?.[0];
    if (!channel) return send(res, 404, { error: `No YouTube channel found for ${creator.youtube}.` });

    let videos = [];
    try {
      const uploads = await youtube("playlistItems", {
        part: "contentDetails", maxResults: "6", playlistId: channel.contentDetails.relatedPlaylists.uploads,
      });
      const ids = (uploads.items || []).map((v) => v.contentDetails.videoId).join(",");
      if (ids) {
        const list = await youtube("videos", { part: "snippet,statistics", id: ids });
        videos = (list.items || []).map((v) => ({
          id: v.id,
          title: v.snippet.title,
          publishedAt: v.snippet.publishedAt,
          thumb: v.snippet.thumbnails?.medium?.url || "",
          views: v.statistics.viewCount == null ? null : Number(v.statistics.viewCount),
          likes: v.statistics.likeCount == null ? null : Number(v.statistics.likeCount),
          comments: v.statistics.commentCount == null ? null : Number(v.statistics.commentCount),
        }));
      }
    } catch (e) {
      console.error(e.message); // the main numbers still show without the video list
    }

    const s = channel.statistics;
    send(res, 200, {
      connected: true,
      name: channel.snippet.title,
      handle: creator.youtube,
      email: creator.email || "",
      photo: channel.snippet.thumbnails?.medium?.url || "",
      subscribers: s.hiddenSubscriberCount ? null : Number(s.subscriberCount),
      views: Number(s.viewCount),
      videoCount: Number(s.videoCount),
      videos,
      updatedAt: new Date().toISOString(),
    }, `public, s-maxage=${REFRESH_SECONDS}, stale-while-revalidate=86400`);
  } catch (e) {
    console.error(e.message);
    send(res, 502, { error: explain(e) });
  }
}
