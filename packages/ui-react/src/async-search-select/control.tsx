import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { SelectOption } from '../core/option'
import type { AsyncSearchSelectProps as Base } from '../core/select'
import { Popup, Options, type OptionView } from '../shared/popup'
import { useValue } from '../shared/value'
export type AsyncSearchSelectProps<O extends SelectOption = SelectOption> = Base<O, AbortSignal> &
  OptionView<O>
function Results<O extends SelectOption>(
  props: AsyncSearchSelectProps<O> & {
    query: string
    selected: O['value'] | null
    choose: (item: O) => void
    onBusy: (busy: boolean) => void
  },
) {
  const [options, setOptions] = useState<readonly O[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [retry, setRetry] = useState(0)
  const load = useRef(props.loadOptions)
  useLayoutEffect(() => {
    load.current = props.loadOptions
  })
  const { query, debounceMs } = props
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setStatus('loading')
    async function run() {
      try {
        const result = await load.current(query, signal)
        if (!signal.aborted) {
          setOptions(result)
          setStatus('ready')
        }
      } catch {
        if (!signal.aborted) setStatus('error')
      }
    }
    const timer = setTimeout(run, query ? (debounceMs ?? 250) : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, debounceMs, retry])
  const { onBusy } = props
  useLayoutEffect(() => {
    onBusy(status === 'loading')
    return () => onBusy(false)
  }, [status, onBusy])
  if (status === 'error')
    return (
      <div className="px-3 py-4 text-center">
        <p role="alert" className="mb-2 text-[12px] text-(--fui-danger)">
          {props.errorLabel ?? 'Could not load options'}
        </p>
        <button
          className="rounded-[2px] border border-(--fui-border) px-2.5 py-1 text-[12px] hover:bg-(--fui-surface-muted)"
          type="button"
          onClick={() => setRetry(v => v + 1)}
        >
          {props.retryLabel ?? 'Try again'}
        </button>
      </div>
    )
  return (
    <Options
      {...props}
      options={options}
      loading={status === 'loading'}
      isSelected={o => o.value === props.selected}
    />
  )
}
export function AsyncSearchSelect<O extends SelectOption>(props: AsyncSearchSelectProps<O>) {
  const [value, change] = useValue<O['value'] | null>(props, null)
  const [busy, setBusy] = useState(false)
  const [choice, setChoice] = useState<O>()
  const label =
    choice && choice.value === value
      ? props.renderValue
        ? props.renderValue(choice)
        : choice.label
      : value === null
        ? undefined
        : (props.valueLabel ?? String(value))
  return (
    <Popup
      {...props}
      search
      loading={busy}
      label={label}
      clear={
        props.clearable && value !== null
          ? () => {
              setChoice(undefined)
              change(null)
              props.onClear?.()
            }
          : undefined
      }
    >
      {(query, close) => (
        <Results
          {...props}
          query={query}
          onBusy={setBusy}
          selected={value}
          choose={o => {
            setChoice(o)
            change(o.value)
            props.onSelect?.(o)
            close()
          }}
        />
      )}
    </Popup>
  )
}
