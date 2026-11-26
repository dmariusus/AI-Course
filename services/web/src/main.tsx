import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from './auth/AuthProvider'
import './index.css'
import { CourseGate } from './CourseGate'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <CourseGate />
    </AuthProvider>
  </StrictMode>,
)

// The service worker makes the site installable and gives store builds an offline page; it never caches course data.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
