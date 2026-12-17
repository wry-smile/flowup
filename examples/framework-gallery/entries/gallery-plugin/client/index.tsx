import type { EditorRED } from 'node-red'
import { render } from '@solidjs/web'
import 'virtual:uno.css'
import App from './App'
import { createSolidHydrateStore } from '@wry-smile/flowup/client/solid'
import { data } from './hydrate'
import { PLUGIN_DISPLAY_NAME, PLUGIN_NAME, PLUGIN_SCOPE } from '../constant'

declare const RED: EditorRED
RED.plugins.registerPlugin(PLUGIN_NAME, {
  onadd() {
    if (RED.sidebar.containsTab(PLUGIN_NAME)) return
    const target = document.createElement('div')
    target.dataset.flowupScope = PLUGIN_SCOPE
    target.className = 'flowup-solid-root'
    RED.sidebar.addTab({
      id: PLUGIN_NAME,
      name: PLUGIN_DISPLAY_NAME,
      label: PLUGIN_DISPLAY_NAME,
      iconClass: 'fa fa-puzzle-piece',
      content: target,
    })
    const store = createSolidHydrateStore(data.defaults)
    render(
      () => (
        <data.Provider value={store}>
          <App />
        </data.Provider>
      ),
      target,
    )
  },
})
