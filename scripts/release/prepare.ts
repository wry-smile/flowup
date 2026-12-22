import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { type VersionBumpRelease, versionBump, versionBumpInfo } from 'bumpp'
import { isLessThan } from 'verkit'
import { releaseChannel } from './channel'

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function isRelease(value: string): value is VersionBumpRelease {
  return (
    ['prompt', 'next', 'prerelease', 'patch', 'minor', 'major'].includes(value) ||
    /^v?\d+\.\d+\.\d+(-rc\.\d+)?$/.test(value)
  )
}

async function prepare() {
  if (git('branch', '--show-current') !== 'main' || git('status', '--porcelain'))
    throw new Error('Start from a clean main branch.')
  git('fetch', 'origin', 'main')
  if (git('rev-parse', 'HEAD') !== git('rev-parse', 'FETCH_HEAD'))
    throw new Error('Local and remote main must match. Sync main before releasing.')

  const release = process.argv[2] ?? 'prompt'
  if (!isRelease(release) || process.argv.length > 3)
    throw new Error('Expected a release type or a version such as 3.0.0-rc.0.')
  const files = ['cli/package.json']
  const { currentVersion, newVersion } = (
    await versionBumpInfo({
      files,
      preid: 'rc',
      release,
    })
  ).results
  if (!isRelease(newVersion)) throw new Error('Invalid version from bumpp.')
  const tag = 'v' + newVersion
  const channel = releaseChannel(newVersion, tag)
  if (isLessThan(newVersion, currentVersion)) throw new Error('Cannot release an older version.')
  if (git('ls-remote', '--tags', 'origin', 'refs/tags/' + tag))
    throw new Error(tag + ' already exists on origin.')

  const workspace = readFileSync('pnpm-workspace.yaml', 'utf8')
  const entry = "'@wry-smile/flowup': ^" + currentVersion
  if (!workspace.split('\n').some(line => line.trim() === entry))
    throw new Error('The Flowup catalog range must match cli/package.json.')

  const log = readFileSync('CHANGELOG.md', 'utf8')
  const pending = '## ' + newVersion + ' (unreleased)'
  const heading = '## ' + newVersion
  const notes = log.includes(pending)
    ? log.replace(pending, heading)
    : log.replace(
        '# Changelog\n',
        `# Changelog\n\n${heading}\n\n[Changes since v${currentVersion}](https://github.com/wry-smile/flowup/compare/v${currentVersion}...${tag})\n`,
      )
  if (currentVersion === newVersion && !log.includes(pending))
    throw new Error('Use as-is only for an unreleased changelog entry.')

  await versionBump({
    files,
    release: newVersion,
    confirm: !process.argv[2],
    ignoreScripts: true,
    commit: 'chore: release {tag}',
    tag: false,
    push: true,
    all: true,
    pr: {
      base: 'main',
      branch: 'release/{tag}',
      body: `Publish {tag} to npm with the \`${channel}\` tag after merge. Review the changelog and wait for Stability to pass.`,
    },
    execute() {
      writeFileSync(
        'pnpm-workspace.yaml',
        workspace.replace(entry, "'@wry-smile/flowup': ^" + newVersion),
      )
      writeFileSync('CHANGELOG.md', notes)
    },
  })
}

prepare().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
