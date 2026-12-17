<script setup lang="ts">
import type { LoadingProps } from './types'
import { loadingBase } from '../browser/action-styles'
import { Icon } from '../icons'
defineProps<LoadingProps>()
</script>
<template>
  <span role="status" :class="[loadingBase, className]"
    ><Icon name="spinner" class-name="size-4 animate-spin text-(--fui-text-muted)" />{{
      label ?? 'Loading...'
    }}</span
  >
</template>
