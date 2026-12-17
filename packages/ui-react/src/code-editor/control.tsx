import { codeEditor } from '../browser/editor-styles'
import { useId, useLayoutEffect, useRef } from 'react'
import type { EditorRED } from 'node-red'
import type { CodeEditorProps } from './types'
declare const RED: EditorRED
export function CodeEditor(props: CodeEditorProps) {
  const id = useId()
  const editorId = props.id ?? 'fui-code-editor-' + id.replace(/[^a-z0-9_-]/gi, '')
  const host = useRef<HTMLDivElement>(null)
  const ref = useRef<ReturnType<EditorRED['editor']['createEditor']> | null>(null)
  const syncing = useRef(false)
  const latest = useRef(props)
  useLayoutEffect(() => {
    latest.current = props
  })
  const mode = props.mode ?? 'ace/mode/' + (props.language?.toLowerCase() ?? 'text')
  const readOnly = props.disabled || props.readOnly
  const native = typeof RED !== 'undefined' && !!RED.editor?.createEditor
  useLayoutEffect(() => {
    if (!native || !host.current) return
    const current = latest.current
    const options = {
      id: editorId,
      mode,
      readOnly,
      options: current.options,
      value: ('value' in current ? current.value : current.defaultValue) ?? '',
    }
    // Node-RED reassigns element, then spreads enumerable options into Monaco.
    // Keep React's cyclic DOM metadata out of Monaco's recursive options clone.
    Object.defineProperty(options, 'element', {
      value: host.current,
      writable: true,
      enumerable: false,
    })
    const editor = RED.editor.createEditor(options)
    ref.current = editor
    editor.on('change', () => {
      if (!syncing.current) latest.current.onChange?.(editor.getValue())
    })
    return () => {
      ref.current = null
      editor.destroy()
    }
  }, [native, editorId, mode, readOnly])
  useLayoutEffect(() => {
    const editor = ref.current
    const value = props.value ?? ''
    if (!editor || !('value' in props) || editor.getValue() === value) return
    syncing.current = true
    try {
      editor.setValue(value, -1)
    } finally {
      syncing.current = false
    }
  }, [props.value])
  return (
    <div
      ref={host}
      id={editorId}
      className={codeEditor}
      data-fui-status={props.status}
      style={{ height: `${props.height ?? 240}px`, minHeight: `${props.minHeight ?? 120}px` }}
    >
      {!native && (
        <textarea
          aria-label="Code"
          className="h-full w-full resize-none p-2 font-mono text-[13px]"
          readOnly={readOnly}
          disabled={props.disabled}
          value={props.value}
          defaultValue={props.defaultValue}
          onChange={e => props.onChange?.(e.currentTarget.value)}
        />
      )}
    </div>
  )
}
