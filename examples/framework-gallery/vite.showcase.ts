import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import UnoCSS from 'unocss/vite'
import { presetFlowupWind4 } from '@wry-smile/flowup'
export default defineConfig({
  root: 'showcase',
  build: { rolldownOptions: { input: { react: 'showcase/index.html', vue: 'showcase/vue.html' } } },
  resolve: { dedupe: ['react', 'react-dom', 'vue'] },
  plugins: [vue(), UnoCSS({ presets: [presetFlowupWind4({ scope: 'framework-gallery' })] })],
})
