<script setup lang="ts">
import type { CodeEditorProps } from './types'
import { computed, shallowRef, watch, useId } from 'vue'
import type { EditorRED } from 'node-red'
import { codeEditor } from '../browser/editor-styles'
declare const RED: EditorRED
import { useField } from '../shared/value'
const props = defineProps<CodeEditorProps>()
const emit = defineEmits<{ 'update:value': [next: string] }>()
const { current, change } = useField<string>(
  'value',
  () => props.value,
  props.defaultValue,
  '',
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)

const native = typeof RED !== 'undefined' && !!RED.editor?.createEditor
const host = shallowRef<HTMLDivElement>()
const uid = useId()
const editorId = computed(() => props.id ?? 'fui-code-' + uid)
const mode = computed(() => props.mode ?? 'ace/mode/' + (props.language?.toLowerCase() ?? 'text'))
const locked = computed(() => props.disabled || props.readOnly)
watch(
  [host, editorId, mode, locked],
  ([element, id, mode, readOnly], _, cleanup) => {
    if (!native || !element) return
    const options = { id, mode, readOnly, value: current.value, options: props.options }
    // Keep Vue's cyclic DOM metadata out of Monaco's recursive options clone.
    Object.defineProperty(options, 'element', { value: element, writable: true, enumerable: false })
    const editor = RED.editor.createEditor(options)
    let syncing = false
    editor.on('change', () => {
      if (!syncing) change(editor.getValue())
    })
    const stop = watch(current, value => {
      if (editor.getValue() === value) return
      syncing = true
      try {
        editor.setValue(value, -1)
      } finally {
        syncing = false
      }
    })
    cleanup(() => {
      stop()
      editor.destroy()
    })
  },
  { flush: 'post' },
)
</script>
<template>
  <div
    ref="host"
    :id="editorId"
    :class="codeEditor"
    :data-fui-status="status"
    :style="{ height: (height ?? 240) + 'px', minHeight: (minHeight ?? 120) + 'px' }"
  >
    <textarea
      v-if="!native"
      aria-label="Code"
      class="h-full w-full resize-none p-2 font-mono text-[13px]"
      :readonly="locked"
      :disabled="disabled"
      :value="current"
      @input="
        change(($event.target as HTMLTextAreaElement).value, $event.target as HTMLTextAreaElement)
      "
    />
  </div>
</template>
