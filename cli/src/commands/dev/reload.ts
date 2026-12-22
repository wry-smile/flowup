import type { DevOptions } from './preview'
type Revision = {
  revision: string
  reload: NonNullable<DevOptions['reload']>
  restoreEditor: boolean
}
type EditorNode = { id: string; z: string; type: string }
type Notice = { close(): void }
type DrawerState = EditorNode & {
  revision: string
  expires: number
  hash: string
  scroll: number[]
}
interface Editor {
  editor: { getEditStack(): EditorNode[]; edit(node: EditorNode): void }
  nodes: { node(id: string): EditorNode | undefined }
  comms: { subscribe(topic: string, handler: (topic: string, next: Revision) => void): void }
  events: { on(event: string, handler: () => void): void }
  notify(
    message: string,
    options: { type: string; fixed: boolean; buttons: { text: string; click: () => void }[] },
  ): Notice
}

// The compiled function is embedded in preview.html. Keep it self-contained.
export function installReload(RED: Editor, initial: Revision) {
  const { document } = window
  const storageKey = 'flowup:drawer:' + location.pathname
  let loaded = false
  let current: Revision | undefined
  let notice: Notice | undefined
  let refreshing = false
  function drawer() {
    const form = document.querySelector('#dialog-form')
    return [form, form?.closest('.red-ui-tray-content'), form?.closest('.red-ui-tray-body')]
  }

  // Capture navigation independently of how the node manages its draft.
  function refresh() {
    try {
      sessionStorage.removeItem(storageKey)
      const node = RED.editor.getEditStack()[0]
      if (current?.restoreEditor && node?.z && RED.nodes.node(node.id) === node) {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({
            id: node.id,
            type: node.type,
            z: node.z,
            hash: location.hash,
            scroll: drawer().map(element => element?.scrollTop ?? 0),
            revision: current.revision,
            expires: Date.now() + 30000,
          }),
        )
      }
    } catch (error) {
      console.warn('Flowup could not remember the drawer', error)
    }
    refreshing = true
    // Node-RED owns beforeunload for undeployed flows. If navigation is
    // cancelled, a later revision must still be able to refresh this page.
    setTimeout(() => {
      refreshing = false
    }, 1000)
    location.reload()
  }

  function update() {
    if (!loaded || !current || refreshing || current.revision === initial.revision) return
    notice?.close()
    if (!current.reload) return
    if (current.reload === 'auto') return refresh()
    notice = RED.notify('Flowup updated. Reload to use the new build.', {
      type: 'info',
      fixed: true,
      buttons: [
        { text: 'Later', click: () => notice?.close() },
        { text: 'Reload', click: refresh },
      ],
    })
  }

  RED.comms.subscribe('flowup/dev/ready', (_, next) => {
    if (!next?.revision || next.revision === current?.revision) return
    current = next
    update()
  })

  RED.events.on('flows:loaded', async () => {
    if (loaded) return
    loaded = true
    update()
    if (refreshing) return
    try {
      const state = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') as DrawerState | null
      sessionStorage.removeItem(storageKey)
      if (
        !initial.restoreEditor ||
        state?.revision !== initial.revision ||
        state.expires < Date.now() ||
        state.hash !== location.hash ||
        RED.editor.getEditStack().length
      )
        return
      const node = RED.nodes.node(state.id)
      if (!node || node.type !== state.type || node.z !== state.z) return
      await new Promise(resolve => requestAnimationFrame(resolve))
      if (refreshing || RED.editor.getEditStack().length || state.hash !== location.hash) return
      RED.editor.edit(node)
      const { scroll } = state
      const deadline = Date.now() + 1500
      let interrupted = false
      const stop = () => {
        interrupted = true
      }
      const controller = new AbortController()
      for (const event of ['wheel', 'pointerdown', 'keydown', 'touchstart']) {
        document.addEventListener(event, stop, { capture: true, signal: controller.signal })
      }
      function restore() {
        if (interrupted || RED.editor.getEditStack()[0] !== node || Date.now() >= deadline) {
          controller.abort()
          return
        }
        const elements = drawer()
        elements.forEach((element, index) => {
          if (element && scroll[index]) element.scrollTop = scroll[index]
        })
        if (elements.every((element, index) => element?.scrollTop === scroll[index])) {
          controller.abort()
          return
        }
        requestAnimationFrame(restore)
      }
      requestAnimationFrame(restore)
    } catch (error) {
      console.warn('Flowup could not restore the drawer', error)
    }
  })
}
