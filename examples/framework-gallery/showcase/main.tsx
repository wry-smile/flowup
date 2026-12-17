import { createRoot } from 'react-dom/client'
import { StrictMode } from 'react'
import { ComponentShowcase } from '@flowup-internal/ui-react/showcase'
import 'virtual:uno.css'
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ComponentShowcase />
  </StrictMode>,
)
