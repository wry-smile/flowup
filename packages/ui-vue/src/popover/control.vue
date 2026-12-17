<script setup lang="ts">
import type { PopoverProps } from './types'
import { useLayer } from '../shared/layer'
import { useField } from '../shared/value'
import { popoverPanel } from '../browser/overlay-styles'
import { Button } from '../button'
const props = defineProps<PopoverProps>()
const emit = defineEmits<{ 'update:open': [boolean] }>()
const { current, change } = useField(
  'open',
  () => props.open,
  props.defaultOpen,
  false,
  next => {
    emit('update:open', next)
    props.onOpenChange?.(next)
  },
)
const { anchor, host, panel } = useLayer(
  () => current.value,
  () => change(false),
  {
    get placement() {
      return props.placement
    },
    get mountTo() {
      return props.mountTo
    },
    popupMinWidth: 288,
  },
)
</script>
<template>
  <span ref="anchor" class="inline-flex" @click="change(!current)"
    ><slot name="trigger"><Button :aria-expanded="current">{{ trigger }}</Button></slot></span
  >
  <Teleport v-if="host" :to="host"
    ><div ref="panel" :id="id" role="dialog" :class="popoverPanel"><slot /></div
  ></Teleport>
</template>
