<script setup lang="ts">
import type { CollapseProps } from './types'
import { collapseRoot, collapseHeader, collapseExtra, collapseBody } from '../browser/action-styles'
import { Icon } from '../icons'
import { useField } from '../shared/value'
const props = defineProps<CollapseProps>()
const emit = defineEmits<{ 'update:open': [boolean] }>()
const { current, change } = useField(
  'open',
  () => props.open,
  props.defaultOpen,
  false,
  next => {
    emit('update:open', next)
    props.onToggle?.(next)
  },
)
</script>
<template>
  <div :class="[collapseRoot, className]">
    <button
      type="button"
      :aria-expanded="current"
      :class="collapseHeader"
      @click="change(!current)"
    >
      <Icon :name="current ? 'chevron-down' : 'chevron-right'" class-name="mr-2 size-4" />{{ title
      }}<span :class="collapseExtra"><slot name="extra">{{ extra }}</slot></span>
    </button>
    <div v-if="current" :class="collapseBody"><slot /></div>
  </div>
</template>
