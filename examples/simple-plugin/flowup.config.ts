import { defineConfig, presetFlowupWind4 } from '@wry-smile/flowup'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import { PLUGIN_SCOPE as scope } from './constant'

export default defineConfig({
  scope,
  entries: {
    [scope]: { type: 'plugin', root: '.', output: scope, nodeRedName: scope },
  },
  vite: {
    editor: () => ({ plugins: [vue(), UnoCSS({ presets: [presetFlowupWind4({ scope })] })] }),
  },
})
