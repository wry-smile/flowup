<script setup lang="ts" generic="T extends object">
import type { EditableListProps } from './types'
import { shallowRef, computed, watch, nextTick, onBeforeUnmount, onMounted } from 'vue'
import type { EditableListHandle } from './types'
import * as styles from '../browser/list-styles'
import { matchRows } from '../core/list'
import {
  nextRowKey,
  beginDrag,
  activeDrag,
  finishDrop,
  cancelActiveDrag,
  moveEntry,
  canConnect,
  type EditableListEntry,
  type EditableListState,
} from './drag'
const props = withDefaults(defineProps<EditableListProps<T>>(), {
  addButton: true,
  removable: true,
  scrollOnAdd: true,
})
const emit = defineEmits<{ 'update:items': [T[]] }>()
const root = shallowRef<HTMLElement>()
const rows = shallowRef<EditableListEntry<T>[]>([])
const filter = shallowRef(props.filter)
const dimension = (value?: string | number) => (typeof value === 'number' ? value + 'px' : value)
const width = shallowRef<string>()
const height = shallowRef(dimension(props.height))
watch(
  () => props.height,
  v => (height.value = dimension(v)),
)
watch(
  () => props.filter,
  v => (filter.value = v),
)
const state: EditableListState<T> = {
  entries: () => rows.value,
  setEntries(next) {
    rows.value = typeof next === 'function' ? next(rows.value) : next
  },
  get root() {
    return root.value
  },
  options: {
    get connectWith() {
      return props.connectWith
    },
    get onSort() {
      return props.onSort
    },
    onChange: notify,
  },
}

function entry(item: T): EditableListEntry<T> {
  const data = shallowRef<T>(item)
  return { key: nextRowKey(), data: () => data.value, setData: v => (data.value = v), owner: state }
}
function sync(items: readonly T[]) {
  const old = rows.value
  const matches = matchRows(
    old.map(row => row.data()),
    items,
    props.itemKey,
  )
  rows.value = items.map((item, i) => {
    const row = old[matches[i]]
    if (!row) return entry(item)
    row.setData(item)
    return row
  })
}
sync(props.items ?? props.defaultItems ?? [])
function cancel() {
  if (activeDrag?.source === state || activeDrag?.entry.owner === state) cancelActiveDrag()
}
watch(
  () => props.items,
  items => {
    cancel()
    sync(items ?? [])
  },
)
const visible = computed(() => rows.value.filter(row => !filter.value || filter.value(row.data())))
function notify(items: T[]) {
  emit('update:items', items)
  props.onChange?.(items)
}
function commit() {
  notify(rows.value.map(row => row.data()))
}
function addItems(items: T[]) {
  rows.value = [...rows.value, ...items.map(entry)]
  if (props.sort) rows.value.sort((a, b) => props.sort!(a.data(), b.data()))
  commit()
  if (props.scrollOnAdd)
    void nextTick(() => rows.value.at(-1)?.element?.scrollIntoView?.({ block: 'nearest' }))
}
function remove(row: EditableListEntry<T>) {
  if (rows.value.length <= (props.minItems ?? 0)) return
  rows.value = rows.value.filter(r => r !== row)
  props.onRemove?.(row.data())
  commit()
}
function drop(event: DragEvent, before?: EditableListEntry<T>) {
  if (!activeDrag || !canConnect(activeDrag.source, state)) return
  event.preventDefault()
  if (activeDrag.entry !== before) moveEntry(activeDrag.entry, state, before)
  finishDrop(state)
}
const handle: EditableListHandle<T> = {
  addItems,
  addItem(item) {
    addItems([item ?? props.createItem?.() ?? ({} as T)])
  },
  removeItem(item) {
    const row = rows.value.find(r => r.data() === item)
    if (row) remove(row)
  },
  width(v) {
    if (v !== undefined) width.value = dimension(v)
    return root.value?.offsetWidth ?? 0
  },
  height(v) {
    if (v !== undefined) height.value = dimension(v)
    return root.value?.offsetHeight ?? 0
  },
  items: () => rows.value.map(row => row.data()),
  empty() {
    rows.value = []
    commit()
  },
  filter(fn) {
    if (fn !== undefined) filter.value = fn ?? undefined
    return visible.value.length
  },
  show(item) {
    rows.value.find(r => r.data() === item)?.element?.scrollIntoView?.({ block: 'nearest' })
  },
  sort(fn = props.sort) {
    if (fn) {
      rows.value = [...rows.value].sort((a, b) => fn(a.data(), b.data()))
      props.onSort?.(handle.items())
      commit()
    }
  },
  length: () => rows.value.length,
  cancel,
}
defineExpose(handle)
let observer: ResizeObserver | undefined
onMounted(() => {
  if (typeof ResizeObserver === 'undefined' || !root.value) return
  observer = new ResizeObserver(() => {
    props.resize?.()
    visible.value.forEach((row, i) => {
      if (row.element) props.resizeItem?.(row.element, i)
    })
  })
  observer.observe(root.value)
})
onBeforeUnmount(() => {
  cancel()
  observer?.disconnect()
})
</script>
<template>
  <div ref="root" :class="[styles.listRoot, className]" :style="{ width, height }">
    <header v-if="header || $slots.header" :class="styles.listHeader">
      <slot name="header">{{ header }}</slot>
    </header>
    <ul
      class="fui-scrollbar m-0 min-h-10 flex-1 list-none overflow-auto p-0"
      @dragover.prevent
      @drop="drop($event)"
    >
      <li
        v-for="(row, index) in visible"
        :key="row.key"
        :ref="
          el => {
            row.element = el as HTMLLIElement
          }
        "
        :class="styles.listRow"
        @drop.stop="drop($event, row)"
      >
        <span
          v-if="sortable"
          draggable="true"
          :class="styles.listHandle"
          @dragstart="beginDrag(row)"
          >⠿</span
        >
        <div class="min-w-0 flex-1 p-2">
          <slot
            :item="row.data()"
            :index="index"
            :onChange="
              (item: T) => {
                row.setData(item)
                commit()
              }
            "
          />
        </div>
        <button
          v-if="removable"
          type="button"
          :disabled="rows.length <= (minItems ?? 0)"
          :aria-label="removeLabel ?? 'Remove item'"
          :class="styles.listRemove"
          @click="remove(row)"
        >
          ×
        </button>
      </li>
    </ul>
    <footer v-if="addButton || buttons?.length" :class="styles.listFooter">
      <button v-if="addButton" type="button" :class="styles.listAction" @click="handle.addItem()">
        + {{ typeof addButton === 'string' ? addButton : 'Add' }}
      </button>
      <button
        v-for="(button, i) in buttons"
        :key="i"
        type="button"
        :title="button.title"
        :class="styles.listAction"
        @click="button.click?.call(handle, $event)"
      >
        <i v-if="button.icon" :class="button.icon" />{{ button.label }}
      </button>
    </footer>
  </div>
</template>
