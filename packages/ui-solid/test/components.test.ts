import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'
import { build } from 'vite'
import solid from '@solidjs/vite-plugin'

const result = await build({
  configFile: false,
  logLevel: 'error',
  plugins: [solid()],
  build: {
    write: false,
    minify: false,
    lib: {
      entry: resolve(import.meta.dirname, 'fixture.tsx'),
      name: 'Controls',
      formats: ['iife'],
    },
  },
})
assert.ok(Array.isArray(result))
const [bundle] = result
function setup(t: TestContext) {
  const { window } = new JSDOM('<main data-flowup-scope="node" data-fui-theme="dark"></main>', {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  })
  const doc = window.document
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  const ui = window.eval(
    bundle.output.find(file => file.type === 'chunk')!.code + '\n;Controls',
  ) as typeof import('./fixture')
  const events: unknown[] = []
  const app = ui.mount(doc.querySelector<HTMLElement>('main')!!, value => events.push(value))
  t.after(() => {
    app.dispose()
    window.close()
  })
  ui.flush()
  return { doc, window, events, ...app, flush: ui.flush }
}
test('text and numeric controls preserve zero and clear explicitly', t => {
  const { doc, events, flush, window } = setup(t)
  const input = doc.querySelector<HTMLInputElement>('input[type=number]')!
  assert.equal(input.value, '0')
  assert.equal(doc.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked, false)
  doc.querySelector<HTMLElement>('[aria-label="Clear value"]')!.click()
  input.value = ''
  input.dispatchEvent(new window.Event('input', { bubbles: true }))
  flush()
  assert.deepEqual(events, ['', null])
})
test('external list changes reuse keyed rows without emitting edits', t => {
  const { doc, events, flush, setItems } = setup(t)
  const row = doc.querySelector<HTMLElement>('[data-row]')!
  assert.equal(row.textContent, 'initial')
  setItems([
    { id: 2, text: 'new' },
    { id: 1, text: 'updated' },
  ])
  flush()
  assert.equal(doc.querySelectorAll('[data-row]')[1], row)
  assert.equal(row.textContent, 'updated')
  setItems([])
  flush()
  assert.equal(doc.querySelector('[data-row]'), null)
  assert.deepEqual(events, [])
})
test('nested overlays retain scope, typed selection and focus', async t => {
  const { doc, events, flush, window } = setup(t)
  const launch = doc.querySelector<HTMLElement>('#launch')!
  const escape = () => {
    doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    flush()
  }
  launch.focus()
  launch.click()
  flush()
  await Promise.resolve()
  const select = doc.querySelector<HTMLElement>('[role=dialog] [aria-haspopup=listbox]')!
  assert.equal(select.textContent.trim(), 'Empty')
  select.focus()
  select.click()
  flush()
  const option = doc.querySelector<HTMLElement>('[role=option]')!
  assert.equal(option.closest<HTMLElement>('[data-flowup-scope]')!.dataset.flowupScope, 'node')
  assert.equal(option.closest<HTMLElement>('[data-fui-theme]')!.dataset.fuiTheme, 'dark')
  option.click()
  flush()
  doc.querySelector<HTMLElement>('[aria-label="Clear selection"]')!.click()
  flush()
  assert.deepEqual(events, [false, 42, null])
  select.focus()
  select.click()
  flush()
  select.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
  await Promise.resolve()
  assert.equal(doc.activeElement, doc.querySelector<HTMLElement>('[role=option]')!)
  escape()
  assert.equal(doc.querySelector('[role=listbox]'), null)
  assert.equal(doc.activeElement, select)
  escape()
  assert.equal(doc.querySelector('[data-fui-root]'), null)
  assert.equal(doc.activeElement, launch)
})

test('parent resets a controlled field without triggering onChange', t => {
  const { doc, setControlled, flush, events } = setup(t)
  const field = doc.querySelector<HTMLInputElement>('#controlled')!
  assert.equal(field.value, 'saved')
  setControlled(undefined)
  flush()
  assert.equal(field.value, '')
  assert.deepEqual(events, [])
})
test('outside clicks cancel remote searches and remove portal hosts', t => {
  const { doc, window, requests, flush } = setup(t)
  doc.querySelector<HTMLElement>('#remote button')!.click()
  flush()
  assert.equal(requests[0].aborted, false)
  doc.body.dispatchEvent(new window.Event('pointerdown', { bubbles: true }))
  flush()
  assert.equal(requests[0].aborted, true)
  assert.equal(doc.querySelector('[data-fui-root]'), null)
})

test('drag cancellation rolls back and a valid drop emits once', t => {
  const { doc, window, setItems, flush, events } = setup(t)
  window.HTMLElement.prototype.scrollIntoView = () => {}
  setItems([
    { id: 1, text: 'A' },
    { id: 2, text: 'B' },
  ])
  flush()
  const labels = () =>
    Array.from(doc.querySelectorAll('[data-row]'), row => row.textContent).join('')
  const send = (target: EventTarget, type: string) =>
    target.dispatchEvent(new window.Event(type, { bubbles: true, cancelable: true }))
  function drag() {
    const [first, second] = doc.querySelectorAll('li[draggable=true]')
    send(second.querySelector('[data-editable-handle]')!, 'pointerdown')
    send(second, 'dragstart')
    send(first, 'dragover')
    flush()
    assert.equal(labels(), 'BA')
    return first
  }
  drag()
  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  flush()
  assert.equal(labels(), 'AB')
  assert.equal(events.length, 0)
  send(drag(), 'drop')
  flush()
  assert.equal(events.length, 1)
  assert.ok(Array.isArray(events[0]))
  assert.equal(Array.from(events[0], item => item.text).join(''), 'BA')
})
