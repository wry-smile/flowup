import { segmentedGroup, segmentButton } from '../browser/choice-styles'
import { useValue } from '../shared/value'

import type { OptionValue } from '../core/option'
import type { SegmentedProps, SegmentedOption } from '../core/segmented'

const optionValue = (option: string | SegmentedOption): OptionValue =>
  typeof option === 'string' ? option : option.value
const optionLabel = (option: string | SegmentedOption) =>
  typeof option === 'string' ? option : option.label

export function Segmented(props: SegmentedProps) {
  const [selected, change] = useValue<OptionValue | null>(props, null)
  return (
    <div role="group" data-fui-status={props.status} className={segmentedGroup}>
      {props.options.map((option, index) => {
        const value = optionValue(option)
        const disabled = typeof option === 'string' ? false : !!option.disabled
        const active = selected === value
        return (
          <button
            key={typeof value + String(value)}
            type="button"
            aria-pressed={active ? 'true' : 'false'}
            disabled={props.disabled || disabled}
            onClick={() => {
              change(value)
            }}
            className={segmentButton(active, index < props.options.length - 1)}
          >
            {optionLabel(option)}
          </button>
        )
      })}
    </div>
  )
}
