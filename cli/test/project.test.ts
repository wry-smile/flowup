import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, realpath, readFile, symlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import test from 'node:test'
import { runBuild } from '../dist/internal.js'
import {
  createBuildFixture,
  createTemporaryRoot,
  writeJson,
  snapshotDirectory,
} from './helpers/fixtures'

const exec = promisify(execFile)
const cli = resolve(import.meta.dirname, '../dist/bin/flowup.js')
async function configure(cwd: string, options: object) {
  await writeFile(
    join(cwd, 'flowup.config.mjs'),
    'export default ' + JSON.stringify({ scope: 'demo', ...options }),
  )
}
const sensor = { type: 'node', root: '.', runtime: 'runtime/index.js', client: 'client/index.js' }

test('new workspace projects keep one module stable when adding a plugin', async t => {
  const root = await createTemporaryRoot(t)
  await writeFile(join(root, 'pnpm-workspace.yaml'), 'packages: ["demo"]')
  const cwd = join(root, 'demo')
  await exec(process.execPath, [cli, 'gen', 'package', 'demo', '--non-interactive'], { cwd: root })
  const pkg = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'))
  assert.match(pkg.devDependencies['@wry-smile/flowup'], /^\^\d/)
  await symlink(
    resolve(import.meta.dirname, '../../examples/framework-gallery/node_modules'),
    join(cwd, 'node_modules'),
    'dir',
  )
  async function add(type: string, name: string) {
    await exec(
      process.execPath,
      [
        cli,
        'gen',
        'add',
        type,
        name,
        '--framework',
        'vue',
        '--unocss=false',
        '--locales',
        'en-US',
        '--non-interactive',
      ],
      { cwd },
    )
    assert.ok(existsSync(join(cwd, 'entries', name, 'runtime/index.ts')))
    await runBuild({ cwd })
  }
  await add('node', 'sensor')
  const dir = join(cwd, 'dist/sensor')
  const before = await snapshotDirectory(dir)
  const manifest = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
  assert.equal(manifest.name, 'demo-sensor')
  assert.deepEqual(manifest['node-red'].nodes, { sensor: 'sensor.js' })
  assert.ok(existsSync(join(dir, 'sensor.js')))
  await add('plugin', 'panel')
  assert.deepEqual(await snapshotDirectory(dir), before)
  const plugin = JSON.parse(await readFile(join(cwd, 'dist/panel/package.json'), 'utf8'))
  assert.deepEqual(plugin['node-red'].plugins, { panel: 'panel.js' })
  assert.ok(existsSync(join(cwd, 'dist/panel/panel.html')))
})

test('explicit entries control selection, custom output and module metadata', async t => {
  const cwd = await createTemporaryRoot(t)
  await createBuildFixture({ rootDir: cwd })
  await writeJson(join(cwd, 'package.json'), {
    name: 'demo',
    'node-red': { nodes: { old: 'wrong.js' } },
    dependencies: { shared: 'workspace:*', other: 'catalog:' },
  })
  await configure(cwd, {
    outDir: 'release/build',
    entries: { sensor: { ...sensor, output: 'devices/temperature' } },
  })
  for (let i = 0; i < 2; i++) {
    const output = await runBuild({ cwd })
    const dir = join(output, 'devices')
    const pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
    assert.deepEqual(pkg['node-red'].nodes, { sensor: 'temperature.js' })
    assert.equal(pkg.main, './temperature.js')
    for (const ext of ['js', 'html']) assert.ok(existsSync(join(dir, 'temperature.' + ext)))
    assert.equal(existsSync(join(cwd, 'dist')), false)
  }
})

test('duplicate IDs, source directories, symlinks and unknown output are protected', async t => {
  const cwd = await createTemporaryRoot(t)
  await createBuildFixture({ rootDir: cwd })
  await configure(cwd, {
    entries: { sensor, panel: { ...sensor, type: 'plugin', nodeRedName: 'sensor' } },
  })
  await assert.rejects(runBuild({ cwd }), /duplicate Node-RED name/)
  await mkdir(join(cwd, 'notes'))
  await writeFile(join(cwd, 'notes/data'), 'keep')
  await symlink(join(cwd, 'notes'), join(cwd, 'alias'), 'dir')
  for (const outDir of [
    '.',
    '..',
    'client',
    'runtime',
    'entries',
    'node_modules',
    '.flowup',
    'notes',
    'alias',
    'preview',
  ]) {
    await configure(cwd, { outDir, nodeRed: { userDir: 'preview' }, entries: { sensor } })
    await assert.rejects(runBuild({ cwd }), /Unsafe|Refusing/)
    assert.equal(await readFile(join(cwd, 'notes/data'), 'utf8'), 'keep')
    assert.ok(existsSync(join(cwd, 'client/index.js')))
  }
})

