import { segmentedGroup, segmentButton } from '../../browser/choice-styles'
import { createValue } from '../../shared/value'
import { For } from 'solid-js'

import type { OptionValue } from '../../core/option'
import type { SegmentedProps, SegmentedOption } from './types'

const optionValue = (option: string | SegmentedOption): OptionValue =>
  typeof option === 'string' ? option : option.value
const optionLabel = (option: string | SegmentedOption) =>
  typeof option === 'string' ? option : option.label

export function Segmented(props: SegmentedProps) {
  const [selected, change] = createValue<OptionValue | null>(props, null)
  return (
    <div role="group" data-fui-status={props.status} class={segmentedGroup}>
      <For each={props.options}>
        {(option, index) => {
          const value = () => optionValue(option)
          const disabled = () => (typeof option === 'string' ? false : !!option.disabled)
          const active = () => selected() === value()
          return (
            <button
              type="button"
              aria-pressed={active() ? 'true' : 'false'}
              disabled={props.disabled || disabled()}
              onClick={() => {
                change(value())
              }}
              class={segmentButton(active(), index() < props.options.length - 1)}
            >
              {optionLabel(option)}
            </button>
          )
        }}
      </For>
    </div>
  )
}
