import { switchTrack } from '../browser/choice-styles'
import { useChecked } from '../shared/value'

import type { SwitchProps } from '../core/control'

export function Switch(props: SwitchProps) {
  const [checked, change] = useChecked(props)
  return (
    <label
      className={`flex w-fit items-center ${props.disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'}`}
    >
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={props.disabled}
        onChange={event => change(event.currentTarget.checked)}
        className="peer sr-only"
      />
      <span
        data-fui-control="switch"
        data-fui-status={props.disabled ? undefined : props.status}
        className={switchTrack(props.disabled)}
      />
      <span className="ml-2 text-[13px]">{props.label}</span>
    </label>
  )
}
