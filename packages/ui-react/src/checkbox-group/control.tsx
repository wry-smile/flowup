import { checkboxMark } from '../browser/choice-styles'
import { toggleValue as toggleSelection } from '../core/option'
import { useValue } from '../shared/value'

import type { OptionValue } from '../core/option'
import type { CheckboxGroupProps } from '../core/checkbox-group'
import { Icon } from '../icons'

export function CheckboxGroup(props: CheckboxGroupProps) {
  const [selected, change] = useValue<OptionValue[]>(props, [])
  function toggle(value: OptionValue) {
    change(toggleSelection(selected, value))
  }

  return (
    <div role="group" className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {props.options.map(option => {
        const value = option.value ?? option.label
        const checked = selected.includes(value)
        return (
          <label
            key={typeof value + String(value)}
            className={`flex items-center text-[13px] ${option.disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'}`}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={props.disabled || option.disabled}
              onChange={() => toggle(value)}
              className="peer sr-only"
            />
            <span
              data-fui-control="checkbox"
              data-fui-status={option.disabled ? undefined : props.status}
              className={checkboxMark}
            >
              {checked && <Icon name="check" className="size-[11px] text-white" />}
            </span>
            {option.label}
          </label>
        )
      })}
    </div>
  )
}