test('selective build preserves siblings, skips broken inputs and rolls back failed selections', async t => {
  const cwd = await createTemporaryRoot(t)
  await createBuildFixture({ rootDir: cwd })
  const entries = {
    sensor: { ...sensor, output: 'nested/sensor/input' },
    panel: { ...sensor, type: 'plugin', output: 'nested/panel/main' },
  }
  await configure(cwd, { entries })
  const dir = await runBuild({ cwd })
  const panel = join(dir, 'nested/panel')
  const before = await snapshotDirectory(panel)
  entries.panel.runtime = 'missing.js'
  await configure(cwd, { entries })
  await writeFile(
    join(cwd, 'runtime/index.js'),
    "export default function(){ console.log('updated') }",
  )
  await exec(process.execPath, [cli, 'build', '--entry', 'sensor'], { cwd })
  assert.deepEqual(await snapshotDirectory(panel), before)
  assert.match(await readFile(join(dir, 'nested/sensor/input.js'), 'utf8'), /updated/)
  const snapshot = await snapshotDirectory(dir)
  await writeFile(
    join(cwd, 'runtime/index.js'),
    "export default function(){ console.log('changed') }",
  )
  await assert.rejects(runBuild({ cwd, entry: 'sensor,panel' }), /missing.js/)
  await assert.rejects(runBuild({ cwd, entry: 'sensor,typo' }), /Unknown entry: typo/)
  await assert.rejects(runBuild({ cwd, entry: '' }), /Unknown entry/)
  assert.deepEqual(await snapshotDirectory(dir), snapshot)
  const partial = await runBuild({ cwd, entry: 'sensor', mode: 'runtime' })
  assert.ok(existsSync(join(partial, 'nested/sensor/input.js')))
  assert.equal(existsSync(join(partial, 'nested/panel')), false)
  assert.deepEqual(await snapshotDirectory(dir), snapshot)
})

test('inspect resolves the nearest config without creating output', async t => {
  const root = await createTemporaryRoot(t)
  const cwd = join(await realpath(root), 'sub')
  await createBuildFixture({ rootDir: cwd })
  await writeFile(join(root, 'flowup.config.ts'), "throw Error('wrong config')")
  await configure(cwd, { entries: { sensor, panel: { ...sensor, type: 'plugin' } } })
  const { stdout } = await exec(process.execPath, [cli, 'inspect', '--json', '--entry', 'panel'], {
    cwd,
  })
  const report = JSON.parse(stdout)
  assert.equal(report.entries.length, 1)
  assert.equal(report.entries[0].nodeRedName, 'panel')
  assert.equal(report.entries[0].type, 'plugin')
  assert.equal(report.entries[0].output.editor, join(cwd, 'dist/panel/panel.html'))
  assert.equal(existsSync(join(cwd, 'dist')), false)
  assert.equal(existsSync(join(cwd, '.flowup')), false)
})

test('default dist refuses unrelated files', async t => {
  const cwd = await createTemporaryRoot(t)
  await createBuildFixture({ rootDir: cwd })
  await mkdir(join(cwd, 'dist'))
  await writeFile(join(cwd, 'dist/notes.txt'), 'keep')
  await assert.rejects(runBuild({ cwd }), /Refusing/)
  assert.equal(await readFile(join(cwd, 'dist/notes.txt'), 'utf8'), 'keep')
})

test('resource roots and locale files cannot import symlink targets', async t => {
  const cwd = await createTemporaryRoot(t)
  const external = await createTemporaryRoot(t)
  await createBuildFixture({ rootDir: cwd })
  await writeFile(join(external, 'secret.json'), '{"secret":"private"}')
  await symlink(external, join(cwd, 'resources'), 'dir')
  await mkdir(join(cwd, 'locales/en-US'), { recursive: true })
  await symlink(join(external, 'secret.json'), join(cwd, 'locales/en-US/messages.json'))
  const dir = await runBuild({ cwd })
  assert.equal(existsSync(join(dir, 'resources/secret.json')), false)
  assert.equal(existsSync(join(dir, 'locales/en-US/fixture-node.json')), false)
  await configure(cwd, { entries: { sensor: { ...sensor, assets: 'resources' } } })
  await assert.rejects(runBuild({ cwd }), /Unsafe asset directory/)
})

