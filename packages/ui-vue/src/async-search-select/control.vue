<script setup lang="ts" generic="O extends SelectOption">
import { computed, shallowRef, ref, watch } from 'vue'
import { Select } from '../select'
import type { SelectOption } from '../core/option'
import type { AsyncSearchSelectProps } from './types'

import { useField } from '../shared/value'
const props = withDefaults(defineProps<AsyncSearchSelectProps<O>>(), { defaultValue: null })
const emit = defineEmits<{ 'update:value': [next: O['value'] | null] }>()
const { current, change } = useField<O['value'] | null>(
  'value',
  () => props.value,
  props.defaultValue,
  null,
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)

const forwarded = computed(() => ({
  id: props.id,
  placeholder: props.placeholder,
  disabled: props.disabled,
  clearable: props.clearable,
  clearLabel: props.clearLabel,
  searchPlaceholder: props.searchPlaceholder,
  loadingLabel: props.loadingLabel,
  emptyLabel: props.emptyLabel,
  status: props.status,
  mountTo: props.mountTo,
  popupMinWidth: props.popupMinWidth,
}))
const options = shallowRef<readonly O[]>([])
const query = ref('')
const open = ref(false)
const failed = ref(false)
const loading = ref(false)
const retry = ref(0)
const selected = shallowRef<O>()
watch([open, query, retry, () => props.loadOptions], ([visible, text], _, cleanup) => {
  if (!visible) return
  const controller = new AbortController()
  loading.value = true
  failed.value = false
  const timer = setTimeout(async () => {
    try {
      const result = await props.loadOptions(text, controller.signal)
      if (!controller.signal.aborted) options.value = result
    } catch {
      if (!controller.signal.aborted) failed.value = true
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }, props.debounceMs ?? 250)
  cleanup(() => {
    clearTimeout(timer)
    controller.abort()
  })
})
</script>
<template>
  <Select
    v-bind="forwarded"
    :value="current"
    @change="change($event)"
    search
    remote
    :options="options"
    :loading="loading"
    :failed="failed"
    :value-label="
      valueLabel ?? (selected && selected.value === current ? selected.label : undefined)
    "
    @visible="open = $event"
    @query="query = $event"
    @select="
      selected = $event;
      onSelect?.($event)
    "
    @clear="
      selected = undefined;
      onClear?.()
    "
  >
    <template #error
      ><div role="alert" class="p-2">
        {{ errorLabel ?? 'Failed to load options' }}
        <button type="button" @click="retry++">{{ retryLabel ?? 'Retry' }}</button>
      </div></template
    >
    <template v-if="$slots.option" #option="scope"><slot name="option" v-bind="scope" /></template>
    <template v-if="$slots.value" #value="scope"><slot name="value" v-bind="scope" /></template>
  </Select>
</template>
