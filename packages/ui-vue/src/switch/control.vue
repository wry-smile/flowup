<script setup lang="ts">
import { switchTrack } from '../browser/choice-styles'
import type { SwitchProps } from '../core/control'
import { useField } from '../shared/value'
const props = defineProps<SwitchProps>()
const emit = defineEmits<{ 'update:checked': [next: boolean] }>()
const { current, change } = useField<boolean>(
  'checked',
  () => props.checked,
  props.defaultChecked,
  false,
  next => {
    emit('update:checked', next)
    props.onChange?.(next)
  },
)
function onToggle(event: Event) {
  const el = event.currentTarget as HTMLInputElement
  change(el.checked, el)
}
</script>
<template>
  <label
    class="flex w-fit items-center text-[13px]"
    :class="disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'"
  >
    <input
      type="checkbox"
      role="switch"
      :checked="current"
      :disabled="disabled"
      class="peer sr-only"
      @change="onToggle"
    />
    <span
      data-fui-control="switch"
      :data-fui-status="disabled ? undefined : status"
      :class="switchTrack(disabled)"
    ></span>
    <span class="ml-2">{{ label }}</span>
  </label>
</template>
