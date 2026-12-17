// Independently bundled nodes share the same stack in the Node-RED editor.
const key = Symbol.for('flowup.ui.overlays')
type Stack = Layer[] & { dispose?: () => void }
type Layer = { host: HTMLElement; anchor: HTMLElement; close: () => void; modal: boolean }

function register(layer: Layer) {
  const doc = layer.anchor.ownerDocument as Document & { [key]?: Stack }
  const stack: Stack = (doc[key] ??= [])
  const previous = doc.activeElement
  const top = () => stack.at(-1)
  if (!stack.length) {
    stack.dispose = () => {
      doc.removeEventListener('keydown', handleEscape, true)
      doc.removeEventListener('pointerdown', handleOutside, true)
    }
    doc.addEventListener('keydown', handleEscape, true)
    doc.addEventListener('pointerdown', handleOutside, true)
  }
  function handleEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return
    event.preventDefault()
    event.stopPropagation()
    top()?.close()
  }
  function handleOutside(event: PointerEvent) {
    const current = top()
    if (!current || current.modal) return
    const path = event.composedPath()
    if (!path.includes(current.anchor) && !path.includes(current.host)) current.close()
  }
  layer.host.style.position = 'relative'
  layer.host.style.zIndex = String(Number(top()?.host.style.zIndex ?? 100000) + 1)
  stack.push(layer)
  if (layer.modal)
    queueMicrotask(() => {
      if (top() === layer && !layer.host.contains(doc.activeElement))
        layer.host
          .querySelector<HTMLElement>('[autofocus],button:not(:disabled),input:not(:disabled)')
          ?.focus()
    })
  return () => {
    const restore =
      top() === layer && (doc.activeElement === doc.body || layer.host.contains(doc.activeElement))
    stack.splice(stack.indexOf(layer), 1)
    if (!stack.length) {
      stack.dispose?.()
      delete doc[key]
    }
    layer.host.remove()
    if (restore && previous instanceof HTMLElement && previous.isConnected)
      previous.focus({ preventScroll: true })
  }
}

export function isTopOverlay(host: HTMLElement) {
  return (host.ownerDocument as Document & { [key]?: Stack })[key]?.at(-1)?.host === host
}

export function mountOverlay(
  source: HTMLElement,
  close: () => void,
  mountTo?: string | HTMLElement,
  modal = false,
) {
  const doc = source.ownerDocument
  const target = typeof mountTo === 'string' ? doc.querySelector(mountTo) : mountTo
  const element = doc.createElement('div')
  element.setAttribute('data-fui-root', '')
  for (const key of ['data-flowup-scope', 'data-fui-theme']) {
    const value = source.closest('[' + key + ']')?.getAttribute(key)
    if (value != null) element.setAttribute(key, value)
  }
  ;(target ?? doc.body).append(element)
  return { host: element, dispose: register({ host: element, anchor: source, close, modal }) }
}
