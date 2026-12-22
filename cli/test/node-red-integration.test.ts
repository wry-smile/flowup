import { JSDOM } from 'jsdom'
import type { Server } from 'node:http'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { cp, mkdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { runBuild } from '../dist/internal.js'
import { createBuiltPackage, createTemporaryRoot, writeJson } from './helpers/fixtures'

test(
  'editor assets, independent module resources, locales, and icons load under a Node-RED admin prefix',
  {
    skip: process.env.FLOWUP_SKIP_NODE_RED_INTEGRATION
      ? 'FLOWUP_SKIP_NODE_RED_INTEGRATION is set'
      : false,
    timeout: 60_000,
  },
  async t => {
    const rootDir = await createTemporaryRoot(t, 'flowup-node-red-')
    const { distDir: nodeA } = await createBuiltPackage({
      rootDir,
      directory: 'packages/node-a',
      name: 'node-a-package',
      scope: 'node-a',
      nodes: { 'node-a': 'node-a.js' },
      files: {
        'node-a.html': [
          '<script type="text/html" data-template-name="node-a"></script>',
          '<div data-flowup="node-a">',
          '<a href="/resources/node-a-package/shared.txt">resource</a>',
          '<a href="resources/node-a-package/shared.txt">relative resource</a>',
          '<a href="resources/node-a-package/shared.txt">placeholder resource</a>',
          '</div>',
          '',
        ].join('\n'),
      },
      resources: { 'shared.txt': 'resource-from-node-a\n' },
      icons: {
        'node-a.svg': '<svg xmlns="http://www.w3.org/2000/svg"><title>node-a-icon</title></svg>\n',
      },
      locales: {
        'en-US/node-a.json': JSON.stringify({ label: 'Flowup Node A Locale' }),
      },
    })
    const { distDir: nodeB } = await createBuiltPackage({
      rootDir,
      directory: 'packages/node-b',
      name: 'node-b-package',
      scope: 'node-b',
      nodes: { 'node-b': 'node-b.js' },
      resources: { 'shared.txt': 'resource-from-node-b\n' },
    })
    const { distDir: pluginA } = await createBuiltPackage({
      rootDir,
      directory: 'packages/plugin-a',
      name: '@flowup-test/plugin-a-package',
      scope: 'plugin-a',
      plugins: { 'plugin-a': 'plugin-a.js' },
    })

    const { distDir: standaloneDistDir } = await createBuiltPackage({
      rootDir,
      directory: 'standalone/single-node',
      name: 'single-node-package',
      scope: 'single-node',
      nodes: { 'single-node': 'single-node.js' },
      resources: { 'single.txt': 'resource-from-single-package\n' },
    })
    const userDir = join(rootDir, 'node-red-user')
    const modules = join(userDir, 'node_modules')
    await mkdir(join(modules, '@flowup-test'), { recursive: true })
    await cp(nodeA, join(modules, 'node-a-package'), { recursive: true })
    await cp(nodeB, join(modules, 'node-b-package'), { recursive: true })
    await cp(pluginA, join(modules, '@flowup-test/plugin-a-package'), { recursive: true })
    await cp(standaloneDistDir, join(userDir, 'node_modules', 'single-node-package'), {
      recursive: true,
    })
    const galleryDir = resolve(import.meta.dirname, '../../examples/framework-gallery')
    const collection = await buildCollection(rootDir)
    const nodesDir = [await runBuild({ cwd: galleryDir }), collection]
    await writeJson(join(userDir, 'package.json'), {
      name: 'flowup-node-red-integration',
      version: '1.0.0',
      private: true,
      dependencies: {
        'node-a-package': '1.0.0',
        'node-b-package': '1.0.0',
        '@flowup-test/plugin-a-package': '1.0.0',
        'single-node-package': '1.0.0',
      },
    })

    const { RED, express } = await loadNodeRed()
    const app = express()
    const server = createServer(app)
    const httpAdminRoot = '/engine/1880'
    const httpNodeRoot = '/api'
    RED.init(server, {
      userDir,
      nodesDir,
      flowFile: 'flows.json',
      credentialSecret: false,
      httpAdminRoot,
      httpNodeRoot,
      logging: {
        console: {
          level: 'off',
          metrics: false,
          audit: false,
        },
      },
      editorTheme: {
        projects: { enabled: false },
      },
    })
    app.use(httpAdminRoot, RED.httpAdmin)
    app.use(httpNodeRoot, RED.httpNode)

    try {
      await listen(server)
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'EPERM') {
        if (process.env.FLOWUP_REQUIRE_NODE_RED_INTEGRATION) throw error
        t.skip('The current environment does not permit binding a local HTTP port')
        return
      }
      throw error
    }
    t.after(async () => {
      await RED.stop()
      await closeServer(server)
    })
    await RED.start()

    const address = server.address()
    assert.ok(address && typeof address === 'object')
    const origin = `http://127.0.0.1:${address.port}`
    const baseUrl = `${origin}${httpAdminRoot}`

    assert.equal(typeof RED.nodes.getType('collection-sensor'), 'function')
    const sensor = await fetchText(`${baseUrl}/nodes/instruments/sensor`)
    const script = sensor.match(/src="(resources\/instruments\/sensor\/[^"]+\.js)"/)?.[1]
    assert.ok(script)
    assert.match(await fetchText(`${baseUrl}/${script}`), /instruments\/sensor/)
    const translations = await fetchJson(`${baseUrl}/nodes/instruments/sensor/messages?lng=en-US`)
    assert.equal(translations.sensor.label, 'Sensor')
    assert.match(await fetchText(`${baseUrl}/plugins/instruments/panel`), /collection-panel/)
    assert.equal(typeof RED.nodes.getType('node-a'), 'function')
    assert.equal(typeof RED.nodes.getType('node-b'), 'function')
    assert.equal(typeof RED.nodes.getType('single-node'), 'function')
    for (const framework of ['vue', 'solid', 'react'])
      assert.equal(typeof RED.nodes.getType(`${framework}-node`), 'function')

    const nodeList = await fetchJson(`${baseUrl}/nodes`, {
      headers: { accept: 'application/json' },
    })
    assert.ok(nodeList.some((node: { module: string }) => node.module === 'node-a-package'))

    const editorConfig = await fetchText(`${baseUrl}/nodes/node-a-package/node-a`)
    assert.match(editorConfig, /data-flowup="node-a"/)
    assert.match(editorConfig, /\/resources\/node-a-package\/shared\.txt/)
    assert.match(editorConfig, /resources\/node-a-package\/shared\.txt/)
    assert.equal(editorConfig.match(/resources\/node-a-package\/shared\.txt/g)?.length, 3)

    const pluginList = await fetchJson(`${baseUrl}/plugins`, {
      headers: { accept: 'application/json' },
    })
    assert.ok(
      pluginList.some(
        (plugin: { name: string; module: string }) =>
          plugin.module === '@flowup-test/plugin-a-package' && plugin.name === 'plugin-a',
      ),
    )
    assert.ok(
      pluginList.some(
        (plugin: { name: string; module: string }) =>
          plugin.module === 'framework-gallery-gallery-plugin' && plugin.name === 'gallery-plugin',
      ),
    )
    const pluginConfig = await fetchText(
      `${baseUrl}/plugins/@flowup-test/plugin-a-package/plugin-a`,
    )
    assert.match(pluginConfig, /data-flowup-plugin="plugin-a"/)

    const messages = await fetchJson(`${baseUrl}/nodes/node-a-package/node-a/messages?lng=en-US`)
    assert.equal(messages.label, 'Flowup Node A Locale')

    const icon = await fetchText(`${baseUrl}/icons/node-a-package/node-a.svg`)
    assert.match(icon, /node-a-icon/)

    assert.equal(
      await fetchText(`${baseUrl}/resources/node-a-package/shared.txt`),
      'resource-from-node-a\n',
    )
    assert.equal(
      await fetchText(`${baseUrl}/resources/node-b-package/shared.txt`),
      'resource-from-node-b\n',
    )
    assert.equal(
      await fetchText(`${baseUrl}/resources/single-node-package/single.txt`),
      'resource-from-single-package\n',
    )

    const galleryEditor = await fetchText(
      `${baseUrl}/nodes/framework-gallery-solid-node/solid-node`,
    )
    assert.match(galleryEditor, /data-template-name="solid-node"/)
    assert.match(galleryEditor, /data-flowup-scope="framework-gallery"/)
    const galleryPlugin = await fetchText(
      `${baseUrl}/plugins/framework-gallery-gallery-plugin/gallery-plugin`,
    )
    for (const config of [galleryEditor, galleryPlugin]) {
      const script = config.match(
        /<script src="(resources\/framework-gallery-[^/"]+\/[^/"]+\/[^"]+\.js)"/,
      )?.[1]
      const style = config.match(
        /<link rel="stylesheet" href="(resources\/framework-gallery-[^/"]+\/[^/"]+\/[^"]+\.css)"/,
      )?.[1]
      assert.ok(script)
      assert.ok(style)
      const scriptUrl = new URL(script, `${baseUrl}/`)
      const styleUrl = new URL(style, `${baseUrl}/`)
      for (const [url, contentType] of [
        [scriptUrl, /javascript/],
        [styleUrl, /text\/css/],
      ] as const) {
        const response = await fetch(url)
        assert.equal(response.status, 200, url.href)
        assert.match(response.headers.get('content-type') ?? '', contentType)
        assert.ok(await response.text())
        assert.equal(
          (await fetch(new URL(url.pathname.slice(httpAdminRoot.length), origin))).status,
          404,
        )
      }
    }
    assert.match(
      await fetchText(`${baseUrl}/resources/framework-gallery-vue-node/vue-node/badge.svg`),
      /<svg/,
    )
    assert.match(await fetchText(`${baseUrl}/icons/framework-gallery-solid-node/icon.svg`), /<svg/)
    const galleryMessages = await fetchJson(
      `${baseUrl}/nodes/framework-gallery-vue-node/vue-node/messages?lng=zh-CN`,
    )
    assert.equal(galleryMessages['vue-node'].label.name, '名称')
  },
)

