import { groupPrefix, groupSuffix, groupField } from '../browser/input-styles'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import type { ControlStatus, ValueProps } from '../core/control'
import { useValue } from '../shared/value'
export type InputGroupProps = ValueProps<string> &
  Omit<ComponentPropsWithoutRef<'input'>, keyof ValueProps<string> | 'prefix'> & {
    prefix?: ReactNode
    suffix?: ReactNode
    status?: ControlStatus
  }
export function InputGroup(props: InputGroupProps) {
  const [value, change] = useValue(props, '')
  const {
    value: external,
    defaultValue,
    onChange,
    status,
    prefix,
    suffix,
    className,
    ...attrs
  } = props
  return (
    <div className={`flex ${props.className ?? ''}`}>
      {props.prefix != null && <span className={groupPrefix}>{props.prefix}</span>}
      <input
        {...attrs}
        value={value}
        onInput={props.onInput}
        onChange={event => {
          change(event.currentTarget.value)
        }}
        data-fui-status={props.status}
        className={groupField(props.status, props.prefix != null)}
      />
      {props.suffix != null && <span className={groupSuffix}>{props.suffix}</span>}
    </div>
  )
}
