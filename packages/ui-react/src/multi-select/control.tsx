import { multiTag, removeTag, multiSummary } from '../browser/select-styles'
import { Icon } from '../icons'
import { filterOptions, toggleValue, type SelectOption } from '../core/option'
import type { MultiSelectProps as Base } from '../core/multi-select'
import { Popup, Options, type OptionView } from '../shared/popup'
import { useValue } from '../shared/value'
export type MultiSelectProps<O extends SelectOption = SelectOption> = Base<O> &
  Omit<OptionView<O>, 'renderValue'>
export function MultiSelect<O extends SelectOption>(props: MultiSelectProps<O>) {
  const [values, change] = useValue<O['value'][]>(props, [])
  const update = (next: O['value'][]) => {
    change(next)
    if (!next.length) props.onClear?.()
  }
  const label = (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
      {!values.length && (
        <span className="px-1 text-[14px] text-(--fui-text-subtle)">
          {props.placeholder ?? 'Select...'}
        </span>
      )}
      {values.map(value => {
        const text = props.options.find(o => o.value === value)?.label ?? String(value)
        return (
          <span key={typeof value + String(value)} className={multiTag}>
            <span>{text}</span>
            <button
              type="button"
              disabled={props.disabled}
              aria-label={'Remove ' + text}
              className={removeTag}
              onClick={event => {
                event.stopPropagation()
                update(toggleValue(values, value))
              }}
            >
              <Icon name="close" className="size-3" />
            </button>
          </span>
        )
      })}
    </div>
  )
  return (
    <Popup
      {...props}
      search
      multiple
      label={label}
      clear={props.clearable && values.length ? () => update([]) : undefined}
    >
      {query => (
        <>
          <div className={multiSummary}>
            <span className="text-(--fui-interactive)">
              {props.selectedCountText?.(values.length) ?? values.length + ' selected'}
            </span>
            <button
              type="button"
              onClick={() => update([])}
              className="text-(--fui-text-muted) hover:text-(--fui-accent)"
            >
              {props.clearLabel ?? 'Clear'}
            </button>
          </div>
          <Options
            {...props}
            multiple
            options={filterOptions(props.options, query)}
            isSelected={o => values.includes(o.value)}
            choose={o => update(toggleValue(values, o.value))}
          />
        </>
      )}
    </Popup>
  )
}
