import { collapseRoot, collapseHeader, collapseExtra, collapseBody } from '../browser/action-styles'
import { useState } from 'react'

import type { CollapseProps } from './types'
import { Icon } from '../icons'
export function Collapse(props: CollapseProps) {
  const [expanded, setExpanded] = useState(props.open ?? props.defaultOpen ?? false)
  const isOpen = () => props.open ?? expanded
  const toggle = () => {
    const next = !isOpen()
    setExpanded(next)
    props.onToggle?.(next)
  }
  return (
    <section className={`${collapseRoot} ${props.className ?? ''}`}>
      <button
        type="button"
        aria-expanded={isOpen() ? 'true' : 'false'}
        onClick={toggle}
        className={collapseHeader}
      >
        <Icon
          name="chevron-right"
          className={`mr-1 size-4 transition-transform ${isOpen() ? 'rotate-90' : ''}`}
        />
        {props.title}
        <span className={collapseExtra}>{props.extra}</span>
      </button>
      {isOpen() && <div className={collapseBody}>{props.children}</div>}
    </section>
  )
}
