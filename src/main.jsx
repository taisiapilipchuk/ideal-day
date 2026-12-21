import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then((registration) => {
        // Ask the browser to check for a newer worker without interrupting the app.
        registration.update().catch((error) => {
          console.warn('Service Worker update check failed:', error)
        })
      })
      .catch((error) => {
        console.error('Service Worker registration failed:', error)
      })
  }, { once: true })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
