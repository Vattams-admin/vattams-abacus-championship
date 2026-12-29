const CACHE_NAME = "vattams-abacus-shell-v2";
const APP_SHELL = ["/", "/manifest.webmanifest", "/icons/icon.svg"];

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith("vattams-abacus-shell-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Always use the network for APIs, authentication and form submissions.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE_NAME).then(cache => cache.put("/", copy));
        }
        return response;
      }).catch(() => caches.match("/").then(cached =>
        cached || new Response(
          "<!doctype html><html lang='en'><meta name='viewport' content='width=device-width,initial-scale=1'><title>VATTAMS Abacus · Offline</title><body style='font-family:system-ui;background:#0b1220;color:#f4f6fb;padding:28px'><h1>VATTAMS Abacus</h1><p>You are offline. Reconnect to continue registration, login and exams. Your app will refresh automatically when the network returns.</p></body></html>",
          { status: 503, headers: { "Content-Type": "text/html;charset=utf-8" } }
        )
      ))
    );
    return;
  }

  // Hashed build assets are safe to cache; API responses and user data are not.
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      caches.match(request).then(cached => cached || fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }))
    );
  }
});

self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; }
  catch { payload = { body: event.data ? event.data.text() : "You have a new VATTAMS update." }; }
  const title = typeof payload.title === "string" ? payload.title.slice(0, 100) : "VATTAMS Abacus";
  const body = typeof payload.body === "string" ? payload.body.slice(0, 300) : "You have a new update.";
  const requestedTag = typeof payload.tag === "string" ? payload.tag.slice(0, 80) : "";
  const tag = /^[a-zA-Z0-9._:-]+$/.test(requestedTag) ? requestedTag : "vattams-abacus-update";
  const url = safeNotificationTarget(payload.url);
  event.waitUntil(self.registration.showNotification(title || "VATTAMS Abacus", {
    body,
    icon: "/icons/icon.svg",
    badge: "/icons/icon.svg",
    tag,
    renotify: true,
    data: { url }
  }));
});

function safeNotificationTarget(value) {
  try {
    const target = new URL(typeof value === "string" ? value : "/", self.location.origin);
    if (target.origin !== self.location.origin) return self.location.origin + "/";
    return target.href;
  } catch {
    return self.location.origin + "/";
  }
}

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = safeNotificationTarget(event.notification.data?.url);
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const client of list) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        void client.navigate(target);
        return client.focus();
      }
    }
    return clients.openWindow(target);
  }));
});
