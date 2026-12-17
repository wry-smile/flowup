import { optionClass, treeExpander } from '../browser/select-styles'
import { Icon } from '../icons'
import { useState, type ReactNode } from 'react'
import type { OptionValue } from '../core/option'
import {
  findPathByValue,
  treeHasMatch,
  type TreeSelectProps as Base,
  type TreeOption,
} from '../core/tree'
import { Popup, type PopupView } from '../shared/popup'
import { useValue } from '../shared/value'
export type TreeSelectProps<T extends OptionValue = OptionValue> = Base<T> &
  PopupView & {
    renderOption?: (option: TreeOption<T>, selected: boolean, path: string) => ReactNode
  }
function Branches<T extends OptionValue>(
  props: TreeSelectProps<T> & {
    query: string
    parent: string
    depth: number
    selected: T | null
    choose: (o: TreeOption<T>) => void
  },
) {
  const [expanded, setExpanded] = useState(() =>
    props.options
      .filter(o => o.expanded || findPathByValue(o.children ?? [], props.selected) !== undefined)
      .map(o => o.value),
  )
  const options = props.options.filter(o => treeHasMatch(o, props.parent, props.query))
  if (!options.length) return <div role="status">{props.emptyLabel ?? 'No options'}</div>
  return (
    <div
      role={props.depth ? 'group' : 'tree'}
      className={
        props.depth ? undefined : 'fui-scrollbar max-h-[280px] overflow-y-auto py-1 text-[13px]'
      }
    >
      {options.map(o => {
        const path = props.parent ? props.parent + ' / ' + o.label : o.label
        const branch = !!o.children?.length
        const open = branch && (!!props.query || expanded.includes(o.value))
        const selected = props.selected === o.value
        function toggle() {
          setExpanded(old =>
            open
              ? old.filter(v => v !== o.value)
              : props.expandMode === 'accordion'
                ? [o.value]
                : [...old, o.value],
          )
        }
        return (
          <div key={typeof o.value + String(o.value)}>
            {branch && props.allowBranchSelection === false ? (
              <button
                type="button"
                role="treeitem"
                disabled={o.disabled}
                aria-expanded={open}
                onClick={toggle}
                className="flex h-[30px] w-full items-center px-1.5 text-left hover:bg-(--fui-surface-hover)"
                style={{ paddingLeft: 6 + props.depth * 16 }}
              >
                <Icon
                  name="chevron-right"
                  className={`mr-0.5 size-4 text-(--fui-interactive) transition-transform ${open ? 'rotate-90' : ''}`}
                />
                <span className={props.depth === 0 ? 'font-medium' : ''}>{o.label}</span>
              </button>
            ) : (
              <div className="flex w-full items-stretch">
                {branch ? (
                  <button
                    type="button"
                    aria-label={`${open ? 'Collapse' : 'Expand'} ${o.label}`}
                    aria-expanded={open}
                    onClick={toggle}
                    disabled={!!props.query}
                    className={treeExpander}
                    style={{ marginLeft: 6 + props.depth * 16 }}
                  >
                    <Icon
                      name="chevron-right"
                      className={`size-4 text-(--fui-interactive) transition-transform ${open ? 'rotate-90' : ''}`}
                    />
                  </button>
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-[31px] w-8 shrink-0"
                    style={{ marginLeft: 6 + props.depth * 16 }}
                  />
                )}
                <button
                  type="button"
                  role="treeitem"
                  aria-selected={selected}
                  aria-expanded={branch ? open : undefined}
                  disabled={o.disabled}
                  className={`${optionClass} min-w-0 flex-1 ${selected ? 'bg-(--fui-surface-selected)' : ''} disabled:opacity-50`}
                  style={{ paddingLeft: 8, paddingRight: 8 }}
                  onClick={() => props.choose(o)}
                >
                  {props.renderOption ? (
                    props.renderOption(o, selected, path)
                  ) : (
                    <>
                      <span className="flex-1">{o.label}</span>
                      {selected && (
                        <Icon name="check" className="size-3.5 text-(--fui-text-muted)" />
                      )}
                    </>
                  )}
                </button>
              </div>
            )}
            {open && (
              <Branches {...props} options={o.children!} parent={path} depth={props.depth + 1} />
            )}
          </div>
        )
      })}
    </div>
  )
}
export function TreeSelect<T extends OptionValue>(props: TreeSelectProps<T>) {
  const [value, change] = useValue<T | null>(props, null)
  return (
    <Popup
      {...props}
      tree
      search
      searchPlaceholder={props.filterPlaceholder}
      label={findPathByValue(props.options, value)}
      clear={
        props.clearable && value !== null
          ? () => {
              change(null)
              props.onClear?.()
            }
          : undefined
      }
    >
      {(query, close) =>
        props.loading ? (
          <div role="status">{props.loadingLabel ?? 'Loading…'}</div>
        ) : (
          <Branches
            {...props}
            parent=""
            depth={0}
            selected={value}
            query={query.toLowerCase().trim()}
            choose={o => {
              change(o.value)
              props.onSelect?.(o)
              close()
            }}
          />
        )
      }
    </Popup>
  )
}
