// Lets the installed app open without internet, and keeps the PDF typefaces
// on the phone after their first download.
const APP_CACHE  = "material-selection-app-v1";
const FONT_CACHE = "material-selection-fonts-v1";
const APP_FILES = [
  "./material-selection.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(APP_CACHE).then(c => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== APP_CACHE && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);

  // Google Fonts: use the saved copy if there is one, otherwise fetch and save it.
  if(url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com"){
    event.respondWith(caches.open(FONT_CACHE).then(async cache => {
      const hit = await cache.match(req);
      if(hit) return hit;
      const res = await fetch(req);
      if(res.ok || res.type === "opaque") cache.put(req, res.clone());
      return res;
    }));
    return;
  }

  if(url.origin !== self.location.origin) return;

  // The app itself: always try for the latest version, fall back to the saved one offline.
  event.respondWith(
    fetch(req)
      .then(res => {
        if(res.ok){ const copy = res.clone(); caches.open(APP_CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, {ignoreSearch: true})
        .then(hit => hit || caches.match("./material-selection.html")))
  );
});
