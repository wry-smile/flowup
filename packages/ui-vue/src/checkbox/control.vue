<script setup lang="ts">
import { checkboxMark } from '../browser/choice-styles'
import { Icon } from '../icons'
import type { CheckboxProps } from '../core/control'
import { useField } from '../shared/value'
const props = defineProps<CheckboxProps>()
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
      :checked="current"
      :disabled="disabled"
      class="peer sr-only"
      @change="onToggle"
    />
    <span
      data-fui-control="checkbox"
      :data-fui-status="disabled ? undefined : status"
      :class="checkboxMark"
      ><Icon v-if="current" name="check" class-name="size-[11px] text-white"
    /></span>
    <span>{{ label }}</span>
  </label>
</template>