test('Vite layers merge per entry and phase with isolated plugin instances', async t => {
  const cwd = await createTemporaryRoot(t)
  await createBuildFixture({ rootDir: cwd })
  await writeFile(
    join(cwd, 'flowup.config.mjs'),
    `
    const entry = ${JSON.stringify(sensor)}
    const layer = value => ({ define: { VALUE: JSON.stringify(value) } })
    export default {
      scope: 'demo',
      vite: {
        shared: ({name, mode, type}) => {
          let used = false
          return {
            ...layer('shared'),
            plugins: [{
              name: 'verify',
              configResolved(config) {
                const expected = name === 'panel' ? (mode === 'runtime' ? 'local' : 'editor') :
                  (mode === 'runtime' ? 'runtime' : 'shared')
                if (used || config.define.VALUE !== JSON.stringify(expected) ||
                    (type === 'plugin') !== (name === 'panel')) throw Error('incorrect layer')
                used = true
              }
            }]
          }
        },
        runtime: layer('runtime')
      },
      entries: {
        sensor: entry,
        panel: { ...entry, type: 'plugin', clientAssets: 'external',
          vite: { shared: layer('local'), editor: () => layer('editor') } }
      }
    }`,
  )
  const dir = await runBuild({ cwd })
  assert.match(await readFile(join(dir, 'panel/panel.html'), 'utf8'), /resources\/[^/]+\/panel\//)
  assert.doesNotMatch(await readFile(join(dir, 'sensor/sensor.html'), 'utf8'), /resources\//)
})

test('entry concurrency is bounded and CLI overrides the project', async t => {
  const cwd = await createTemporaryRoot(t)
  await createBuildFixture({ rootDir: cwd })
  const log = join(cwd, 'active')
  await writeFile(
    join(cwd, 'flowup.config.mjs'),
    `
    import { writeFileSync } from 'node:fs'
    let active = 0, peak = 0
    const entry = ${JSON.stringify(sensor)}
    export default {
      scope: 'demo', concurrency: 2, entries: { a: entry, b: entry, c: entry },
      vite: { runtime: () => ({ plugins: [{
        name: 'counter',
        async buildStart() {
          peak = Math.max(peak, ++active)
          await new Promise(resolve => setTimeout(resolve, 60))
        },
        closeBundle() { active--; writeFileSync(${JSON.stringify(log)}, String(peak)) }
      }] }) }
    }`,
  )
  await exec(process.execPath, [cli, 'build'], { cwd })
  assert.equal(await readFile(log, 'utf8'), '2')
  const before = await snapshotDirectory(join(cwd, 'dist'))
  await exec(process.execPath, [cli, 'build', '--concurrency', '1'], { cwd })
  assert.equal(await readFile(log, 'utf8'), '1')
  assert.deepEqual(await snapshotDirectory(join(cwd, 'dist')), before)
  for (const concurrency of [0, -1, 1.5, NaN])
    await assert.rejects(runBuild({ cwd, concurrency }), /positive integer/)
})

test('a failed worker stops scheduling and waits for active writers before rollback', async t => {
  const cwd = await createTemporaryRoot(t)
  await createBuildFixture({ rootDir: cwd })
  const dir = await runBuild({ cwd })
  const before = await snapshotDirectory(dir)
  const log = join(cwd, 'events')
  await writeFile(
    join(cwd, 'flowup.config.mjs'),
    `
    import { appendFileSync } from 'node:fs'
    const entry = ${JSON.stringify(sensor)}
    export default {
      scope: 'demo', entries: { a: entry, b: entry, c: entry },
      vite: { runtime: ({name}) => {
        if (name === 'a') throw Error('broken')
        return { plugins: [{
          name: 'slow',
          async writeBundle() {
            await new Promise(resolve => setTimeout(resolve, 80))
            appendFileSync(${JSON.stringify(log)},name)
          }
        }] }
      } }
    }`,
  )
  await assert.rejects(runBuild({ cwd }), /build a: .*broken/)
  assert.equal(await readFile(log, 'utf8'), 'b')
  assert.deepEqual(await snapshotDirectory(dir), before)
})
