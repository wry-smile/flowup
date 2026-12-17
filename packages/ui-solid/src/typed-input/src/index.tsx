import { typePicker, typeField, typeEdit } from '../../browser/editor-styles'
import { typeOptions, formatJson, convertValue } from '../../core/typed-input'
import { Match, Switch, createSignal } from 'solid-js'

import { InputNumber } from '../../input-number'
import { Select } from '../../select'
import { TextInput } from '../../input'
import { Icon } from '../../icons'
import type { TypedInputProps, TypedInputType, TypedInputValue } from './types'

declare const RED: import('node-red').EditorRED

function typeIcon(icon: unknown, className = 'size-4') {
  if (String(icon).startsWith('fa ')) {
    return <i class={`${String(icon)} ${className} shrink-0`} aria-hidden="true" />
  }
  return (
    <img
      src={`red/images/typedInput/${String(icon)}.svg`}
      alt=""
      aria-hidden="true"
      class={`${className} shrink-0 object-contain`}
    />
  )
}

export function TypedInput(props: TypedInputProps) {
  const [localType, setLocalType] = createSignal<TypedInputType>(props.defaultType ?? 'str')
  const [localValue, setLocalValue] = createSignal<TypedInputValue>(props.defaultValue ?? '')
  const type = () => ('type' in props ? (props.type ?? 'str') : localType())
  const value = () => ('value' in props ? (props.value ?? '') : localValue())
  const options = () => {
    const allowed = props.types
    return allowed ? typeOptions.filter(option => allowed.includes(option.value)) : typeOptions
  }

  function update(nextValue: TypedInputValue, nextType = type()) {
    setLocalValue(nextValue)
    props.onChange?.(nextValue, nextType)
  }

  function changeType(nextType: TypedInputType) {
    setLocalType(nextType)
    update(convertValue(value(), nextType), nextType)
  }

  function editJson() {
    RED.editor.editJSON({
      value: formatJson(String(value() ?? ''), 4),
      complete: editedValue => {
        update(formatJson(String(editedValue ?? '')))
      },
    })
  }

  function editExpression() {
    const editor = RED.editor as typeof RED.editor & {
      editExpression: (options: {
        value: string
        focus: boolean
        complete: (value: string) => void
      }) => void
    }
    editor.editExpression({
      value: String(value() ?? '').replace(/\t/g, '\n'),
      focus: true,
      complete: expression => update(expression.replace(/\n/g, '\t')),
    })
  }

  return (
    <div class="flex w-full min-w-0 items-stretch gap-0" data-fui-status={props.status}>
      <div class={typePicker}>
        <Select
          options={options()}
          value={type()}
          disabled={props.disabled}
          status={props.status}
          popupMinWidth={220}
          renderValue={option =>
            option.icon ? (
              typeIcon(option.icon)
            ) : (
              <span class="text-[10px] font-medium text-(--fui-text-muted)">
                {String(option.prefix ?? '')}
              </span>
            )
          }
          renderOption={option => (
            <span class="flex items-center gap-2">
              {option.icon ? typeIcon(option.icon) : null}
              <span>{option.label}</span>
            </span>
          )}
          onChange={next => next !== null && changeType(next)}
        />
      </div>
      <div class={typeField}>
        <Switch>
          <Match when={type() === 'num'}>
            <InputNumber
              value={convertValue(value(), 'num')}
              disabled={props.disabled}
              status={props.status}
              onChange={next => update(next)}
            />
          </Match>
          <Match when={type() === 'date'}>
            <Select
              options={[
                { value: '', label: 'milliseconds since epoch' },
                { value: 'iso', label: 'YYYY-MM-DDTHH:mm:ss.sssZ' },
                { value: 'object', label: 'JavaScript Date Object' },
              ]}
              value={String(value() ?? '')}
              disabled={props.disabled}
              status={props.status}
              onChange={next => update(next ?? '')}
            />
          </Match>
          <Match when={type() === 'bool'}>
            <Select
              options={[
                { value: true, label: 'True' },
                { value: false, label: 'False' },
              ]}
              value={convertValue(value(), 'bool')}
              disabled={props.disabled}
              status={props.status}
              onChange={next => update(Boolean(next))}
            />
          </Match>
          <Match when={type() === 'json'}>
            <>
              <TextInput
                value={String(value() ?? '')}
                placeholder={props.placeholder ?? 'Enter JSON...'}
                disabled={props.disabled}
                status={props.status}
                class="[&>input]:pr-10"
                onChange={next => update(next)}
              />
              <button
                type="button"
                aria-label="Edit JSON"
                title="Edit JSON"
                disabled={props.disabled}
                onClick={editJson}
                class={typeEdit}
              >
                <Icon name="edit" class="size-4" />
              </button>
            </>
          </Match>
          <Match when={type() === 'jsonata'}>
            <>
              <TextInput
                value={String(value() ?? '')}
                placeholder={props.placeholder ?? 'Enter a JSONata expression...'}
                disabled={props.disabled}
                status={props.status}
                class="[&>input]:pr-10"
                onChange={next => update(next)}
              />
              <button
                type="button"
                aria-label="Edit expression"
                title="Edit expression"
                disabled={props.disabled}
                onClick={editExpression}
                class={typeEdit}
              >
                <Icon name="edit" class="size-4" />
              </button>
            </>
          </Match>
          <Match
            when={type() === 'msg' || type() === 'flow' || type() === 'global' || type() === 'env'}
          >
            <TextInput
              value={String(value() ?? '')}
              placeholder={props.placeholder ?? 'Property name'}
              disabled={props.disabled}
              status={props.status}
              onChange={next => update(next)}
            />
          </Match>
          <Match when={true}>
            <TextInput
              value={String(value() ?? '')}
              placeholder={props.placeholder ?? 'Enter a value'}
              disabled={props.disabled}
              status={props.status}
              onChange={next => update(next)}
            />
          </Match>
        </Switch>
      </div>
    </div>
  )
}
