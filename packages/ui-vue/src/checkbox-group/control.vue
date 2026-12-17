<script setup lang="ts">
import { Checkbox } from '../checkbox'
import { toggleValue, type OptionValue } from '../core/option'
import type { CheckboxGroupProps } from '../core/checkbox-group'
import { useField } from '../shared/value'
const props = defineProps<CheckboxGroupProps>()
const emit = defineEmits<{ 'update:value': [next: OptionValue[]] }>()
const { current, change } = useField<OptionValue[]>(
  'value',
  () => props.value,
  props.defaultValue,
  [],
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)
</script>
<template>
  <div role="group" class="flex flex-wrap items-center gap-x-5 gap-y-2">
    <Checkbox
      v-for="option in options"
      :key="typeof option.value + String(option.value ?? option.label)"
      :label="option.label"
      :disabled="disabled || option.disabled"
      :status="status"
      :checked="current.includes(option.value ?? option.label)"
      @change="change(toggleValue(current, option.value ?? option.label))"
    />
  </div>
</template>
