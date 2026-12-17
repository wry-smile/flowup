import { resolve } from 'node:path'
import { build } from 'vite'
import { testCatalog } from '../../../scripts/ui/test-catalog.mjs'

testCatalog(resolve(import.meta.dirname, '..'), async (roots, theme) => {
  await build({
    configFile: false,
    logLevel: 'error',
    build: {
      cssCodeSplit: true,
      write: false,
      lib: { entry: [...roots, theme], formats: ['es'] },
      rolldownOptions: { external: ['react', 'react-dom', 'react/jsx-runtime'] },
    },
  })
})
