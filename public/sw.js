const CACHE_NAME = 'ideal-day-shell-v4'

const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/asset-manifest.json',
  '/favicon.svg',
  '/icons/pwa-192.png',
  '/icons/pwa-512.png',
]

// Проверка API-запросов
function isApiRequest(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/')
}

// Разрешённые статические ресурсы
function isStaticResource(pathname) {
  return (
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/icons/') ||
    pathname === '/favicon.svg' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/asset-manifest.json'
  )
}

// Сохранение статического ресурса
async function cacheResource(cache, url) {
  try {
    const parsedUrl = new URL(url, self.location.origin)

    if (
      parsedUrl.origin !== self.location.origin ||
      isApiRequest(parsedUrl.pathname) ||
      parsedUrl.pathname === '/sw.js'
    ) {
      return false
    }

    const response = await fetch(parsedUrl.href, {
      cache: 'reload',
    })

    if (response.ok && response.type === 'basic') {
      await cache.put(parsedUrl.href, response.clone())
      return true
    }
  } catch {
    // Продолжаем установку, даже если отдельный ресурс недоступен.
  }

  return false
}

// Получение файлов production-сборки из manifest
async function precacheBuildAssets(cache) {
  try {
    const response = await fetch('/asset-manifest.json', {
      cache: 'no-store',
    })

    if (!response.ok) return

    const manifest = await response.json()
    const assets = new Set()

    function collectAssets(entry) {
      if (!entry || typeof entry !== 'object') return

      if (entry.file) {
        assets.add(`/${entry.file}`)
      }

      for (const asset of [...(entry.css || []), ...(entry.assets || [])]) {
        assets.add(`/${asset}`)
      }

      for (const imported of [...(entry.imports || []), ...(entry.dynamicImports || [])]) {
        if (typeof imported === 'string') {
          collectAssets(manifest[imported])
        }
      }
    }

    Object.values(manifest).forEach(collectAssets)

    for (const asset of assets) {
      if (isStaticResource(new URL(asset, self.location.origin).pathname)) {
        await cacheResource(cache, asset)
      }
    }
  } catch {
    // Ошибка предварительного кэширования не блокирует приложение.
  }
}

// Установка Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)

      for (const resource of APP_SHELL) {
        await cacheResource(cache, resource)
      }

      await precacheBuildAssets(cache)
      await self.skipWaiting()
    })(),
  )
})

// Активация и удаление старых кэшей
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()

      await Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith('ideal-day-shell-') &&
              key !== CACHE_NAME,
          )
          .map((key) => caches.delete(key)),
      )

      await self.clients.claim()
    })(),
  )
})

// Дополнительное кэширование ресурсов по запросу приложения
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'PRECACHE_URLS') return

  const urls = Array.isArray(event.data.urls)
    ? event.data.urls.slice(0, 100)
    : []

  const port = event.ports?.[0]

  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      const uniqueUrls = [...new Set(urls)]

      let cached = 0
      const failed = []

      for (const value of uniqueUrls) {
        try {
          const url = new URL(value, self.location.origin)

          if (
            url.origin !== self.location.origin ||
            isApiRequest(url.pathname) ||
            url.pathname === '/sw.js'
          ) {
            continue
          }

          const success = await cacheResource(cache, url.href)

          if (success) {
            cached += 1
          } else {
            failed.push(url.pathname)
          }
        } catch {
          failed.push(String(value))
        }
      }

      port?.postMessage({
        ok: cached > 0,
        cached,
        failed: failed.slice(0, 8),
        message:
          cached > 0
            ? ''
            : 'Не удалось сохранить ресурсы. Проверь подключение к интернету.',
      })
    })(),
  )
})

// Обработка запросов
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  // Не перехватываем другие сайты
  if (url.origin !== self.location.origin) return

  // API никогда не кэшируем.
  // Все запросы FastAPI проходят непосредственно в сеть.
  if (isApiRequest(url.pathname)) return

  if (url.pathname === '/sw.js') return

  if (request.method !== 'GET') return

  // Для переходов между страницами используем сеть
  // с резервным открытием сохранённой оболочки приложения.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request)

          if (response.ok) {
            const cache = await caches.open(CACHE_NAME)
            await cache.put('/index.html', response.clone())
          }

          return response
        } catch {
          const cached =
            (await caches.match('/index.html')) ||
            (await caches.match('/'))

          return (
            cached ||
            new Response(
              'Приложение пока недоступно офлайн. Открой его при подключённом интернете.',
              {
                status: 503,
                headers: {
                  'Content-Type': 'text/plain; charset=utf-8',
                },
              },
            )
          )
        }
      })(),
    )

    return
  }

  // Кэшируем только статические файлы приложения
  if (!isStaticResource(url.pathname)) return

  event.respondWith(
    (async () => {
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
        return new Response('Статический ресурс недоступен.', {
          status: 503,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
          },
        })
      }
    })(),
  )
})