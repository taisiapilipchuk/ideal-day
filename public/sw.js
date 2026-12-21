const CACHE_NAME = 'ideal-day-shell-v3'
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/asset-manifest.json',
  '/favicon.svg',
  '/icons/pwa-192.png',
  '/icons/pwa-512.png',
]

async function cacheResource(cache, url) {
  try {
    const response = await fetch(url, { cache: 'reload' })
    if (response.ok && response.type === 'basic') {
      await cache.put(url, response.clone())
      return true
    }
  } catch {
    // Keep installing the remaining resources if a non-critical asset fails.
  }
  return false
}

async function precacheBuildAssets(cache) {
  try {
    const response = await fetch('/asset-manifest.json', { cache: 'no-store' })
    if (!response.ok) return 0

    const manifest = await response.json()
    const assets = new Set()

    Object.values(manifest).forEach((entry) => {
      if (entry.file) assets.add(`/${entry.file}`)
      ;[...(entry.css || []), ...(entry.assets || [])].forEach((asset) => {
        assets.add(`/${asset}`)
      })
    })

    let cached = 0
    for (const asset of assets) {
      if (await cacheResource(cache, asset)) cached += 1
    }
    return cached
  } catch {
    return 0
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)

    await Promise.all(APP_SHELL.map((url) => cacheResource(cache, url)))
    await precacheBuildAssets(cache)

    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(
      keys
        .filter((key) => key.startsWith('ideal-day-shell-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key)),
    )
    await self.clients.claim()
  })())
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'PRECACHE_URLS') return

  const urls = Array.isArray(event.data.urls) ? event.data.urls.slice(0, 100) : []
  const port = event.ports?.[0]

  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    const uniqueUrls = [...new Set(urls)]
    let cached = 0
    const failed = []

    for (const value of uniqueUrls) {
      try {
        const url = new URL(value, self.location.origin)
        if (url.origin !== self.location.origin || url.pathname === '/sw.js') continue

        const ok = await cacheResource(cache, url.href)
        if (ok) cached += 1
        else failed.push(url.pathname)
      } catch {
        failed.push(String(value))
      }
    }

    port?.postMessage({
      ok: cached > 0,
      cached,
      failed: failed.slice(0, 8),
      message: cached > 0 ? '' : 'Не удалось сохранить ресурсы. Проверь подключение к интернету и повтори попытку.',
    })
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname === '/sw.js') return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME)
          await cache.put('/index.html', response.clone())
        }
        return response
      } catch {
        return (await caches.match('/index.html'))
          || (await caches.match('/'))
          || new Response('Приложение пока не сохранено для офлайн-доступа. Откройте его при подключённом интернете.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
      }
    })())
    return
  }

  event.respondWith((async () => {
    const cached = await caches.match(request)
    if (cached) return cached

    try {
      const response = await fetch(request)
      if (response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME)
        await cache.put(request, response.clone())
      }
      return response
    } catch {
      return new Response('Ресурс недоступен без подключения к интернету.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }
  })())
})
