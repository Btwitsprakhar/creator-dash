// Turns a pasted Instagram or YouTube link into its own player or thumbnail. Used by the website and the private panel.
window.readLink = (link) => {
  let u;
  try { u = new URL(String(link).trim()); } catch { return null; }
  const host = u.hostname.replace(/^(www|m)\./, ""), part = u.pathname.split("/").filter(Boolean);
  if (host === "instagram.com" && !part.includes("share")) {
    const i = part.findIndex((p) => ["reel", "reels", "p", "tv"].includes(p)), code = part[i + 1];
    if (i >= 0 && /^[\w-]{5,40}$/.test(code || "")) {
      const kind = part[i] === "p" ? "p" : "reel";
      return { site: "instagram", code, open: `https://www.instagram.com/${kind}/${code}/`, player: `https://www.instagram.com/${kind}/${code}/embed/` };
    }
  }
  if (host === "youtube.com" || host === "youtu.be") {
    const code = host === "youtu.be" ? part[0] : u.searchParams.get("v") || (["shorts", "embed", "live"].includes(part[0]) ? part[1] : "");
    if (/^[\w-]{11}$/.test(code || "")) return { site: "youtube", code, open: "https://www.youtube.com/watch?v=" + code, thumb: `https://i.ytimg.com/vi/${code}/hqdefault.jpg` };
  }
  return null;
};
window.postCard = (post) => {
  const li = document.createElement("li"), p = window.readLink(post.link);
  if (p?.site === "instagram") {
    li.className = "gram";
    const f = document.createElement("iframe");
    f.src = p.player; f.loading = "lazy"; f.title = "Instagram post"; f.dataset.gram = ""; f.allow = "encrypted-media; fullscreen";
    li.append(f);
  } else if (p) {
    const a = document.createElement("a"), img = document.createElement("img");
    a.href = p.open; a.target = "_blank"; a.rel = "noopener"; a.className = "tube"; a.setAttribute("aria-label", "Watch on YouTube");
    img.src = p.thumb; img.alt = ""; img.loading = "lazy"; a.append(img); li.append(a);
  } else {
    const d = document.createElement("div"); d.className = "empty"; d.textContent = "Your post shows here"; li.append(d);
  }
  if (post.views) { const b = document.createElement("b"); b.textContent = post.views; li.append(b); }
  return li;
};
// Instagram's player tells the page how tall it is.
addEventListener("message", (e) => {
  if (e.origin !== "https://www.instagram.com") return;
  let m; try { m = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
  const h = Number(m?.details?.height);
  if (m?.type !== "MEASURE" || !(h > 200)) return;
  for (const f of document.querySelectorAll("iframe[data-gram]")) if (f.contentWindow === e.source) f.style.height = Math.min(h, 1100) + "px";
});
