import { radioMark } from '../browser/choice-styles'
import { useValue } from '../shared/value'

import type { OptionValue } from '../core/option'
import type { RadioGroupProps } from '../core/radio-group'

export function RadioGroup(props: RadioGroupProps) {
  const [selected, change] = useValue<OptionValue | null>(props, null)
  return (
    <div role="radiogroup" className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {props.options.map(option => {
        const value = option.value ?? option.label
        const checked = selected === value
        return (
          <label
            key={typeof value + String(value)}
            className={`flex items-center text-[13px] ${option.disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'}`}
          >
            <input
              name={props.name}
              type="radio"
              value={String(value)}
              checked={checked}
              disabled={props.disabled || option.disabled}
              onChange={() => {
                change(value)
              }}
              className="peer sr-only"
            />
            <span
              data-fui-control="radio"
              data-fui-status={option.disabled ? undefined : props.status}
              className={radioMark}
            >
              <span
                className={`size-[8px] rounded-full bg-(--fui-text-muted) ${checked && !option.disabled ? '' : 'hidden'}`}
              />
            </span>
            {option.label}
          </label>
        )
      })}
    </div>
  )
}
