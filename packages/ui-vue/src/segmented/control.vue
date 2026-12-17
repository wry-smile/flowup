<script setup lang="ts">
import { computed } from 'vue'
import { segmentedGroup, segmentButton } from '../browser/choice-styles'
import type { OptionValue } from '../core/option'
import type { SegmentedProps } from '../core/segmented'
import { useField } from '../shared/value'
const props = withDefaults(defineProps<SegmentedProps>(), { defaultValue: null })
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
const choices = computed(() =>
  props.options.map(item =>
    typeof item === 'string' ? { label: item, value: item, disabled: false } : item,
  ),
)
</script>
<template>
  <div role="group" :data-fui-status="status" :class="segmentedGroup">
    <button
      v-for="(item, index) in choices"
      :key="typeof item.value + String(item.value)"
      type="button"
      :aria-pressed="current === item.value"
      :disabled="disabled || item.disabled"
      :class="segmentButton(current === item.value, index < choices.length - 1)"
      @click="change(item.value)"
    >
      {{ item.label }}
    </button>
  </div>
</template>
