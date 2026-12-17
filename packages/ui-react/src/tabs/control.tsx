import { tabList, tabButton, tabPanel } from '../browser/action-styles'
import { useState } from 'react'

import type { TabsProps } from './types'
export function Tabs(props: TabsProps) {
  const [active, setActive] = useState(
    props.value ?? props.defaultValue ?? props.items[0]?.id ?? '',
  )
  const current = () => props.value ?? active
  return (
    <div className={`w-full ${props.className ?? ''}`}>
      <div role="tablist" className={tabList}>
        {props.items.map(item => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={current() === item.id ? 'true' : 'false'}
            onClick={() => {
              setActive(item.id)
              props.onChange?.(item.id)
            }}
            className={`${tabButton} ${current() === item.id ? 'z-1 border-b-2 border-(--fui-border) border-b-white bg-(--fui-surface) font-semibold text-(--fui-accent)' : 'border-transparent text-(--fui-text-muted) hover:border-(--fui-border-soft) hover:bg-(--fui-surface-soft) hover:text-(--fui-text)'}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {props.items.map(item =>
        current() === item.id ? (
          <div key={item.id} role="tabpanel" className={tabPanel}>
            {item.content}
          </div>
        ) : null,
      )}
    </div>
  )
}
