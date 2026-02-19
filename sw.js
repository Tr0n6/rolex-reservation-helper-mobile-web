const CACHE_NAME = "rrh-mobile-v1";
const PRECACHE = [
  "/",
  "/index.html",
  "/dashboard.html",
  "/run.html",
  "/styles.css",
  "/app-config.js",
  "/js/api.js",
  "/js/storage.js",
  "/js/index.js",
  "/js/dashboard.js",
  "/js/run.js",
  "/js/runner-core.js",
  "/manifest.webmanifest",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE);
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((k) => {
          if (k !== CACHE_NAME) {
            return caches.delete(k);
          }
          return Promise.resolve();
        })
      )
    )
  );
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(event.request)
        .then((response) => {
          return response;
        })
        .catch(() => caches.match("/index.html"));
    })
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }

  const title = payload.title || "Reservation Helper Mobile";
  const options = {
    body: payload.body || "通知があります",
    icon: "/assets/icon-192.png",
    badge: "/assets/icon-192.png",
    data: payload,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const payload = event.notification.data || {};
  const deepLink = payload.deepLink || "/run.html";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(deepLink)) {
          return client.focus();
        }
      }
      return clients.openWindow(deepLink);
    })
  );
});
