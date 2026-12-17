<script setup lang="ts">
import type { DialogProps } from './types'
import { ref, computed } from 'vue'
import { useLayer } from '../shared/layer'
import * as styles from '../browser/overlay-styles'
const props = withDefaults(defineProps<DialogProps & { drawer?: boolean }>(), {
  fullscreen: undefined,
})
const emit = defineEmits<{ 'update:open': [boolean]; 'update:fullscreen': [boolean] }>()
const local = ref(false)
const full = computed(() => props.fullscreen ?? local.value)
function toggle() {
  const next = !full.value
  local.value = next
  emit('update:fullscreen', next)
  props.onFullscreenChange?.(next)
}
function close() {
  emit('update:open', false)
  props.onClose?.()
}
const { anchor, host } = useLayer(() => props.open, close, props, true)
</script>
<template>
  <span ref="anchor" hidden />
  <Teleport v-if="host" :to="host">
    <div :class="styles.dialogBackdrop" @click.self="close">
      <section
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        :class="[
          className,
          drawer
            ? styles.drawerPanel
            : [
                styles.dialogPanel,
                full ? 'h-full' : 'max-h-[90vh] max-w-[560px] rounded-(--fui-radius) shadow-xl',
              ],
        ]"
      >
        <header :class="styles.overlayHeader">
          <strong class="mr-auto text-[14px]">{{ title }}</strong>
          <button
            v-if="!drawer"
            type="button"
            :class="styles.fullscreenButton"
            :aria-label="
              full
                ? (exitFullscreenLabel ?? 'Exit fullscreen')
                : (enterFullscreenLabel ?? 'Enter fullscreen')
            "
            @click="toggle"
          >
            {{ full ? '⧉' : '⛶' }}
          </button>
          <button
            type="button"
            :class="styles.dialogClose"
            :aria-label="closeLabel ?? 'Close'"
            @click="close"
          >
            ×
          </button>
        </header>
        <div class="fui-scrollbar min-h-0 flex-1 overflow-auto p-4"><slot /></div>
        <footer v-if="$slots.footer || footer" :class="styles.overlayFooter">
          <slot name="footer">{{ footer }}</slot>
        </footer>
      </section>
    </div></Teleport
  >
</template>
