/* version and assets are provided by scripts/build-pwa.mjs */
const prefix = 'frontier-atlas-v1-'
const cacheName = prefix + version
const precache = new Map(assets)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(([url, integrity]) => new Request(url, { cache: 'reload', integrity })))
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  const shell = request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')
  if (!shell && url.search) return
  const path = shell ? '/index.html' : url.pathname
  if (!precache.has(path)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    return (await cache.match(path)) || fetch(request)
  })())
})
