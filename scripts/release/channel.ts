import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function releaseChannel(version: string, tag: string): 'latest' | 'next' {
  if (tag !== 'v' + version) throw new Error('Expected Git tag v' + version)
  const match = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(-rc\.(?:0|[1-9]\d*))?$/.exec(
    version,
  )
  if (!match) throw new Error('Expected a stable version or an -rc.N version')
  return match[1] ? 'next' : 'latest'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { version } = JSON.parse(
    readFileSync(new URL('../../cli/package.json', import.meta.url), 'utf8'),
  )
  console.log(releaseChannel(version, process.argv[2]))
}
