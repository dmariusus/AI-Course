// Offline fallback only. Course content and progress are private, so nothing but the offline page and icons is cached.
const cacheName = 'ai-for-everyone-shell-v1'
const offlineUrl = '/offline.html'

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(cacheName)
      .then(cache => cache.addAll([offlineUrl, '/icons/icon.svg']))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== cacheName).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.mode !== 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/.auth/') || url.pathname.startsWith('/api/')) return
  event.respondWith(
    fetch(request).catch(async () => (await caches.match(offlineUrl)) ?? Response.error()),
  )
})
