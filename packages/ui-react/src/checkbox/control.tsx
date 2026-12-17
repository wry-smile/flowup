import { checkboxMark } from '../browser/choice-styles'
import { useChecked } from '../shared/value'

import type { CheckboxProps } from '../core/control'
import { Icon } from '../icons'

export function Checkbox(props: CheckboxProps) {
  const [checked, change] = useChecked(props)
  return (
    <label
      className={`flex min-h-[28px] w-fit items-center text-[13px] ${props.disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={props.disabled}
        onChange={event => change(event.currentTarget.checked)}
        className="peer sr-only"
      />
      <span
        data-fui-control="checkbox"
        data-fui-status={props.disabled ? undefined : props.status}
        className={checkboxMark}
      >
        {checked && <Icon name="check" className="size-[11px] text-white" />}
      </span>
      {props.label}
    </label>
  )
}
