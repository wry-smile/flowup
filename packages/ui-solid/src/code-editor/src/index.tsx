import { codeEditor } from '../../browser/editor-styles'
import { createEffect, createUniqueId, onSettled } from 'solid-js'
import type { EditorRED } from 'node-red'

import type { CodeEditorProps } from './types'

declare const RED: EditorRED

export function CodeEditor(props: CodeEditorProps) {
  const editorId = props.id ?? `fui-code-editor-${createUniqueId()}`
  let editor: ReturnType<EditorRED['editor']['createEditor']> | undefined

  onSettled(() => {
    editor = RED.editor.createEditor({
      id: editorId,
      mode: props.mode ?? `ace/mode/${props.language?.toLowerCase() ?? 'text'}`,
      value: ('value' in props ? props.value : props.defaultValue) ?? '',
      readOnly: props.readOnly ?? props.disabled,
      options: props.options,
    })
    editor.on('change', () => {
      if (!syncing) props.onChange?.(editor?.getValue() ?? '')
    })
    return () => {
      editor?.destroy()
      editor = undefined
    }
  })

  let syncing = false
  if ('value' in props)
    createEffect(
      () => props.value ?? '',
      nextValue => {
        if (editor && editor.getValue() !== nextValue) {
          syncing = true
          try {
            editor.setValue(nextValue, -1)
          } finally {
            syncing = false
          }
        }
      },
    )

  return (
    <div
      id={editorId}
      class={codeEditor}
      data-fui-status={props.status}
      style={{ height: `${props.height ?? 240}px`, 'min-height': `${props.minHeight ?? 120}px` }}
    />
  )
}
