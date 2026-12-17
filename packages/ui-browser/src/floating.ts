import {
  autoUpdate,
  computePosition,
  flip,
  offset,
  shift,
  size,
  type Placement,
} from '@floating-ui/dom'

export function autoPositionPopup(
  reference: HTMLElement,
  floating: HTMLElement,
  options: { placement?: Placement; matchWidth?: boolean; minWidth?: number } = {},
): () => void {
  const placement = options.placement ?? 'bottom-start'

  const update = () => {
    void computePosition(reference, floating, {
      placement,
      strategy: 'fixed',
      middleware: [
        offset(4),
        flip({ padding: 8 }),
        shift({ padding: 8 }),
        size({
          padding: 8,
          apply({ availableHeight, availableWidth, elements, rects }) {
            const width = Math.min(
              availableWidth,
              options.matchWidth
                ? rects.reference.width
                : Math.max(rects.reference.width, options.minWidth ?? 0),
            )
            Object.assign(elements.floating.style, {
              width: `${width}px`,
              maxWidth: `${availableWidth}px`,
              maxHeight: `${availableHeight}px`,
            })
          },
        }),
      ],
    }).then(({ x, y, strategy }) => {
      if (!reference.isConnected || !floating.isConnected) return
      Object.assign(floating.style, {
        position: strategy,
        left: `${x}px`,
        top: `${y}px`,
        opacity: '',
        pointerEvents: '',
      })
    })
  }

  // Keep the search input focusable while Floating UI computes the first position.
  floating.style.opacity = '0'
  floating.style.pointerEvents = 'none'
  return autoUpdate(reference, floating, update)
}
