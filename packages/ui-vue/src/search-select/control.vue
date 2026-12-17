<script setup lang="ts" generic="O extends SelectOption">
import type { SelectOption } from '../core/option'
import { Select } from '../select'
import type { SelectProps as SearchSelectProps } from '../select'
import { useField } from '../shared/value'
const props = withDefaults(defineProps<SearchSelectProps<O>>(), { defaultValue: null })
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
</script>
<template>
  <Select
    v-bind="{ ...props, value: current, onChange: (next: O['value'] | null) => change(next) }"
    search
    ><template v-if="$slots.option" #option="scope"><slot name="option" v-bind="scope" /></template>
    <template v-if="$slots.value" #value="scope"><slot name="value" v-bind="scope" /></template
  ></Select>
</template>
