import { clearArea, areaField } from '../../browser/input-styles'
import { omit } from 'solid-js'
import { createValue } from '../../shared/value'
import type { TextareaProps } from './types'
import { Icon } from '../../icons'

export function Textarea(props: TextareaProps) {
  const textareaProps = omit(
    props,
    'status',
    'class',
    'clearable',
    'clearLabel',
    'description',
    'onClear',
    'onInput',
    'onChange',
    'value',
    'defaultValue',
  )
  const [value, change] = createValue(props, '')
  let textarea!: HTMLTextAreaElement
  function clear() {
    if (props.disabled) return
    textarea.value = ''
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    props.onClear?.()
  }

  return (
    <div class={`group relative ${props.class ?? ''}`}>
      <textarea
        ref={element => (textarea = element)}
        {...textareaProps}
        value={value()}
        onInput={event => {
          change(event.currentTarget.value)
          props.onInput?.(event)
        }}
        data-fui-status={props.status}
        class={areaField(props.status)}
      />
      {props.clearable && value() !== '' && !props.disabled && (
        <button
          type="button"
          aria-label={props.clearLabel ?? 'Clear value'}
          onClick={clear}
          class={clearArea}
        >
          <Icon name="close" class="size-3.5" />
        </button>
      )}
      {props.description && (
        <div class="mt-1 text-[12px] text-(--fui-text-subtle)">{props.description}</div>
      )}
    </div>
  )
}
