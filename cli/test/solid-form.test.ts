import { JSDOM } from 'jsdom'
import type { EditorSession, ValidationRules } from '../dist/client/solid.js'
import { onCleanup } from 'solid-js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createHydrateStore } from '../dist/client.js'
import {
  createFields,
  defineData,
  defineEditor,
  createSolidHydrateStore,
} from '../dist/client/solid.js'

for (const create of [createHydrateStore, createSolidHydrateStore]) {
  test(create.name + ' isolates Node-RED properties, defaults and snapshots', () => {
    const defaults = { name: '', items: [{ id: 1 }] }
    const store = create(defaults)
    const source = { name: 'x', items: [{ id: 2 }], type: 'node' }
    store.hydrate(source)
    source.items[0].id = 3
    assert.equal(store.get('items')[0].id, 2)
    const patch = { name: 'y', type: 'other' }
    store.patch(patch)
    store.patch('name', 'z')
    const node: Partial<typeof defaults> & { type: string } = { type: 'node' }
    store.commit(node)
    assert.deepEqual(node, { name: 'z', items: [{ id: 2 }], type: 'node' })
    node.items[0].id = 4
    assert.equal(store.getSnapshot().items[0].id, 2)
    store.reset()
    assert.deepEqual(store.getSnapshot(), defaults)
    assert.throws(() => Reflect.apply(store.set, store, ['unknown', true]), /Unknown hydrate field/)
  })
}

globalThis.document = new JSDOM().window.document
type Values = { name: string; min: number; max: number; enabled: boolean }

function fixture(overrides = {}) {
  const data = defineData({ name: '', min: 0, max: 10, enabled: false })
  const rules: ValidationRules<Values> = {
    name: { required: 'Enter a name' },
    min: { required: true },
    enabled: { required: true },
    max: { validate: (value, values) => (value < values.min ? 'Below minimum' : undefined) },
  }
  const sessions: EditorSession<Values>[] = [],
    events: string[] = []
  const editor = defineEditor({
    data,
    rules,
    target: () => document.createElement('div'),
    prepare(session) {
      sessions.push(session)
      events.push('prepare')
    },
    component(session) {
      assert.equal(data.useData(), session.data)
      events.push('mount')
      onCleanup(() => events.push('unmount'))
      return null
    },
    save() {
      events.push('save')
    },
    cancel() {
      events.push('cancel')
    },
    ...overrides,
  })
  return { ...editor, sessions, events, rules, data }
}

test('native validation and optional reactive hints agree without trapping Done', () => {
  const { data, defaults, rules, sessions, events, oneditprepare, oneditsave } = fixture()
  const node = { name: 'a', type: 'demo' }
  oneditprepare.call(node)
  const [session] = sessions
  const fields = createFields(session.data, rules)
  session.data.patch({ name: ' ', min: 11 })
  assert.equal(fields.name.error(), 'Enter a name')
  assert.equal(fields.max.error(), 'Below minimum')
  fields.max.setValue(12)
  session.data.getSnapshot()
  assert.equal(fields.max.error(), undefined)
  session.data.refs.max[1](9)
  oneditsave.call(node)
  assert.deepEqual(node, { name: ' ', type: 'demo', min: 11, max: 9, enabled: false })
  assert.equal(defaults.name.validate!.call(node, node.name), false)
  assert.equal(defaults.max.validate!.call(node, '9'), false)
  assert.equal(defaults.max.validate!.call(node, '12'), true)
  assert.equal(defaults.min.validate!.call(node, ''), false)
  assert.equal(defaults.enabled.validate!.call(node, false), true)
  assert.ok(session.signal.aborted)
  assert.deepEqual(events, ['prepare', 'mount', 'save', 'unmount'])
  assert.throws(() => data.useData())
})

test('replacement and cancellation discard drafts and ignore stale callbacks', () => {
  const { sessions, events, oneditprepare, oneditsave, oneditcancel } = fixture()
  const a = { name: 'a' },
    b = { name: 'b' }
  oneditprepare.call(a)
  sessions[0].data.set('name', 'draft')
  oneditprepare.call(b)
  oneditsave.call(a)
  assert.ok(sessions[0].signal.aborted)
  assert.equal(sessions[1].data.state.name, 'b')
  sessions[1].data.set('name', 'draft')
  oneditcancel.call(b)
  assert.deepEqual(a, { name: 'a' })
  assert.deepEqual(b, { name: 'b' })
  assert.deepEqual(events, ['prepare', 'mount', 'unmount', 'prepare', 'mount', 'cancel', 'unmount'])
  assert.ok(sessions.every(s => s.signal.aborted))
})

test('rules and hint helpers are optional', () => {
  const { defaults, oneditprepare, oneditsave, sessions } = fixture({ rules: undefined })
  const node: Partial<Values> = {}
  oneditprepare.call(node)
  sessions[0].data.set('name', 'saved')
  oneditsave.call(node)
  assert.deepEqual(defaults.name, { value: '' })
  assert.equal(node.name, 'saved')
})

test('failed preparation aborts work and failed save hooks still unmount', () => {
  for (const phase of ['prepare', 'save']) {
    let failed: EditorSession<Values> | undefined
    const { events, oneditprepare, oneditsave } = fixture({
      [phase](session: EditorSession<Values>) {
        failed = session
        throw Error('failed')
      },
    })
    const node: Partial<Values> = {}
    assert.throws(() => {
      oneditprepare.call(node)
      oneditsave.call(node)
    }, /failed/)
    assert.ok(failed?.signal.aborted)
    if (phase === 'save') assert.equal(events.at(-1), 'unmount')
  }
})
