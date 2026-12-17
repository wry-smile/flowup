import { tabList, tabButton, tabPanel } from '../../browser/action-styles'
import { createSignal, For, Show } from 'solid-js'

import type { TabsProps } from './types'
export function Tabs(props: TabsProps) {
  const [active, setActive] = createSignal(
    props.value ?? props.defaultValue ?? props.items[0]?.id ?? '',
  )
  const current = () => props.value ?? active()
  return (
    <div class={`w-full ${props.class ?? ''}`}>
      <div role="tablist" class={tabList}>
        <For each={props.items}>
          {item => (
            <button
              type="button"
              role="tab"
              aria-selected={current() === item.id ? 'true' : 'false'}
              onClick={() => {
                setActive(item.id)
                props.onChange?.(item.id)
              }}
              class={`${tabButton} ${current() === item.id ? 'z-1 border-b-2 border-(--fui-border) border-b-white bg-(--fui-surface) font-semibold text-(--fui-accent)' : 'border-transparent text-(--fui-text-muted) hover:border-(--fui-border-soft) hover:bg-(--fui-surface-soft) hover:text-(--fui-text)'}`}
            >
              {item.label}
            </button>
          )}
        </For>
      </div>
      <For each={props.items}>
        {item => (
          <Show when={current() === item.id}>
            <div role="tabpanel" class={tabPanel}>
              {item.content}
            </div>
          </Show>
        )}
      </For>
    </div>
  )
}
