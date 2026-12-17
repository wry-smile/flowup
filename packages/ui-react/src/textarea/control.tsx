import { clearArea, areaField } from '../browser/input-styles'
import { Icon } from '../icons'
import type { ComponentPropsWithoutRef } from 'react'
import type { TextInputProps } from '../core/text'
import { useValue } from '../shared/value'
export type TextareaProps = TextInputProps &
  Omit<ComponentPropsWithoutRef<'textarea'>, keyof TextInputProps>
export function Textarea(props: TextareaProps) {
  const [value, change] = useValue(props, '')
  const {
    value: external,
    defaultValue,
    onChange,
    status,
    clearable,
    clearLabel,
    onClear,
    description,
    className,
    ...attrs
  } = props
  return (
    <div className={`group relative ${props.className ?? ''}`}>
      <textarea
        {...attrs}
        value={value}
        onInput={props.onInput}
        onChange={event => {
          change(event.currentTarget.value)
        }}
        data-fui-status={props.status}
        className={areaField(props.status)}
      />
      {props.clearable && value !== '' && !props.disabled && !props.readOnly && (
        <button
          type="button"
          aria-label={props.clearLabel ?? 'Clear value'}
          onClick={() => {
            change('')
            props.onClear?.()
          }}
          className={clearArea}
        >
          <Icon name="close" className="size-3.5" />
        </button>
      )}
      {props.description && (
        <div className="mt-1 text-[12px] text-(--fui-text-subtle)">{props.description}</div>
      )}
    </div>
  )
}
