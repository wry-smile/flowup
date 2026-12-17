import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { mountOverlay } from '../browser/overlay'

export function useOverlay(
  open: boolean,
  anchor: RefObject<HTMLElement | null>,
  close: () => void,
  mountTo?: string | HTMLElement,
  modal = false,
) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  const latest = useRef(close)
  useLayoutEffect(() => {
    latest.current = close
  })
  useLayoutEffect(() => {
    if (!open || !anchor.current) {
      setHost(null)
      return
    }
    const layer = mountOverlay(anchor.current, () => latest.current(), mountTo, modal)
    setHost(layer.host)
    return layer.dispose
  }, [open, anchor, mountTo, modal])
  return open ? host : null
}
