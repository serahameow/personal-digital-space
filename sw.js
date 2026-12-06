const CACHE = 'space-v2'
const SCOPE = new URL('./', self.location.href)
const PRECACHE = [new URL('./', SCOPE).href, new URL('index.html', SCOPE).href, new URL('manifest.webmanifest', SCOPE).href]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin) return
  if (!url.pathname.startsWith(SCOPE.pathname)) return

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const cacheable =
          response.ok &&
          (url.pathname.includes('/assets/') ||
            url.pathname.includes('/icons/') ||
            url.pathname.endsWith('.woff2') ||
            url.pathname.endsWith('manifest.webmanifest'))
        if (cacheable) {
          const copy = response.clone()
          void caches.open(CACHE).then((cache) => cache.put(event.request, copy))
        }
        return response
      })
      .catch(() =>
        caches
          .match(event.request)
          .then((hit) => hit || caches.match(new URL('index.html', SCOPE).href))
          .then((hit) => hit || Response.error()),
      ),
  )
})
