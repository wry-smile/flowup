<script setup lang="ts">
import type { TooltipProps } from './types'
import { useId } from 'vue'
import { tooltipPanel } from '../browser/overlay-styles'
defineProps<TooltipProps>()
const id = useId()

const placementClass = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
  left: 'top-1/2 right-full mr-2 -translate-y-1/2',
  right: 'top-1/2 left-full ml-2 -translate-y-1/2',
} as const
</script>
<template>
  <span class="group relative inline-flex max-w-full"
    ><span :aria-describedby="id" class="inline-flex max-w-full"><slot /></span
    ><span role="tooltip" :id="id" :class="[tooltipPanel, placementClass[placement ?? 'top']]"
      ><slot name="content">{{ content }}</slot></span
    ></span
  >
</template>
