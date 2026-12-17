<script setup lang="ts">
import { groupPrefix, groupSuffix, groupField } from '../browser/input-styles'
defineOptions({ inheritAttrs: false })
import type { InputGroupProps } from './types'
import { useField } from '../shared/value'
const props = defineProps<InputGroupProps>()
const emit = defineEmits<{ 'update:value': [next: string] }>()
const { current, change } = useField<string>(
  'value',
  () => props.value,
  props.defaultValue,
  '',
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)
function update(event: Event) {
  const el = event.currentTarget as HTMLInputElement
  change(el.value, el)
}
</script>
<template>
  <div class="flex min-w-0">
    <span v-if="prefix != null || $slots.prefix" :class="groupPrefix"
      ><slot name="prefix">{{ prefix }}</slot></span
    ><input
      v-bind="$attrs"
      :class="groupField(status, prefix != null || !!$slots.prefix)"
      :data-fui-status="status"
      :value="current"
      @input="update"
    /><span v-if="suffix != null || $slots.suffix" :class="groupSuffix"
      ><slot name="suffix">{{ suffix }}</slot></span
    >
  </div>
</template>
