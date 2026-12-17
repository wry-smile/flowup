import { NODE_I18N_ROOT, NODE_NAME, NODE_SCOPE, NODE_PALETTE_LABEL } from '../constant'
import { createClientI18n } from '@wry-smile/flowup/client'
import { createRoot, type Root } from 'react-dom/client'
import type { EditorNodeProperties } from 'node-red'
import { defaults, type Settings } from '../model'
import { ComponentShowcase } from '@flowup-internal/ui-react/showcase'
import 'virtual:uno.css'

const $t = createClientI18n(RED, NODE_I18N_ROOT)

interface Properties extends EditorNodeProperties {
  settings: Settings
}
let session: { root: Root; draft: Settings } | undefined
function close() {
  session?.root.unmount()
  session = undefined
}
RED.nodes.registerType<Properties>(NODE_NAME, {
  category: 'function',
  color: '#9dd9d1',
  icon: 'icon.svg',
  inputs: 1,
  outputs: 1,
  defaults: { settings: { value: defaults } },
  paletteLabel: () => NODE_PALETTE_LABEL($t),
  label() {
    return this.settings?.name || NODE_PALETTE_LABEL($t)
  },
  oneditprepare() {
    close()
    const target = document.querySelector(
      `#dialog-form [data-flowup-scope="${NODE_SCOPE}"].react-showcase-root`,
    )
    if (!target) throw new Error('Missing React Showcase root')
    const editor = { root: createRoot(target), draft: { ...defaults, ...this.settings } }
    session = editor
    editor.root.render(
      <ComponentShowcase
        embedded
        initial={editor.draft}
        onChange={draft => {
          editor.draft = draft
        }}
      />,
    )
  },
  oneditsave() {
    if (session) this.settings = session.draft
    close()
  },
  oneditcancel: close,
})