async function loadNodeRed() {
  const defaultRequire = createRequire(import.meta.url)
  const configuredModule = process.env.FLOWUP_NODE_RED_MODULE
  const nodeRedEntry = configuredModule
    ? defaultRequire.resolve(resolve(configuredModule))
    : defaultRequire.resolve('node-red')
  const nodeRedRequire = createRequire(nodeRedEntry)
  const imported = await import(pathToFileURL(nodeRedEntry).href)
  return {
    RED: imported.default ?? imported,
    express: nodeRedRequire('express'),
  }
}

async function fetchText(url: string, options?: RequestInit) {
  const response = await fetch(url, options)
  assert.equal(response.status, 200, `${url} returned ${response.status}`)
  return response.text()
}

async function fetchJson(url: string, options?: RequestInit) {
  return JSON.parse(await fetchText(url, options))
}

async function listen(server: Server) {
  await new Promise<void>((resolveListen, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolveListen)
  })
}

async function closeServer(server: Server) {
  if (!server.listening) return
  await new Promise<void>((resolveClose, reject) => {
    server.close(error => (error ? reject(error) : resolveClose()))
  })
}

test(
  'dev rebuilds local and cross-entry inputs, retries failures and retains the preview selection',
  { timeout: 60000, skip: !!process.env.FLOWUP_SKIP_NODE_RED_INTEGRATION },
  async t => {
    const portProbe = createServer()
    try {
      await listen(portProbe)
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'EPERM' &&
        !process.env.FLOWUP_REQUIRE_NODE_RED_INTEGRATION
      ) {
        t.skip('Local ports unavailable')
        return
      }
      throw error
    }
    const address = portProbe.address()
    assert.ok(address && typeof address === 'object')
    const port = address.port
    await closeServer(portProbe)
    const root = await createTemporaryRoot(t)
    await symlink(
      resolve(import.meta.dirname, '../../node_modules'),
      join(root, 'node_modules'),
      process.platform === 'win32' ? 'junction' : 'dir',
    )
    await writeJson(join(root, 'package.json'), { name: 'flowup-watch', version: '1.0.0' })
    const entries = {
      first: { type: 'node', clientAssets: 'external' },
      second: { type: 'node' },
      other: { type: 'node' },
    }
    await writeFile(
      join(root, 'flowup.config.mjs'),
      'export default ' +
        JSON.stringify({
          scope: 'watch',
          entries,
          nodeRed: { port, host: '127.0.0.1', safe: true },
        }),
    )
    const file = (name: string, path: string) => join(root, 'entries', name, path)
    for (const name of Object.keys(entries)) {
      await mkdir(file(name, 'client'), { recursive: true })
      await mkdir(file(name, 'runtime'))
      await writeFile(file(name, 'client/index.ts'), "console.log('client')")
      await writeFile(file(name, 'client/editor.html'), '<div>preview</div>')
      await writeFile(
        file(name, 'runtime/index.ts'),
        "export default function(RED){ RED.nodes.registerType('watch-" + name + "',function(){}) }",
      )
    }
    await writeFile(file('other', 'shared.ts'), "export const value='before'")
    await writeFile(
      file('second', 'client/index.ts'),
      "import {value} from '../../other/shared'; console.log(value)",
    )
    const child = spawn(
      process.execPath,
      [resolve(import.meta.dirname, '../dist/bin/flowup.js'), 'dev', '--entry', 'first,second'],
      { cwd: root },
    )
    let log = ''
    child.stdout.on('data', data => {
      log += data
    })
    child.stderr.on('data', data => {
      log += data
    })
    try {
      async function waitFor(text: string) {
        for (let i = 0; i < 150; i++) {
          if (log.includes(text)) return
          if (child.exitCode !== null) break
          await delay(100)
        }
        assert.fail('Missing ' + text + ' in ' + log.slice(-6000))
      }
      async function change(path: string, content: string, expected: string) {
        log = ''
        await writeFile(path, content)
        await waitFor('Server now running')
        assert.deepEqual(log.match(/Flowup rebuilding: .+/g), ['Flowup rebuilding: ' + expected])
      }
      await waitFor('Server now running')
      const dist = join(root, 'dist')
      assert.equal(existsSync(join(root, '.flowup/preview')), false)
      const base = 'http://127.0.0.1:' + port
      const preview = await fetchText(base + '/plugins/flowup-dev-preview/flowup-dev-preview')
      const { window } = new JSDOM(preview, { url: base, runScripts: 'outside-only' })
      try {
        const subscriptions: string[] = []
        Object.assign(window, {
          RED: {
            plugins: {
              registerPlugin(_name: string, plugin: { onadd(): void }) {
                plugin.onadd()
              },
            },
            comms: {
              subscribe(topic: string) {
                subscriptions.push(topic)
              },
            },
            events: {
              on(event: string) {
                subscriptions.push(event)
              },
            },
          },
        })
        const source = window.document.querySelector('script')?.textContent
        assert.ok(source)
        window.eval(source)
        assert.deepEqual(subscriptions, ['flowup/dev/ready', 'flows:loaded'])
      } finally {
        window.close()
      }
      const html = await fetchText(base + '/nodes/flowup-watch-first/first')
      const script = html.match(/<script src="(resources\/flowup-watch-first\/[^"]+\.js)"/)?.[1]
      assert.ok(script)
      log = ''
      await runBuild({ cwd: root, entry: 'other' })
      await waitFor('Server now running')
      assert.match(await fetchText(base + '/' + script), /client/)
      assert.ok(existsSync(join(root, 'dist/other/other.html')))
      assert.ok(existsSync(join(dist, 'first/first.html')))
      await writeFile(file('other', 'client/editor.html'), '<div>unrelated</div>')
      await delay(1300)
      assert.doesNotMatch(log, /Flowup rebuilding:/)
      await change(file('first', 'client/editor.html'), '<div>changed</div>', 'first')
      await change(file('other', 'shared.ts'), "export const value='after'", 'second')
      assert.match(await readFile(join(dist, 'second/second.html'), 'utf8'), /after/)
      const input = file('first', 'client/index.ts')
      log = ''
      await writeFile(input, 'const broken = ')
      await waitFor('Flowup rebuild failed')
      const response = await fetch('http://127.0.0.1:' + port + '/nodes', {
        headers: { accept: 'application/json' },
      })
      assert.equal(response.status, 200)
      await change(input, "console.log('fixed')", 'first, second')
      log = ''
      await writeFile(join(root, 'shared.ts'), 'export const refreshed=true')
      await waitFor('Flowup output unchanged')
      assert.match(log, /Flowup rebuilding: first, second/)
      assert.doesNotMatch(log, /Server now running/)
      assert.ok(existsSync(join(dist, 'other/other.html')))
    } finally {
      if (child.exitCode === null && child.signalCode === null) {
        const ended = once(child, 'exit')
        child.kill('SIGTERM')
        await ended
      }
    }
  },
)

