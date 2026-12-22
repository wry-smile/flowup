import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import type { FlowupConfig } from '../../sdk/define-config'
import { installReload } from './reload'

export type DevOptions = NonNullable<FlowupConfig['dev']>

// The module lives outside the published packages. Node-RED serves its HTML
// through /plugins and replays the retained revision on websocket reconnect.
export function writePreviewPlugin(dir: string, dev: DevOptions) {
  const revision = randomUUID()
  const options = JSON.stringify({
    revision,
    reload: dev.reload ?? 'auto',
    restoreEditor: dev.restoreEditor !== false,
  })
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({
      name: 'flowup-dev-preview',
      version: '1.0.0',
      private: true,
      'node-red': { plugins: { 'flowup-dev-preview': 'preview.js' } },
    }),
  )
  writeFileSync(
    join(dir, 'preview.js'),
    `
module.exports = function (RED) {
  RED.plugins.registerPlugin('flowup-dev-preview', {})
  const options = ${options}
  function ready() {
    const address = RED.server.address()
    process.send?.({revision: options.revision, port: address.port,
      root: RED.settings.httpAdminRoot, https: !!RED.settings.https, host: RED.settings.uiHost})
    RED.comms.publish('flowup/dev/ready', options, true)
  }
  if (RED.server.listening) ready()
  else RED.server.once('listening', ready)
}
`,
  )
  writeFileSync(
    join(dir, 'preview.html'),
    `<script type="text/javascript">
RED.plugins.registerPlugin('flowup-dev-preview', {onadd() {
  (${installReload.toString()})(RED, ${options})
}})
</script>`,
  )
  return revision
}

export function fingerprint(dist: string, args: string[], dev: DevOptions) {
  const hash = createHash('sha256').update(JSON.stringify([args, dev]))
  function visit(root: string) {
    for (const file of readdirSync(root, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const path = join(root, file.name)
      if (file.isDirectory()) visit(path)
      else if (file.isFile()) {
        const data = readFileSync(path)
        hash.update(JSON.stringify([path, data.length])).update(data)
      }
    }
  }
  const settings = args.indexOf('--settings')
  if (settings !== -1) hash.update(readFileSync(args[settings + 1]))
  visit(dist)
  return hash.digest('hex')
}

export function openPreview(url: string) {
  const command =
    process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'rundll32' : 'xdg-open'
  const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', url] : [url]
  const child = spawn(command, args, { stdio: 'ignore' })
  child.on('error', error => console.warn('Cannot open preview:', error.message))
  child.unref()
}

const help = () =>
  console.log('Flowup: [r] restart  [b] rebuild  [o] open  [c] clear  [h] help  [q] quit')

export function shortcuts(actions: Record<string, () => void>) {
  const input = process.stdin
  if (!input.isTTY || !process.stdout.isTTY) return
  const raw = input.isRaw
  function press(chunk: Buffer) {
    const key = chunk.toString().toLowerCase()
    if (key === 'h') help()
    else if (key === 'c') console.clear()
    else if (key === '\x03' || key === '\x04') actions.q()
    else if (Object.hasOwn(actions, key)) actions[key]()
  }
  input.setRawMode(true)
  input.on('data', press)
  help()
  return () => {
    input.off('data', press)
    input.setRawMode(raw)
    input.pause()
  }
}
