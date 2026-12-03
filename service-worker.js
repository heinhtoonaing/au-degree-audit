const CACHE_NAME = "au-degree-audit-shell-v6";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/app-icon.svg",
  "./icons/app-icon-maskable.svg",
  "./styles/main.css?v=1.3.4",
  "./styles/components.css",
  "./src/main.js?v=1.3.4",
  "./src/services/storage.js",
  "./src/services/backup.js",
  "./src/services/csv-import.js?v=1.3.4",
  "./src/services/spreadsheet-import.js?v=1.3.4",
  "./vendor/xlsx.mjs",
  "./src/services/demo-data.js",
  "./src/data/curriculum.js",
  "./src/data/grade-scale.js",
  "./src/engine/audit.js",
  "./src/engine/eligibility.js",
  "./src/engine/gpa.js",
  "./src/engine/planner.js",
  "./src/engine/suggest.js",
  "./src/components/ui.js",
  "./src/components/overview.js",
  "./src/components/graduation.js",
  "./src/components/checklist.js",
  "./src/components/planner.js",
  "./src/components/tools.js",
  "./src/components/datatab.js?v=1.3.4"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("au-degree-audit-") && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put("./index.html", response.clone()));
      return response;
    }).catch(async () => (await caches.match(request)) || (await caches.match("./index.html"))));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
    return response;
  })));
});


