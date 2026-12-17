import { defineConfig, presetFlowupWind4 } from '@wry-smile/flowup'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import { NODE_SCOPE as scope } from './constant'

export default defineConfig({
  scope,
  entries: {
    [scope]: { type: 'node', root: '.', output: scope, nodeRedName: scope },
  },
  vite: {
    editor: () => ({ plugins: [vue(), UnoCSS({ presets: [presetFlowupWind4({ scope })] })] }),
  },
})
