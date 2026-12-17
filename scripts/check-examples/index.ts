import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { runBuild } from '../../cli/dist/internal.js'

const require = createRequire(import.meta.url)
const rootDir = resolve(import.meta.dirname, '../../examples')
type RuntimeMessage = { payload: unknown; [key: string]: unknown }
type RuntimeCallback = (...args: any[]) => void
type RuntimeNode = {
  status(value: unknown): void
  on(event: string, handler: RuntimeCallback): void
}
type RuntimeConstructor = (this: RuntimeNode, config: { name?: string }) => void

async function verifyModule(dir: string, group: string, id: string, stem: string) {
  const pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
  assert.equal(pkg.type, 'commonjs')
  assert.deepEqual(pkg['node-red'][group], { [stem]: stem + '.js' })
  assert.equal(pkg.main, './' + stem + '.js')
  assert.ok((await readFile(join(dir, stem + '.js'))).length)
  const html = await readFile(join(dir, stem + '.html'), 'utf8')
  assert.ok(html.includes(id), id)
  return html
}
for (const type of ['node', 'plugin']) {
  const name = 'simple-' + type
  const output = await runBuild({ cwd: join(rootDir, name) })
  await verifyModule(output, type + 's', name, name)
}
const gallery = await runBuild({ cwd: join(rootDir, 'framework-gallery') })
const registered = new Map<string, RuntimeConstructor>()
const styles: string[] = []
for (const name of ['vue-node', 'solid-node', 'react-node', 'gallery-plugin']) {
  const dir = join(gallery, name)
  const id = 'framework-gallery-' + name
  const plugin = name === 'gallery-plugin'
  const html = await verifyModule(dir, plugin ? 'plugins' : 'nodes', id, name)
  const resources = join(dir, 'resources', name)
  const files = await readdir(resources)
  for (const file of files.filter(file => file.endsWith('.css') || file.endsWith('.js'))) {
    assert.ok(html.includes('resources/' + id + '/' + name + '/' + file))
    if (file.endsWith('.css')) {
      const style = await readFile(join(resources, file), 'utf8')
      styles.push(style)
      if (name === 'react-node') {
        assert.match(style, /--fui-control-height/)
        assert.match(style, /z-50/, 'UnoCSS must scan the shared popup styles')
        assert.match(style, /31px/, 'Missing shared option height')
      }
    }
  }
  assert.match(await readFile(join(dir, 'icons/icon.svg'), 'utf8'), /<svg/)
  assert.match(await readFile(join(resources, 'badge.svg'), 'utf8'), /<svg/)
  if (name === 'vue-node' || plugin)
    assert.match(await readFile(join(resources, 'example.json'), 'utf8'), /"features"/)
  for (const locale of ['en-US', 'zh-CN']) {
    const messages = JSON.parse(
      await readFile(join(dir, 'locales', locale, name + '.json'), 'utf8'),
    )
    assert.ok(messages[name])
    if (!plugin) assert.ok(messages[name].title)
    if (!plugin && locale === 'zh-CN') assert.equal(messages[name].label.name, '名称')
  }
  if (plugin) continue
  assert.match(html, /data-flowup-scope="framework-gallery"/)
  assert.match(
    await readFile(join(dir, 'locales/en-US', name + '.html'), 'utf8'),
    new RegExp(`data-help-name="${name}"`),
  )
  require(join(dir, name + '.js'))({
    nodes: {
      registerType(type: string, constructor: RuntimeConstructor) {
        assert.equal(type, name)
        registered.set(type, constructor)
      },
      createNode() {},
    },
  })
}
const css = styles.join('\n')
for (const utility of [
  'bg-indigo-100',
  'bg-indigo-50',
  'bg-rose-50',
  'bg-amber-50',
  'hover\\:bg-indigo-500',
  'hover\\:bg-slate-50',
  'hover\\:bg-amber-50',
]) {
  assert.ok(css.includes(utility), `Missing generated utility: ${utility}`)
}
assert.equal(registered.size, 3)
const handlers = new Map<string, RuntimeCallback>()
const instance: RuntimeNode = {
  status(value) {
    assert.deepEqual(value, { fill: 'green', shape: 'dot', text: 'normal' })
  },
  on(event: string, handler: RuntimeCallback) {
    handlers.set(event, handler)
  },
}
const vueNode = registered.get('vue-node')
assert.ok(vueNode)
vueNode.call(instance, { name: 'sample' })
let sent: RuntimeMessage | undefined
const inputHandler = handlers.get('input')
assert.ok(inputHandler)
inputHandler(
  { payload: 'hello' },
  (message: RuntimeMessage) => {
    sent = message
  },
  () => {},
)
assert.ok(sent)
const tracedPayload = sent.payload as {
  payload: unknown
  framework: string
  traceId: string
  receivedAt: string
}
assert.equal(tracedPayload.payload, 'hello')
assert.equal(tracedPayload.framework, 'vue')
assert.match(tracedPayload.traceId, /^[\w-]{8}$/)
assert.ok(Number.isFinite(Date.parse(tracedPayload.receivedAt)))
console.log('Verified three example projects and six Node-RED modules.')
