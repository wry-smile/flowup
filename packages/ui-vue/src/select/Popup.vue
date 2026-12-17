<script setup lang="ts">
import { ref, watch, useId } from 'vue'
import { useLayer } from '../shared/layer'
import { focusOption } from '../browser/navigation'
import * as styles from '../browser/select-styles'
import { Icon } from '../icons'
import type { ControlStatus } from '../core/control'
const props = defineProps<{
  config: {
    id?: string
    disabled?: boolean
    placeholder?: string
    mountTo?: HTMLElement | string
    popupMinWidth?: number
    status?: ControlStatus
    loading?: boolean
    loadingLabel?: string
    clearLabel?: string
    searchPlaceholder?: string
  }
  search?: boolean
  clearable?: boolean
  tree?: boolean
  multiple?: boolean
  label?: string
}>()
const emit = defineEmits<{ clear: []; query: [string]; visible: [boolean] }>()
const id = useId()
const open = ref(false)
const query = ref('')
const close = () => {
  open.value = false
}
const { anchor, host, panel } = useLayer(() => open.value, close, {
  get mountTo() {
    return props.config.mountTo
  },
  get popupMinWidth() {
    return props.config.popupMinWidth
  },
})
watch(
  () => props.config.disabled,
  disabled => {
    if (disabled) close()
  },
)
watch(open, value => {
  if (!value) query.value = ''
  emit('visible', value)
})
watch(query, value => emit('query', value))
watch(
  panel,
  el => {
    if (el) {
      const input = el.querySelector('input')
      if (input) input.focus()
      else focusOption(el, true)
    }
  },
  { flush: 'post' },
)
function move(down: boolean) {
  if (!open.value) open.value = true
  else if (panel.value) focusOption(panel.value, down)
}
</script>
<template>
  <div
    ref="anchor"
    class="group relative min-w-0"
    @keydown.down.prevent="move(true)"
    @keydown.up.prevent="move(false)"
  >
    <button
      type="button"
      :id="config.id"
      :disabled="config.disabled"
      :aria-haspopup="tree ? 'tree' : 'listbox'"
      :aria-expanded="open"
      :aria-controls="open ? id : undefined"
      :data-fui-status="config.status"
      :class="multiple ? styles.multiTrigger : tree ? styles.treeTrigger : styles.triggerClass"
      @click="open = !open"
    >
      <span
        class="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-left"
        :class="!label && 'text-(--fui-text-subtle)'"
        ><slot v-if="label" name="label"><span class="truncate">{{ label }}</span></slot
        ><span v-else>{{ config.placeholder ?? 'Select...' }}</span></span
      >
      <Icon name="chevron-down" class-name="ml-auto size-4 shrink-0 text-(--fui-interactive)" />
    </button>
    <button
      v-if="clearable && !config.disabled"
      type="button"
      :class="styles.clearSelection"
      :aria-label="config.clearLabel ?? 'Clear selection'"
      @click="emit('clear')"
    >
      <Icon name="close" />
    </button>
    <Teleport v-if="host" :to="host"
      ><div
        ref="panel"
        :class="styles.popupClass"
        @keydown.down.prevent="move(true)"
        @keydown.up.prevent="move(false)"
        @keydown.tab="close"
      >
        <div v-if="search" class="p-2">
          <div :class="styles.searchBox">
            <Icon name="search" /><input
              v-model="query"
              :class="styles.searchInputClass"
              :placeholder="config.searchPlaceholder ?? 'Search...'"
              aria-label="Search"
            />
          </div>
        </div>
        <div
          :id="id"
          :class="styles.listViewport"
          :role="tree ? 'tree' : 'listbox'"
          :aria-multiselectable="multiple || undefined"
        >
          <div v-if="config.loading" role="status" class="p-3">
            {{ config.loadingLabel ?? 'Loading...' }}
          </div>
          <slot v-else :query="query" :close="close" />
        </div></div
    ></Teleport>
  </div>
</template>
