/** Move among enabled options in the active portal, including nested tree branches. */
export function focusOption(panel: HTMLElement, down: boolean) {
  const options = Array.from(
    panel.querySelectorAll<HTMLButtonElement>(
      'button[role=option]:enabled,button[role=treeitem]:enabled',
    ),
  )
  if (!options.length) return
  const current = options.findIndex(option => option === panel.ownerDocument.activeElement)
  const start = down ? 0 : options.length - 1
  const next = current < 0 ? start : (current + (down ? 1 : -1) + options.length) % options.length
  options[next].focus()
}
