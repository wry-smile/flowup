<script setup lang="ts">
import type { IconButtonProps } from './types'
import { iconButtonBase } from '../browser/action-styles'
defineProps<IconButtonProps>()
</script>
<template>
  <button type="button" :aria-label="label" :title="label" :class="iconButtonBase"><slot /></button>
</template>
