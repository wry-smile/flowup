<script setup lang="ts">
import type { DrawerProps } from './types'
import { Dialog } from '../dialog'
const props = defineProps<DrawerProps>()
</script>
<template>
  <Dialog v-bind="props" drawer
    ><slot /><template v-if="$slots.footer" #footer><slot name="footer" /></template
  ></Dialog>
</template>
