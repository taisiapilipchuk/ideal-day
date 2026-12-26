import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import './styles/global.css'
import './assets/fonts/fonts.css'

import App from './App.jsx'

// Регистрация PWA Service Worker
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener(
    'load',
    () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((registration) => {
          registration.update().catch((error) => {
            console.warn(
              'Не удалось проверить обновление Service Worker:',
              error,
            )
          })
        })
        .catch((error) => {
          console.error(
            'Не удалось зарегистрировать Service Worker:',
            error,
          )
        })
    },
    { once: true },
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)