import {
  collapseRoot,
  collapseHeader,
  collapseExtra,
  collapseBody,
} from '../../browser/action-styles'
import { createSignal, Show } from 'solid-js'

import type { CollapseProps } from './types'
import { Icon } from '../../icons'
export function Collapse(props: CollapseProps) {
  const [expanded, setExpanded] = createSignal(props.open ?? props.defaultOpen ?? false)
  const isOpen = () => props.open ?? expanded()
  const toggle = () => {
    const next = !isOpen()
    setExpanded(next)
    props.onToggle?.(next)
  }
  return (
    <section class={`${collapseRoot} ${props.class ?? ''}`}>
      <button
        type="button"
        aria-expanded={isOpen() ? 'true' : 'false'}
        onClick={toggle}
        class={collapseHeader}
      >
        <Icon
          name="chevron-right"
          class={`mr-1 size-4 transition-transform ${isOpen() ? 'rotate-90' : ''}`}
        />
        {props.title}
        <span class={collapseExtra}>{props.extra}</span>
      </button>
      <Show when={isOpen()}>
        <div class={collapseBody}>{props.children}</div>
      </Show>
    </section>
  )
}
