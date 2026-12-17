import {
  treeTrigger,
  popupClass,
  optionClass,
  clearSelection,
  searchBox,
  searchInputClass,
  treeExpander,
} from '../../browser/select-styles'
import { treeHasMatch, findPathByValue, collectExpanded } from '../../core/tree'
import { createPopup } from '../../shared/popup'
import { createValue } from '../../shared/value'
import { For, Show, createSignal } from 'solid-js'
import { Portal } from '@solidjs/web'

import type { OptionValue } from '../../core/option'
import type { TreeOption, TreeSelectProps } from './types'

import { Icon } from '../../icons'

function TreeBranch<T extends OptionValue>(props: {
  option: TreeOption<T>
  parentPath: string
  query: () => string
  selectedValue: () => T | null
  expandedPaths: () => string[]
  toggleExpand: (path: string, parentPath: string, expand: boolean) => void
  onSelect: (option: TreeOption<T>) => void
  allowBranchSelection: boolean
  renderOption?: TreeSelectProps<T>['renderOption']
}) {
  const path = () =>
    props.parentPath ? `${props.parentPath} / ${props.option.label}` : props.option.label
  const selected = () => props.selectedValue() === props.option.value
  const hasChildren = () => !!props.option.children?.length
  const visible = () =>
    !props.query() || treeHasMatch(props.option, props.parentPath, props.query())
  const expanded = () => props.expandedPaths().includes(path()) || !!props.query()
  const depth = () => props.parentPath.split(' / ').filter(Boolean).length
  const optionContent = () =>
    props.renderOption ? (
      props.renderOption(props.option, selected(), path())
    ) : (
      <>
        <span class="flex-1">{props.option.label}</span>
        <Show when={selected()}>
          <Icon name="check" class="size-3.5 text-(--fui-text-muted)" />
        </Show>
      </>
    )
  return (
    <Show when={visible()}>
      <div>
        <Show
          when={hasChildren()}
          fallback={
            <div class="flex w-full items-stretch">
              <span
                aria-hidden="true"
                class="inline-flex h-[31px] w-8 shrink-0"
                style={{ 'margin-left': `${6 + depth() * 16}px` }}
              />
              <button
                type="button"
                role="treeitem"
                aria-selected={selected() ? 'true' : 'false'}
                disabled={props.option.disabled}
                onClick={() => props.onSelect(props.option)}
                class={`${optionClass} min-w-0 flex-1 ${selected() ? 'bg-(--fui-surface-selected)' : ''} disabled:opacity-50`}
                style={{ 'padding-left': '8px', 'padding-right': '8px' }}
              >
                {optionContent()}
              </button>
            </div>
          }
        >
          <Show
            when={props.allowBranchSelection}
            fallback={
              <button
                type="button"
                aria-expanded={expanded() ? 'true' : 'false'}
                onClick={() => props.toggleExpand(path(), props.parentPath, !expanded())}
                class="flex h-[30px] w-full items-center px-1.5 text-left hover:bg-(--fui-surface-hover)"
                style={{ 'padding-left': `${6 + depth() * 16}px` }}
              >
                <Icon
                  name="chevron-right"
                  class={`mr-0.5 size-4 text-(--fui-interactive) transition-transform ${expanded() ? 'rotate-90' : ''}`}
                />
                <span class={depth() === 0 ? 'font-medium' : ''}>{props.option.label}</span>
              </button>
            }
          >
            <div class="flex w-full items-stretch">
              <button
                type="button"
                aria-label={`${expanded() ? 'Collapse' : 'Expand'} ${props.option.label}`}
                aria-expanded={expanded() ? 'true' : 'false'}
                onClick={() => props.toggleExpand(path(), props.parentPath, !expanded())}
                class={treeExpander}
                style={{ 'margin-left': `${6 + depth() * 16}px` }}
              >
                <Icon
                  name="chevron-right"
                  class={`size-4 text-(--fui-interactive) transition-transform ${expanded() ? 'rotate-90' : ''}`}
                />
              </button>
              <button
                type="button"
                role="treeitem"
                aria-selected={selected() ? 'true' : 'false'}
                disabled={props.option.disabled}
                onClick={() => props.onSelect(props.option)}
                class={`${optionClass} min-w-0 flex-1 ${selected() ? 'bg-(--fui-surface-selected)' : ''} disabled:opacity-50`}
                style={{ 'padding-left': '8px', 'padding-right': '8px' }}
              >
                {optionContent()}
              </button>
            </div>
          </Show>
          <Show when={expanded()}>
            <div>
              <For each={props.option.children}>
                {child => (
                  <TreeBranch
                    option={child}
                    parentPath={path()}
                    query={props.query}
                    selectedValue={props.selectedValue}
                    expandedPaths={props.expandedPaths}
                    toggleExpand={props.toggleExpand}
                    onSelect={props.onSelect}
                    allowBranchSelection={props.allowBranchSelection}
                    renderOption={props.renderOption}
                  />
                )}
              </For>
            </div>
          </Show>
        </Show>
      </div>
    </Show>
  )
}
export function TreeSelect<T extends OptionValue>(props: TreeSelectProps<T>) {
  const [open, setOpen] = createSignal(false)
  const [query, setQuery] = createSignal('')
  let searchInput!: HTMLInputElement
  let container!: HTMLDivElement

  const [selected, change] = createValue<T | null>(props, null)
  const hasValue = () => selected() !== null
  const selectedPath = (): string => {
    return findPathByValue(props.options, selected()) ?? ''
  }
  const [expandedPaths, setExpandedPaths] = createSignal(
    collectExpanded(props.options, selectedPath()),
  )

  const {
    host: portalHost,
    setElement: setPopupElement,
    navigate,
  } = createPopup(
    open,
    () => container,
    () => setOpen(false),
    props,
  )
  function toggleExpand(path: string, parentPath: string, expand: boolean) {
    setExpandedPaths(current => {
      const next = current.filter(item => item !== path)
      if (!expand) return next
      if (props.expandMode === 'accordion') {
        const sameLevel = next.filter(item => {
          const parts = item.split(' / ')
          const itemParent = parts.length > 1 ? parts.slice(0, -1).join(' / ') : ''
          return itemParent !== parentPath
        })
        return [...sameLevel, path]
      }
      return [...next, path]
    })
  }
  function choose(option: TreeOption<T>) {
    if (props.disabled || option.disabled) return
    change(option.value)
    props.onSelect?.(option)
    setOpen(false)
    setQuery('')
  }

  function clear(event: MouseEvent) {
    event.stopPropagation()
    change(null)
    props.onClear?.()
    setQuery('')
    setOpen(false)
  }
  return (
    <div ref={element => (container = element)} id={props.id} class="group relative w-full">
      <button
        type="button"
        onKeyDown={navigate}
        aria-haspopup="tree"
        data-fui-status={props.status}
        aria-expanded={open() ? 'true' : 'false'}
        aria-busy={props.loading ? 'true' : 'false'}
        disabled={props.disabled}
        onClick={() => {
          const next = !open()
          setOpen(next)
          if (next) {
            setExpandedPaths(collectExpanded(props.options, selectedPath()))
            setQuery('')
            queueMicrotask(() => searchInput?.focus())
          }
        }}
        class={treeTrigger}
      >
        <span class="min-w-0 flex-1 truncate text-left">
          <span class={selectedPath() ? '' : 'text-(--fui-text-subtle)'}>
            {selectedPath() || props.placeholder || 'Select...'}
          </span>
        </span>
        <Show
          when={props.loading}
          fallback={<Icon name="chevron-down" class="size-4 shrink-0 text-(--fui-interactive)" />}
        >
          <Icon name="spinner" class="size-4 shrink-0 animate-spin text-(--fui-interactive)" />
        </Show>
      </button>
      <Show when={props.clearable && hasValue() && !props.loading && !props.disabled}>
        <button
          type="button"
          aria-label={props.clearLabel ?? 'Clear selection'}
          onClick={clear}
          class={clearSelection}
        >
          <Icon name="close" class="size-3.5" />
        </button>
      </Show>
      <Show when={open() && portalHost()}>
        <Portal mount={portalHost()!}>
          <div ref={element => setPopupElement(element)} onKeyDown={navigate} class={popupClass}>
            <div class="border-b border-(--fui-border-soft) p-1.5">
              <div class={searchBox}>
                <Icon name="search" class="mr-1.5 size-3.5 shrink-0 text-(--fui-text-subtle)" />
                <input
                  ref={element => (searchInput = element)}
                  value={query()}
                  onInput={event => setQuery(event.currentTarget.value.toLowerCase().trim())}
                  placeholder={props.filterPlaceholder ?? 'Filter...'}
                  class={searchInputClass}
                />
              </div>
            </div>
            <div
              role="tree"
              aria-busy={props.loading ? 'true' : 'false'}
              class="fui-scrollbar max-h-[280px] overflow-y-auto py-1 text-[13px]"
            >
              <Show when={props.loading}>
                <div
                  role="status"
                  class="px-3 py-5 text-center text-[12px] text-(--fui-text-subtle)"
                >
                  {props.loadingLabel ?? 'Loading...'}
                </div>
              </Show>
              <Show when={!props.loading}>
                <For each={props.options}>
                  {option => (
                    <TreeBranch
                      option={option}
                      parentPath=""
                      query={query}
                      selectedValue={selected}
                      expandedPaths={expandedPaths}
                      toggleExpand={toggleExpand}
                      onSelect={choose}
                      allowBranchSelection={props.allowBranchSelection ?? true}
                      renderOption={props.renderOption}
                    />
                  )}
                </For>
              </Show>
              <Show
                when={
                  !props.loading && !props.options.some(option => treeHasMatch(option, '', query()))
                }
              >
                <div class="px-3 py-5 text-center text-[12px] text-(--fui-text-subtle)">
                  {props.emptyLabel ?? 'No matching options'}
                </div>
              </Show>
            </div>
          </div>
        </Portal>
      </Show>
    </div>
  )
}
