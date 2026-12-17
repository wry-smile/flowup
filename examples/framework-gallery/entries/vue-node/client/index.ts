import type { EditorNodeProperties, EditorRED } from 'node-red'
import type { Settings } from '@flowup-internal/ui-vue/showcase/model'
import { defineEditor } from '@wry-smile/flowup/client/vue'
import 'virtual:uno.css'
import App from './App.vue'
import { $t, data } from './hydrate'
import { NODE_NAME, NODE_SCOPE, NODE_PALETTE_LABEL } from '../constant'

declare const RED: EditorRED
const editor = defineEditor({
  data,
  target: `#dialog-form [data-flowup-scope="${NODE_SCOPE}"].flowup-vue-root`,
  component: App,
})

RED.nodes.registerType<EditorNodeProperties & { settings: Settings }>(NODE_NAME, {
  category: 'function',
  color: '#a6bbcf',
  icon: 'icon.svg',
  ...editor,
  inputs: 1,
  outputs: 1,
  paletteLabel: () => NODE_PALETTE_LABEL($t),
  label() {
    return this.settings?.name || NODE_PALETTE_LABEL($t)
  },
})
