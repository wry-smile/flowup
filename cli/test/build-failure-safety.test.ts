import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, symlink, utimes, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import { commitStagedDirectory, createStagingDir, runBuild } from '../dist/internal.js'
import {
  createBuildFixture,
  createTemporaryRoot,
  snapshotDirectory,
  writeJson,
} from './helpers/fixtures'

test('build failures leave the previous dist byte-for-byte unchanged', async t => {
  const scenarios = [
    { name: 'runtime build failure', runtime: false, editor: true },
    { name: 'editor build failure', runtime: true, editor: false },
    { name: 'invalid editor assets', runtime: true, editor: true, invalidAssets: true },
  ]

  for (const scenario of scenarios) {
    await t.test(scenario.name, async () => {
      const rootDir = await createTemporaryRoot(t, 'flowup-build-failure-')
      await createBuildFixture({ rootDir })
      await runBuild({ cwd: rootDir })
      if (!scenario.runtime) await rm(join(rootDir, 'runtime/index.js'))
      if (!scenario.editor) await rm(join(rootDir, 'client/index.js'))
      if (scenario.invalidAssets) await writeFile(join(rootDir, 'resources'), 'not-a-directory')
      const distDir = join(rootDir, 'dist')
      await mkdir(join(distDir, 'nested'), { recursive: true })
      await writeFile(join(distDir, 'state.txt'), 'known-good\n', 'utf8')
      await writeFile(join(distDir, 'nested/data.bin'), Buffer.from([0, 1, 2, 255]))
      const before = await snapshotDirectory(distDir)

      await assert.rejects(runBuild({ cwd: rootDir, mode: 'all' }))

      assert.deepEqual(await snapshotDirectory(distDir), before)
    })
  }
})

test('a second entry failure leaves a complete earlier build untouched', async t => {
  const rootDir = await createTemporaryRoot(t)
  await createBuildFixture({ rootDir })
  const outputDir = await runBuild({ cwd: rootDir })
  const before = await snapshotDirectory(outputDir)
  const entry = { root: '.', runtime: 'runtime/index.js', client: 'client/index.js' }
  const entries = {
    first: { ...entry, type: 'node' },
    second: { ...entry, type: 'plugin', template: 'missing.html' },
  }
  await writeFile(
    join(rootDir, 'flowup.config.mjs'),
    'export default ' + JSON.stringify({ scope: 'sample', entries }),
  )
  await assert.rejects(runBuild({ cwd: rootDir }), /missing.html/)
  assert.deepEqual(await snapshotDirectory(outputDir), before)
})

test('failed atomic replacement restores the previous output', async t => {
  const rootDir = await createTemporaryRoot(t, 'flowup-commit-failure-')
  const outputDir = join(rootDir, 'dist')
  await mkdir(outputDir)
  await writeFile(join(outputDir, 'state.txt'), 'known-good\n', 'utf8')
  const before = await snapshotDirectory(outputDir)
  const missingStagingDir = join(rootDir, '.missing-staging')

  await assert.rejects(commitStagedDirectory(missingStagingDir, outputDir))

  assert.deepEqual(await snapshotDirectory(outputDir), before)
  assert.equal(existsSync(join(rootDir, '.dist.flowup-backup')), false)
})

test('creating staging removes stale staging directories without touching output', async t => {
  const rootDir = await createTemporaryRoot(t, 'flowup-stale-staging-')
  const outputDir = join(rootDir, 'dist')
  const staleDir = join(rootDir, '.dist.flowup-tmp-stale')
  await mkdir(outputDir)
  await writeFile(join(outputDir, 'state.txt'), 'known-good\n', 'utf8')
  await mkdir(staleDir)
  await writeFile(join(staleDir, 'partial.txt'), 'partial\n', 'utf8')
  const staleDate = new Date(Date.now() - 25 * 60 * 60 * 1000)
  await utimes(staleDir, staleDate, staleDate)
  const before = await snapshotDirectory(outputDir)

  const stagingDir = await createStagingDir(outputDir)
  t.after(async () => rm(stagingDir, { recursive: true, force: true }))

  assert.equal(existsSync(staleDir), false)
  assert.deepEqual(await snapshotDirectory(outputDir), before)
})

test('creating staging preserves recent staging directories owned by another operation', async t => {
  const rootDir = await createTemporaryRoot(t, 'flowup-active-staging-')
  const outputDir = join(rootDir, 'dist')
  const activeDir = join(rootDir, '.dist.flowup-tmp-active')
  await mkdir(activeDir)
  await writeFile(join(activeDir, 'partial.txt'), 'active\n', 'utf8')

  const stagingDir = await createStagingDir(outputDir)
  t.after(async () => rm(stagingDir, { recursive: true, force: true }))

  assert.equal(await readFile(join(activeDir, 'partial.txt'), 'utf8'), 'active\n')
})

test('build skips symlinked static asset trees', async t => {
  const rootDir = await createTemporaryRoot(t, 'flowup-symlink-assets-')
  await createBuildFixture({ rootDir })
  const externalDir = join(rootDir, 'external-assets')
  const resourcesDir = join(rootDir, 'resources')
  await mkdir(externalDir)
  await mkdir(resourcesDir)
  await writeFile(join(externalDir, 'secret.txt'), 'must-not-be-copied\n', 'utf8')
  try {
    await symlink(
      externalDir,
      join(resourcesDir, 'linked'),
      process.platform === 'win32' ? 'junction' : 'dir',
    )
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EPERM') {
      t.skip('The current environment does not permit creating symlinks')
      return
    }
    throw error
  }

  await runBuild({ cwd: rootDir, mode: 'all' })

  const distDir = join(rootDir, 'dist')
  assert.equal(existsSync(join(distDir, 'resources/linked/secret.txt')), false)
  assert.equal(existsSync(join(distDir, 'resources/linked')), false)
})

