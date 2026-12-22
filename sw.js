// Hält die App-Hülle bereit, damit sie auch bei schlechtem Netz startet.
// Persönliche Inhalte (Supabase) werden bewusst nicht zwischengespeichert.
const SPEICHER = 'dulli-huelle-1'
const START = new URL('./', location).pathname

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SPEICHER).then((c) => c.add(START)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    // Unter derselben Adresse liegen weitere Apps. Deren Speicher bleibt unberührt.
    caches.keys().then((alle) => Promise.all(alle.filter((n) => n.startsWith('dulli-') && n !== SPEICHER).map((n) => caches.delete(n)))).then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          if (r.ok) {
            const kopie = r.clone()
            e.waitUntil(caches.open(SPEICHER).then((c) => c.put(START, kopie)))
          }
          return r
        })
        .catch(() => caches.match(START)),
    )
  } else if (url.pathname.startsWith(`${START}assets/`)) {
    e.respondWith(
      caches.match(e.request).then(
        (da) =>
          da ??
          fetch(e.request).then((r) => {
            if (r.ok) {
              const kopie = r.clone()
              e.waitUntil(caches.open(SPEICHER).then((c) => c.put(e.request, kopie)))
            }
            return r
          }),
      ),
    )
  }
})
