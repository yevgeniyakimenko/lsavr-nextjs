const CACHE_SHELL = 'lsavr-shell-v1'
const CACHE_CHUNKS = 'lsavr-chunks-v1'
const CURRENT_CACHES = [CACHE_SHELL, CACHE_CHUNKS]

// Next.js produces ~35-40 static assets (chunks, fonts, manifests) per build (~1.4MB total).
// Capping at 200 entries holds ~5-6 builds (~7-8MB storage), preventing unbounded growth
// while avoiding premature eviction or cache thrashing during active deployment transitions.
const MAX_STATIC_ENTRIES = 250

const PRECACHE_ASSETS = [
  '/',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icon.svg',
]

// FIFO cache eviction helper to prevent chunk accumulation across builds
async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  if (keys.length > maxItems) {
    const toDelete = keys.slice(0, keys.length - maxItems)
    await Promise.all(toDelete.map((req) => cache.delete(req)))
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_SHELL)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !CURRENT_CACHES.includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Only handle GET requests and skip non-HTTP(S) or cross-origin requests
  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return
  }

  // Never cache API routes, Next.js RSC requests, or the web app manifest
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/manifest.webmanifest' ||
    url.searchParams.has('_rsc')
  ) {
    return
  }

  // 1. Navigation requests: Network-First with fallback to precached shell
  if (request.mode === 'navigate') {
    const NAVIGATION_TIMEOUT_MS = 3000

    const fetchWithTimeout = new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Navigation network fetch timed out'))
      }, NAVIGATION_TIMEOUT_MS)

      fetch(request)
        .then((networkResponse) => {
          clearTimeout(timeoutId)
          if (networkResponse.status === 200) {
            const responseToCache = networkResponse.clone()
            event.waitUntil(
              caches.open(CACHE_SHELL).then((cache) => {
                cache.put('/', responseToCache)
              }),
            )
          }
          resolve(networkResponse)
        })
        .catch((error) => {
          clearTimeout(timeoutId)
          reject(error)
        })
    })

    event.respondWith(
      fetchWithTimeout.catch(async () => {
        const cache = await caches.open(CACHE_SHELL)
        const cachedResponse = await cache.match('/')
        return cachedResponse || Response.error()
      }),
    )
    return
  }

  // 2. Unhashed static assets (icons): Stale-While-Revalidate with background cache update
  if (url.pathname.startsWith('/icons/') || url.pathname === '/icon.svg') {
    event.respondWith(
      caches.open(CACHE_SHELL).then(async (cache) => {
        const cachedResponse = await cache.match(request)

        const networkFetchPromise = fetch(request)
          .then((networkResponse) => {
            if (
              networkResponse?.status === 200 &&
              (networkResponse.type === 'basic' ||
                networkResponse.type === 'cors')
            ) {
              return cache
                .put(request, networkResponse.clone())
                .then(() => networkResponse)
            }
            return networkResponse
          })
          .catch(() => null)

        event.waitUntil(networkFetchPromise)

        if (cachedResponse) {
          return cachedResponse
        }

        const networkResponse = await networkFetchPromise
        return networkResponse || Response.error()
      }),
    )
    return
  }

  // 3. Immutable hashed Next.js assets: Cache-First with bounded FIFO eviction
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.open(CACHE_CHUNKS).then(async (cache) => {
        const cachedResponse = await cache.match(request)
        if (cachedResponse) {
          return cachedResponse
        }

        try {
          const networkResponse = await fetch(request)
          if (
            networkResponse?.status === 200 &&
            (networkResponse.type === 'basic' ||
              networkResponse.type === 'cors')
          ) {
            const responseToCache = networkResponse.clone()
            event.waitUntil(
              cache.put(request, responseToCache).then(() => {
                return trimCache(CACHE_CHUNKS, MAX_STATIC_ENTRIES)
              }),
            )
          }
          return networkResponse
        } catch {
          return Response.error()
        }
      }),
    )
  }
})