async function buildCollection(root: string) {
  const cwd = join(root, 'instruments')
  await mkdir(cwd)
  await writeJson(join(cwd, 'package.json'), { name: 'instruments', version: '1.0.0' })
  await writeFile(
    join(cwd, 'flowup.config.mjs'),
    `export default {
    scope:'instruments', package:{mode:'collection'}, clientAssets:'external',
    entries:{ sensor:{type:'node'}, panel:{type:'plugin'} }
  }`,
  )
  for (const name of ['sensor', 'panel']) {
    const dir = join(cwd, 'entries', name)
    await mkdir(join(dir, 'runtime'), { recursive: true })
    await mkdir(join(dir, 'client'))
    await writeFile(
      join(dir, 'runtime/index.ts'),
      name === 'sensor'
        ? "export default RED => RED.nodes.registerType('collection-sensor', function(){})"
        : "export default RED => RED.plugins.registerPlugin('collection-panel',{type:'flowup-test'})",
    )
    await writeFile(join(dir, 'client/index.ts'), 'console.log(__FLOWUP_I18N_NAMESPACE__)')
    await writeFile(join(dir, 'client/editor.html'), `<div id="collection-${name}"></div>`)
  }
  const locale = join(cwd, 'entries/sensor/locales/en-US')
  await mkdir(locale, { recursive: true })
  await writeJson(join(locale, 'messages.json'), { sensor: { label: 'Sensor' } })
  const dist = await runBuild({ cwd, entry: 'sensor' })
  assert.ok(!existsSync(join(dist, 'sensor/package.json')))
  await runBuild({ cwd, entry: 'panel' })
  return dist
}
