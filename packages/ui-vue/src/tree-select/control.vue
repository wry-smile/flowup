<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import Popup from '../select/Popup.vue'
import { findPathByValue, collectExpanded, treeHasMatch, type TreeOption } from '../core/tree'
import { optionClass, treeExpander } from '../browser/select-styles'
import type { OptionValue } from '../core/option'
import type { TreeSelectProps } from '../core/tree'
import { useField } from '../shared/value'
const props = withDefaults(defineProps<TreeSelectProps & { mountTo?: HTMLElement | string }>(), {
  defaultValue: null,
})
const emit = defineEmits<{ 'update:value': [next: OptionValue | null] }>()
const { current, change } = useField<OptionValue | null>(
  'value',
  () => props.value,
  props.defaultValue,
  null,
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)

const label = computed(() => findPathByValue(props.options, current.value))
const expanded = shallowRef<string[]>([])
function toggle(path: string, parent: string) {
  const list = expanded.value
  if (list.includes(path)) expanded.value = list.filter(p => p !== path)
  else
    expanded.value = [
      ...list.filter(
        p => props.expandMode !== 'accordion' || p.split(' / ').slice(0, -1).join(' / ') !== parent,
      ),
      path,
    ]
}
function rows(query: string) {
  const result: {
    option: TreeOption
    path: string
    parent: string
    depth: number
    branch: boolean
    open: boolean
  }[] = []
  const needle = query.trim().toLowerCase()
  function walk(nodes: readonly TreeOption[], parent = '', depth = 0) {
    for (const option of nodes) {
      if (needle && !treeHasMatch(option, parent, needle)) continue
      const path = parent ? parent + ' / ' + option.label : option.label
      const open = !!needle || expanded.value.includes(path)
      result.push({ option, parent, depth, path, open, branch: !!option.children?.length })
      if (open && option.children) walk(option.children, path, depth + 1)
    }
  }
  walk(props.options)
  return result
}
function choose(row: ReturnType<typeof rows>[number], close: () => void) {
  if (row.branch && !props.allowBranchSelection) return toggle(row.path, row.parent)
  change(row.option.value)
  props.onSelect?.(row.option)
  close()
}
</script>
<template>
  <Popup
    :config="{ ...props, searchPlaceholder: filterPlaceholder }"
    search
    tree
    :label="label"
    :clearable="clearable && current !== null"
    @clear="
      change(null);
      onClear?.()
    "
    @visible="expanded = collectExpanded(options, label ?? '')"
  >
    <template #default="{ query, close }">
      <div
        v-for="row in rows(query)"
        :key="row.path"
        class="flex items-center"
        :style="{ paddingLeft: row.depth * 16 + 'px' }"
      >
        <button
          v-if="row.branch"
          type="button"
          :disabled="row.option.disabled"
          :aria-label="row.open ? 'Collapse' : 'Expand'"
          :class="treeExpander"
          @click="toggle(row.path, row.parent)"
        >
          {{ row.open ? '▾' : '▸' }}</button
        ><span v-else class="w-8 shrink-0" />
        <button
          type="button"
          role="treeitem"
          :aria-level="row.depth + 1"
          :aria-expanded="row.branch ? row.open : undefined"
          :aria-selected="current === row.option.value"
          :disabled="row.option.disabled"
          :class="[optionClass, current === row.option.value && 'bg-(--fui-surface-selected)']"
          @click="choose(row, close)"
        >
          {{ row.option.label }}
        </button>
      </div>
      <div v-if="!rows(query).length" class="p-3">{{ emptyLabel ?? 'No options' }}</div></template
    ></Popup
  >
</template>
