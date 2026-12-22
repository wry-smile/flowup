import { test, after, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { JSDOM } from 'jsdom'
import type { EditableListHandle } from '../src/editable-list'
import { type ElementType, createElement as h, StrictMode, act } from 'react'

const { window } = new JSDOM('<body/>', { pretendToBeVisual: true })
for (const key of [
  'window',
  'document',
  'HTMLElement',
  'HTMLInputElement',
  'Element',
  'Node',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
])
  Reflect.set(globalThis, key, Reflect.get(window, key))
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { createRoot } = await import('react-dom/client')
const ui = await import('../src/index')
after(() => window.close())
function setup(t: TestContext) {
  const container = document.createElement('main')
  container.dataset.flowupScope = 'demo'
  container.dataset.fuiTheme = 'dark'
  document.body.append(container)
  const root = createRoot(container)
  const events: unknown[] = []
  const emit = (value: unknown) => events.push(value)
  function render(Component: ElementType, props: Record<string, unknown>) {
    act(() => root.render(h(StrictMode, null, h(Component, { onChange: emit, ...props }))))
  }
  t.after(() => {
    act(() => root.unmount())
    container.remove()
    assert.equal(document.querySelector('[data-fui-root]'), null)
  })
  return { events, render }
}
const get = (selector: string) => document.querySelector<HTMLElement>(selector)!
const getInput = () => document.querySelector('input')!
function click(selector: string) {
  act(() => get(selector).click())
}
function type(selector: string, value: string) {
  const input = get(selector)
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')!.set!.call(input, value)
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
}
function key(target: EventTarget | null, key: string) {
  act(() =>
    target!.dispatchEvent(
      new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    ),
  )
}
const options = [
  { value: 0, label: 'Zero', serial: 'a' },
  { value: 1, label: 'One', disabled: true },
  { value: false, label: 'False', serial: 'b' },
]
const trigger = '[aria-haspopup]'
test('controlled resets are silent and defaults apply once', t => {
  const { render, events } = setup(t)
  render(ui.TextInput, { value: 'saved', defaultValue: 'default' })
  render(ui.TextInput, { value: undefined, defaultValue: 'default' })
  assert.equal(getInput().value, '')
  assert.equal(events.length, 0)
  type('input', 'draft')
  assert.equal(getInput().value, '')
  render(ui.Textarea, {
    defaultValue: 'local',
    clearable: true,
    onClear: () => events.push('clear'),
  })
  type('textarea', 'edited')
  render(ui.Textarea, {
    defaultValue: 'other',
    clearable: true,
    onClear: () => events.push('clear'),
  })
  assert.equal(document.querySelector('textarea')!.value, 'edited')
  click('[aria-label="Clear value"]')
  assert.deepEqual(events, ['draft', 'edited', '', 'clear'])
})
test('zero, precision, step and null are distinct', t => {
  const { render, events } = setup(t)
  render(ui.InputNumber, { defaultValue: 0, precision: 2 })
  assert.equal(getInput().value, '0')
  click('[aria-label="Increase value"]')
  type('input', '1.236')
  type('input', '')
  assert.deepEqual(events, [0.01, 1.24, null])
})
test('checked ownership, disabled options and multiple values', t => {
  const { render, events } = setup(t)
  render(ui.Switch, { checked: false, label: 'Power' })
  click('input')
  assert.equal(getInput().checked, false)
  render(ui.CheckboxGroup, { options })
  click('input')
  click('label:nth-child(2) input')
  click('label:nth-child(3) input')
  assert.deepEqual(events, [true, [0], [0, false]])
})
test('select preserves identity and clear order, scopes portals and restores focus', t => {
  const { render, events } = setup(t)
  render(ui.Select, {
    options,
    placeholder: 'Empty',
    clearable: true,
    onSelect: (o: unknown) => events.push(o),
    onClear: () => events.push('clear'),
  })
  assert.match(get(trigger).textContent, /Empty/)
  get(trigger).focus()
  click(trigger)
  assert.equal(get('[data-fui-root]').dataset.flowupScope, 'demo')
  assert.equal(get('[data-fui-root]').dataset.fuiTheme, 'dark')
  key(document.activeElement, 'ArrowDown')
  assert.equal(document.activeElement!.textContent, 'False')
  act(() => (document.activeElement as HTMLElement).click())
  assert.equal(document.activeElement, get(trigger))
  assert.equal(events[1], options[2])
  click('[aria-label="Clear selection"]')
  assert.deepEqual(events, [false, options[2], null, 'clear'])
  click(trigger)
  key(document, 'Escape')
  assert.equal(get('[role=listbox]'), null)
})
test('search and multiple selection retain typed keys', t => {
  const { render, events } = setup(t)
  render(ui.SearchSelect, { options })
  click(trigger)
  assert.equal(document.activeElement, get('input'))
  type('input', ' ZERO ')
  key(get('input'), 'Enter')
  render(ui.MultiSelect, { options })
  click(trigger)
  click('[role=option]')
  click('[role=option]:last-child')
  assert.deepEqual(events, [0, [0], [0, false]])
})
test('tree filtering preserves parents and leaf values', t => {
  const { render, events } = setup(t)
  render(ui.TreeSelect, {
    options: [{ label: 'Group', value: 'root', children: options }],
    allowBranchSelection: false,
  })
  click(trigger)
  type('input', 'zero')
  click('[role=group] [role=treeitem]')
  assert.deepEqual(events, [0])
  assert.match(get(trigger).textContent, /Group \/ Zero/)
})
test('obsolete searches cannot overwrite results and close aborts pending work', async t => {
  const { render } = setup(t)
  const requests: { q: string; signal: AbortSignal; resolve: (values: typeof options) => void }[] =
    []
  render(ui.AsyncSearchSelect, {
    debounceMs: 0,
    loadOptions: (q: string, signal: AbortSignal) =>
      new Promise<typeof options>(resolve => requests.push({ q, signal, resolve })),
  })
  click(trigger)
  await act(() => wait(10))
  type('input', 'new')
  await act(() => wait(10))
  assert.equal(requests[0].signal.aborted, true)
  await act(async () => requests.at(-1)!.resolve([options[2]]))
  await act(async () => requests[0].resolve([options[0]]))
  assert.equal(get('[role=option]').textContent, 'False')
  type('input', 'pending')
  await act(() => wait(10))
  key(document, 'Escape')
  assert.equal(requests.at(-1)!.signal.aborted, true)
})
test('disabling an open selector removes the host without reopening on enable', t => {
  const { render, events } = setup(t)
  render(ui.Select, { options })
  click(trigger)
  render(ui.Select, { options, disabled: true })
  assert.equal(get('[data-fui-root]'), null)
  render(ui.Select, { options })
  assert.equal(get(trigger).getAttribute('aria-expanded'), 'false')
  assert.equal(events.length, 0)
})
test('only the top layer consumes Escape when another editor dialog is open', async t => {
  const { mountOverlay } = await import('../src/browser/overlay')
  const { render } = setup(t)
  let dismissed = 0
  const layer = mountOverlay(get('main'), () => dismissed++, undefined, true)
  try {
    render(ui.SearchSelect, { options })
    click(trigger)
    key(document, 'Escape')
    assert.equal(dismissed, 0)
    assert.equal(get('[role=listbox]'), null)
    key(document, 'Escape')
    assert.equal(dismissed, 1)
  } finally {
    layer.dispose()
  }
})
test('grouped text, range, radio and segmented changes preserve their domain', t => {
  const { render, events } = setup(t)
  render(ui.InputGroup, { prefix: 'msg.' })
  type('input', 'payload')
  render(ui.RangeInput, { min: 0, max: 10 })
  type('input', '4')
  render(ui.RadioGroup, { name: 'mode', options })
  click('label:nth-child(3) input')
  render(ui.Segmented, { options })
  click('button')
  assert.deepEqual(events, ['payload', 4, false, 0])
})

test('date-time changes stay in the panel until Done and Escape discards them', t => {
  const { render, events } = setup(t)
  render(ui.DateTimePicker, { mode: 'datetime', defaultValue: '2026-10-19 09:30:15' })
  click(trigger)
  key(get('[aria-label="Hour"]'), 'ArrowDown')
  key(document.body, 'Escape')
  assert.equal(events.length, 0)
  click(trigger)
  assert.equal(get('[aria-label="Hour"]').getAttribute('aria-valuenow'), '9')
  key(get('[aria-label="Minute"]'), 'ArrowDown')
  act(() =>
    Array.from(document.querySelectorAll<HTMLElement>('[role=dialog] button'))
      .find(b => b.textContent === 'Done')!
      .click(),
  )
  assert.deepEqual(events, ['2026-10-19 09:31:15'])
})

test('editable list keeps keyed rows and supports filtering, sorting and minimum size', t => {
  const { render, events } = setup(t)
  const ref: { current: EditableListHandle<{ id: number }> | null } = { current: null }
  const items = [{ id: 2 }, { id: 1 }]
  const props = {
    ref,
    items,
    itemKey: (item: { id: number }) => item.id,
    renderItem: ({ item }: { item: { id: number } }) => String(item.id),
    minItems: 1,
  }
  render(ui.EditableList, props)
  const first = get('li')
  render(ui.EditableList, { ...props, items: [...items].reverse() })
  assert.equal(document.querySelectorAll('li')[1], first)
  act(() => ref.current!.sort((a, b) => b.id - a.id))
  assert.deepEqual(events.at(-1), items)
  act(() =>
    assert.equal(
      ref.current!.filter(item => item.id === 1),
      1,
    ),
  )
  assert.equal(document.querySelectorAll('li').length, 1)
  act(() => ref.current!.empty())
  assert.equal(ref.current!.length(), 1)
})

test('typed input changes type and value together', t => {
  const { render } = setup(t)
  const calls: unknown[][] = []
  render(ui.TypedInput, { defaultValue: '42', onChange: (...args: unknown[]) => calls.push(args) })
  click(trigger)
  act(() => document.querySelectorAll<HTMLElement>('[role=option]')[1].click())
  assert.deepEqual(calls, [[42, 'num']])
})
test('code editor syncs controlled values without echo and releases each editor', t => {
  let change!: () => void,
    value = '',
    created = 0,
    destroyed = 0
  Object.assign(globalThis, {
    RED: {
      editor: {
        createEditor(options: { element?: HTMLElement | null; id: string; value: string }) {
          // Node-RED resolves the element, then copies enumerable options into Monaco.
          options.element = options.element || document.getElementById(options.id)
          assert.ok(options.element?.isConnected)
          function clone(value: unknown): unknown {
            if (!value || typeof value !== 'object') return value
            return Object.fromEntries(
              Object.entries(value).map(([key, item]) => [key, clone(item)]),
            )
          }
          const config = clone({ ...options })
          created++
          assert.ok(
            config &&
              typeof config === 'object' &&
              'value' in config &&
              typeof config.value === 'string',
          )
          value = config.value
          return {
            on(_: string, cb: () => void) {
              change = cb
            },
            getValue: () => value,
            setValue(next: string) {
              value = next
              change()
            },
            destroy() {
              destroyed++
            },
          }
        },
      },
    },
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'RED')
  })
  const { render, events } = setup(t)
  render(ui.CodeEditor, { value: 'one' })
  render(ui.CodeEditor, { value: 'two' })
  assert.equal(value, 'two')
  assert.equal(events.length, 0)
  value = 'three'
  change()
  assert.deepEqual(events, ['three'])
  render(ui.Loading, {})
  assert.equal(created, destroyed)
})
test('Escape closes the innermost overlay first', t => {
  const { render } = setup(t)
  let closed = 0
  render(ui.Dialog, {
    open: true,
    title: 'Outer',
    onClose: () => closed++,
    children: h(ui.Popover, { trigger: 'Show', children: 'Inner' }),
  })
  click(trigger)
  assert.equal(document.querySelectorAll('[role=dialog]').length, 2)
  key(document.body, 'Escape')
  assert.equal(closed, 0)
  key(document.body, 'Escape')
  assert.equal(closed, 1)
})

test('dragging a list handle previews order, Escape restores and drop commits once', t => {
  const { render, events } = setup(t)
  const items = [{ id: 1 }, { id: 2 }]
  render(ui.EditableList, {
    defaultItems: items,
    sortable: true,
    renderItem: ({ item }: { item: { id: number } }) => String(item.id),
  })
  const send = (target: EventTarget | null, name: string) =>
    act(() => target!.dispatchEvent(new window.Event(name, { bubbles: true, cancelable: true })))
  function move() {
    const row = get('li:last-child')
    send(row.querySelector('[data-editable-handle]'), 'pointerdown')
    send(row, 'dragstart')
    send(get('li:first-child'), 'dragover')
    assert.equal(get('li:first-child'), row)
  }
  move()
  key(document.body, 'Escape')
  assert.equal(events.length, 0)
  assert.match(get('li:first-child').textContent, /1/)
  move()
  send(get('ol'), 'drop')
  assert.deepEqual(events, [[items[1], items[0]]])
})
