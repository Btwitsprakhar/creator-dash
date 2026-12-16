// The "helper": asks YouTube for the numbers and keeps your API key secret.
import { creators } from "../creators.js";

const API = "https://www.googleapis.com/youtube/v3/";
const REFRESH_SECONDS = 900; // 15 minutes

async function youtube(path, params) {
  const query = new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY });
  const r = await fetch(`${API}${path}?${query}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`YouTube ${path} answered ${r.status}`);
  return r.json();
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
  if (!process.env.YOUTUBE_API_KEY) return send(res, 500, { error: "YOUTUBE_API_KEY is missing. Add it in Vercel, then redeploy." });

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
    send(res, 502, { error: "YouTube did not answer. Trying again shortly." });
  }
}
