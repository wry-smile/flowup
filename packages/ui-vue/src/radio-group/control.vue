<script setup lang="ts">
import { Radio } from '../radio'
import { type OptionValue } from '../core/option'
import type { RadioGroupProps } from '../core/radio-group'
import { useField } from '../shared/value'
const props = withDefaults(defineProps<RadioGroupProps>(), { defaultValue: null })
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
</script>
<template>
  <div role="radiogroup" class="flex flex-wrap items-center gap-x-5 gap-y-2">
    <Radio
      v-for="option in options"
      :key="typeof option.value + String(option.value ?? option.label)"
      :label="option.label"
      :disabled="disabled || option.disabled"
      :status="status"
      :name="name"
      :checked="current === (option.value ?? option.label)"
      @change="change(option.value ?? option.label)"
    />
  </div>
</template>
