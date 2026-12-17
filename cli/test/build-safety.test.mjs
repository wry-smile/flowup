import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runBuild, commitStagedDirectory, createStagingDir } from '../dist/internal.js'

test('staged directory replaces output only when committed', async () => {
  const rootDir = await mkdtemp(join(tmpdir(), 'flowup-staging-'))
  const outputDir = join(rootDir, 'dist')
  await mkdir(outputDir)
  await writeFile(join(outputDir, 'state.txt'), 'old', 'utf8')

  const stagingDir = await createStagingDir(outputDir)
  await writeFile(join(stagingDir, 'state.txt'), 'new', 'utf8')

  assert.equal(await readFile(join(outputDir, 'state.txt'), 'utf8'), 'old')
  await commitStagedDirectory(stagingDir, outputDir)
  assert.equal(await readFile(join(outputDir, 'state.txt'), 'utf8'), 'new')
  assert.equal(existsSync(stagingDir), false)

  await rm(rootDir, { recursive: true, force: true })
})

test('creating a staging directory recovers an interrupted output backup', async () => {
  const rootDir = await mkdtemp(join(tmpdir(), 'flowup-recovery-'))
  const outputDir = join(rootDir, 'dist')
  const backupDir = join(rootDir, '.dist.flowup-backup')
  await mkdir(backupDir)
  await writeFile(join(backupDir, 'state.txt'), 'recoverable', 'utf8')

  const stagingDir = await createStagingDir(outputDir)
  assert.equal(await readFile(join(outputDir, 'state.txt'), 'utf8'), 'recoverable')
  assert.equal(existsSync(backupDir), false)

  await rm(stagingDir, { recursive: true, force: true })
  await rm(rootDir, { recursive: true, force: true })
})

test('module paths stay inside the output and do not overlap', async t => {
  const rootDir = await mkdtemp(join(tmpdir(), 'flowup-paths-'))
  t.after(() => rm(rootDir, { recursive: true, force: true }))
  await writeFile(join(rootDir, 'package.json'), '{}')
  for (const output of ['../escape', '/absolute', 'a//b', 'a/../b', 'a/sub/b', 'a/b']) {
    const entries = { a: { type: 'node' }, b: { type: 'plugin', output } }
    await writeFile(
      join(rootDir, 'flowup.config.mjs'),
      'export default ' + JSON.stringify({ scope: 'demo', entries }),
    )
    await assert.rejects(runBuild({ cwd: rootDir }), /Invalid output|Overlapping module output/)
    assert.equal(existsSync(join(rootDir, 'dist')), false)
  }
})
