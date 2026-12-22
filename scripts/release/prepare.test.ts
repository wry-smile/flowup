import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'

test('prepare release branches without changing main or tagging the source commit', t => {
  const dir = mkdtempSync(join(tmpdir(), 'flowup-release-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const cwd = join(dir, 'work')
  mkdirSync(join(cwd, 'cli'), { recursive: true })
  const run = (bin: string, ...args: string[]) =>
    execFileSync(bin, args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim()
  const git = (...args: string[]) => run('git', ...args)
  const prepare = (version: string) =>
    run(
      process.execPath,
      '--import',
      import.meta.resolve('tsx'),
      resolve(import.meta.dirname, 'prepare.ts'),
      version,
    )

  git('init', '-b', 'main')
  git('config', 'core.autocrlf', 'false')
  git('config', 'user.name', 'Release test')
  git('config', 'user.email', 'release@example.com')
  git('config', 'commit.gpgsign', 'false')
  git('init', '--bare', '../remote.git')
  git('remote', 'add', 'origin', '../remote.git')
  writeFileSync(join(cwd, 'cli/package.json'), '{"name":"flowup","version":"3.0.0-rc.0"}\n')
  writeFileSync(join(cwd, 'pnpm-workspace.yaml'), "catalog:\n  '@wry-smile/flowup': ^3.0.0-rc.0\n")
  writeFileSync(join(cwd, 'CHANGELOG.md'), '# Changelog\n\n## 3.0.0-rc.0 (unreleased)\n')
  git('add', '.')
  git('commit', '-m', 'Initial')
  git('push', '-u', 'origin', 'main')
  const base = git('rev-parse', 'HEAD')

  prepare('3.0.0-rc.0')
  const first = 'origin/release/v3.0.0-rc.0'
  assert.equal(git('show', first + ':CHANGELOG.md'), '# Changelog\n\n## 3.0.0-rc.0')
  assert.equal(git('rev-parse', 'origin/main'), base)
  assert.equal(git('ls-remote', '--tags', 'origin'), '')
  git('merge', '--ff-only', first)
  git('push', 'origin', 'main')
  git('push', 'origin', 'HEAD:refs/tags/v3.0.0-rc.0')
  assert.throws(() => prepare('3.0.0-rc.0'), /already exists/)
  assert.throws(() => prepare('2.0.0'), /older version/)
  prepare('prerelease')
  const next = 'origin/release/v3.0.0-rc.1'
  assert.equal(JSON.parse(git('show', next + ':cli/package.json')).version, '3.0.0-rc.1')
  assert.match(git('show', next + ':pnpm-workspace.yaml'), /\^3\.0\.0-rc\.1/)
  assert.equal(git('branch', '--show-current'), 'main')
  assert.equal(git('status', '--porcelain'), '')
  assert.equal(git('rev-parse', 'HEAD'), git('rev-parse', first))
})
