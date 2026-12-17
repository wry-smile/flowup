<script setup lang="ts">
import { radioMark } from '../browser/choice-styles'
import type { RadioProps } from '../core/control'
import { useField } from '../shared/value'
const props = defineProps<RadioProps>()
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
      type="radio"
      :name="name"
      :checked="current"
      :disabled="disabled"
      class="peer sr-only"
      @change="onToggle"
    />
    <span
      data-fui-control="radio"
      :data-fui-status="disabled ? undefined : status"
      :class="radioMark"
      ><span v-if="current && !disabled" class="size-[8px] rounded-full bg-(--fui-text-muted)"
    /></span>
    <span>{{ label }}</span>
  </label>
</template>
