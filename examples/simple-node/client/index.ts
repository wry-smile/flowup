import type { EditorRED } from 'node-red'
import type { SimpleNodeClientNodeProperties } from '../types'
import { defineEditor } from '@wry-smile/flowup/client/vue'
import 'virtual:uno.css'
import App from './App.vue'
import { $t, data, rules } from './hydrate'
import { NODE_NAME, NODE_PALETTE_LABEL, NODE_SCOPE } from '../constant'

declare const RED: EditorRED
const editor = defineEditor({
  data,
  rules,
  target: '#dialog-form [data-flowup-scope="' + NODE_SCOPE + '"].flowup-vue-root',
  component: App,
})

RED.nodes.registerType<SimpleNodeClientNodeProperties>(NODE_NAME, {
  category: 'function',
  color: '#a6bbcf',
  icon: 'icon.svg',
  ...editor,
  inputs: 1,
  outputs: 1,
  paletteLabel: () => NODE_PALETTE_LABEL($t),
  label() {
    return this.name || NODE_PALETTE_LABEL($t)
  },
})