test('build references external editor assets and preserves unrelated static CSS', async t => {
  const rootDir = await createTemporaryRoot(t, 'flowup-static-css-')
  await createBuildFixture({ rootDir })
  const packageFile = join(rootDir, 'package.json')
  const pkg = JSON.parse(await readFile(packageFile, 'utf8'))
  await writeJson(packageFile, { ...pkg, name: '@flowup/fixture-node' })
  await mkdir(join(rootDir, 'resources'), { recursive: true })
  await writeFile(
    join(rootDir, 'client/index.js'),
    "import './style.css'\nglobalThis.__flowupFixture = true\n",
    'utf8',
  )
  await writeFile(join(rootDir, 'client/style.css'), '.editor-only { color: blue }\n', 'utf8')
  await writeFile(join(rootDir, 'resources/theme.css'), '.resource-only { color: red }\n', 'utf8')

  await runBuild({ cwd: rootDir, mode: 'all' })

  const distDir = join(rootDir, 'dist')
  assert.equal(
    await readFile(join(distDir, 'resources/theme.css'), 'utf8'),
    '.resource-only { color: red }\n',
  )
  const editorHtml = await readFile(join(distDir, 'fixture-node.html'), 'utf8')
  assert.match(editorHtml, /<script>[\s\S]*__flowupFixture/)
  assert.match(editorHtml, /<style>[\s\S]*editor-only/)
  assert.doesNotMatch(editorHtml, /resource-only|<script src=/)
  assert.equal(existsSync(join(distDir, 'resources/flowup-editor')), false)

  const configFile = join(rootDir, 'flowup.config.mjs')
  const config = await readFile(configFile, 'utf8')
  await writeFile(configFile, config.replace("clientAssets: 'inline'", "clientAssets: 'external'"))
  await runBuild({ cwd: rootDir, mode: 'all' })
  const externalHtml = await readFile(join(distDir, 'fixture-node.html'), 'utf8')
  const script = externalHtml.match(
    /<script src="resources\/@flowup\/fixture-node\/(flowup-editor\/[^"]+\.js)"/,
  )?.[1]
  const style = externalHtml.match(
    /<link rel="stylesheet" href="resources\/@flowup\/fixture-node\/(flowup-editor\/[^"]+\.css)"/,
  )?.[1]
  assert.ok(script)
  assert.ok(style)
  assert.match(externalHtml, /data-template-name="fixture-node"/)
  assert.doesNotMatch(externalHtml, /__flowupFixture|editor-only|theme\.css/)
  assert.match(await readFile(join(distDir, 'resources', script), 'utf8'), /__flowupFixture/)
  assert.match(await readFile(join(distDir, 'resources', style), 'utf8'), /editor-only/)
  for (const file of [script, style])
    assert.equal(existsSync(join(rootDir, 'resources', file)), false)
})

test('partial builds use isolated outputs and never mutate release dist', async t => {
  const rootDir = await createTemporaryRoot(t, 'flowup-partial-build-')
  await createBuildFixture({ rootDir })
  await runBuild({ cwd: rootDir, mode: 'all' })
  const distDir = join(rootDir, 'dist')
  const before = await snapshotDirectory(distDir)

  await writeFile(
    join(rootDir, 'runtime/index.js'),
    "export default function(RED) { RED.nodes.registerType('fixture-node', function UpdatedNode() {}) }\n",
    'utf8',
  )
  await runBuild({ cwd: rootDir, mode: 'runtime' })
  assert.deepEqual(await snapshotDirectory(distDir), before)
  assert.equal(existsSync(join(rootDir, '.flowup/runtime/fixture-node.js')), true)

  await writeFile(join(rootDir, 'client/index.js'), 'globalThis.__updatedFixture = true\n', 'utf8')
  await runBuild({ cwd: rootDir, mode: 'editor' })
  assert.deepEqual(await snapshotDirectory(distDir), before)
  assert.equal(existsSync(join(rootDir, '.flowup/editor/fixture-node.html')), true)
})

test('build resolves default project paths from the config directory without changing cwd', async t => {
  const rootDir = await createTemporaryRoot(t, 'flowup-config-root-')
  await createBuildFixture({ rootDir })
  const cliEntryUrl = new URL('../dist/index.js', import.meta.url).href
  await writeFile(
    join(rootDir, 'flowup.config.mjs'),
    `import { defineConfig } from ${JSON.stringify(cliEntryUrl)}\nexport default defineConfig({ scope: 'fixture-node', entries: {'fixture-node': {type:'node',root:'.',output:'fixture-node',runtime:'runtime/index.js',client:'client/index.js'}} })\n`,
    'utf8',
  )
  const originalCwd = process.cwd()

  await runBuild({ cwd: rootDir, mode: 'all' })

  assert.equal(process.cwd(), originalCwd)
  assert.equal(existsSync(join(rootDir, 'dist/fixture-node.js')), true)
  assert.equal(existsSync(join(rootDir, 'dist/fixture-node.html')), true)
})
