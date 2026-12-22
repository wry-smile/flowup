import assert from 'node:assert/strict'
import test from 'node:test'

import { JSDOM } from 'jsdom'
import type { EditorSession, ValidationRules } from '../dist/client/vue.js'
const { window } = new JSDOM()
Object.assign(globalThis, {
  window,
  document: window.document,
  SVGElement: window.SVGElement,
  Element: window.Element,
})
const { onUnmounted, computed } = await import('vue')
const { defineData, defineEditor, createFields } = await import('../dist/client/vue.js')

test('Vue drafts support v-model, ref writes and non-blocking cross-field hints', () => {
  const data = defineData({ min: 1, max: 3, enabled: true })
  type Values = typeof data.defaults
  const rules: ValidationRules<Values> = {
    max: { validate: (value, values) => (value < values.min ? 'Below minimum' : undefined) },
  }
  const drafts: {
      draft: ReturnType<typeof data.useData>
      error: { readonly value: string | undefined }
    }[] = [],
    sessions: EditorSession<Values>[] = []
  let disposed = 0
  const editor = defineEditor({
    data,
    rules,
    target: () => document.createElement('div'),
    prepare(session) {
      sessions.push(session)
    },
    component: {
      setup() {
        const draft = data.useData()
        const fields = createFields(draft, rules)
        drafts.push({ draft, error: computed(fields.max.error) })
        onUnmounted(() => disposed++)
        return () => null
      },
    },
  })
  const a = { min: 2 },
    b = { max: 4 }
  editor.oneditprepare.call(a)
  assert.equal(drafts[0].draft, sessions[0].data)
  assert.equal(drafts[0].error.value, undefined)
  drafts[0].draft.state.min = 5
  drafts[0].draft.refs.enabled.value = false
  assert.equal(drafts[0].error.value, 'Below minimum')
  editor.oneditsave.call(a)
  assert.deepEqual(a, { min: 5, max: 3, enabled: false })
  assert.equal(editor.defaults.max.validate!.call(a, a.max), false)
  editor.oneditprepare.call(b)
  assert.equal(drafts[1].draft.state.min, 1)
  drafts[1].draft.state.min = 10
  editor.oneditprepare.call(a)
  editor.oneditsave.call(b)
  assert.deepEqual(b, { max: 4 })
  drafts[2].draft.set('max', 8)
  editor.oneditcancel.call(a)
  assert.equal(a.max, 3)
  assert.equal(disposed, 3)
  assert.ok(sessions.every(session => session.signal.aborted))
})
