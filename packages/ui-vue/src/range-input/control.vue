<script setup lang="ts">
import { rangeField, rangeOutput } from '../browser/input-styles'
import type { RangeInputProps } from '../core/range-input'
import { useField } from '../shared/value'
const props = withDefaults(defineProps<RangeInputProps>(), { showValue: true })
const emit = defineEmits<{ 'update:value': [next: number] }>()
const { current, change } = useField<number>(
  'value',
  () => props.value,
  props.defaultValue,
  props.min ?? 0,
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)
function update(event: Event) {
  const el = event.currentTarget as HTMLInputElement
  change(el.valueAsNumber, el)
}
</script>
<template>
  <div class="flex w-full min-w-0 items-center gap-3">
    <input
      type="range"
      :id="id"
      :min="min ?? 0"
      :max="max ?? 100"
      :step="step ?? 1"
      :value="current"
      :disabled="disabled"
      :class="rangeField"
      @input="update"
    /><output v-if="showValue" :class="rangeOutput">{{ current }} {{ unit }}</output>
  </div>
</template>
