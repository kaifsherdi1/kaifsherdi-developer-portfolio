import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/sora/wght.css'
import '@fontsource/dm-mono/latin-400.css'
import './index.css'
import App from './App.tsx'

// iOS Safari only applies :active (the pressed state the touch animations use) once the
// page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
