import { filterOptions, type SelectOption } from '../core/option'
import type { SearchSelectProps } from '../core/select'
import { Popup, Options, type OptionView } from './popup'
import { useValue } from './value'
export function Single<O extends SelectOption>(
  props: SearchSelectProps<O> & OptionView<O> & { search?: boolean },
) {
  const [value, change] = useValue<O['value'] | null>(props, null)
  const current = props.options.find(o => o.value === value)
  return (
    <Popup
      {...props}
      label={current && props.renderValue ? props.renderValue(current) : current?.label}
      clear={
        props.clearable && value !== null
          ? () => {
              change(null)
              props.onClear?.()
            }
          : undefined
      }
    >
      {(query, close) => (
        <Options
          {...props}
          plain={!props.search}
          options={props.search ? filterOptions(props.options, query) : props.options}
          isSelected={o => o.value === value}
          choose={o => {
            change(o.value)
            props.onSelect?.(o)
            close()
          }}
        />
      )}
    </Popup>
  )
}
