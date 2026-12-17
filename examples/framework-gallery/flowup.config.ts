import { defineConfig, presetFlowupWind4 } from '@wry-smile/flowup'
import { fileURLToPath } from 'node:url'
import UnoCSS from 'unocss/vite'
import solid from '@solidjs/vite-plugin'
import vue from '@vitejs/plugin-vue'

const scope = 'framework-gallery'
const sharedAlias = {
  '@': fileURLToPath(new URL('.', import.meta.url)),
  '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
  '@client-shared': fileURLToPath(new URL('./client-shared', import.meta.url)),
  '@runtime-shared': fileURLToPath(new URL('./runtime-shared', import.meta.url)),
}

export default defineConfig({
  scope,
  nodeRed: { port: 1887 },
  entries: {
    'react-node': { type: 'node' },
    'solid-node': { type: 'node', vite: { editor: () => ({ plugins: [solid()] }) } },
    'vue-node': { type: 'node', vite: { editor: () => ({ plugins: [vue()] }) } },
    'gallery-plugin': { type: 'plugin', vite: { editor: () => ({ plugins: [solid()] }) } },
  },
  clientAssets: 'external',
  vite: {
    shared: { resolve: { alias: sharedAlias } },
    editor: () => ({ plugins: [UnoCSS({ presets: [presetFlowupWind4({ scope })] })] }),
  },
})
