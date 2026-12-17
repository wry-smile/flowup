import type { ChildProcess } from 'node:child_process'
import type { FSWatcher } from 'chokidar'
import type { FlowupNodeRedDevConfig } from '../../sdk/define-config'
import type { DevCommandOptions } from './command'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync } from 'node:fs'
import { type DevOptions, fingerprint, openPreview, shortcuts, writePreviewPlugin } from './preview'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import process from 'node:process'
import { watch } from 'chokidar'
import { resolveProject, selectEntries, type Project } from '../build/project'
import { editorResourceDirectory } from '../../sdk/plugins/client-html-external-entry'
import { findFlowupConfig } from '../../share/config-file'
import { affectedEntries } from './changes'
import { buildProject } from '../build/impl'

const CHANGE_DELAY_MS = 250
const STOP_TIMEOUT_MS = 5000

interface PreviewSettings {
  args: string[]
  packageRoot: string
  userDir: string
  nodesDir: string[]
  dev: DevOptions
}

export async function runDev(options: DevCommandOptions = {}): Promise<void> {
  const cwd = resolve(options.cwd ?? process.cwd())
  const configFile = options.config ? resolve(cwd, options.config) : await findFlowupConfig(cwd)
  if (!existsSync(configFile)) throw new Error(`Flowup config file not found: ${configFile}`)

  const project = await resolveProject(configFile)
  const started = Date.now()
  const inputs = new Map<string, Set<string>>()
  await buildProject(project, options, inputs, options.entry)
  console.log(`Flowup built in ${Date.now() - started} ms`)
  const plugin = mkdtempSync(join(tmpdir(), 'flowup-preview-'))
  try {
    const settings = resolvePreviewSettings(project, options, plugin)
    await new DevPreview(configFile, project.root, project.outDir, inputs, options, plugin).start(
      settings,
    )
  } finally {
    rmSync(plugin, { recursive: true, force: true })
  }
}

class DevPreview {
  private watcher: FSWatcher | undefined
  private child: ChildProcess | undefined
  private debounceTimer: NodeJS.Timeout | undefined
  private outputTimer?: NodeJS.Timeout
  private outputInode?: number
  private activeHash?: string
  private url?: string
  private opened = false
  private forceRestart = false
  private lastChange = 0
  private changes = new Set<string>()
  private retryAll = false
  private get pending() {
    return this.changes.size > 0
  }
  private building = false
  private closing = false
  private readonly ignoredUserDirs = new Set<string>()
  private complete!: () => void
  private fail!: (error: Error) => void

  constructor(
    private readonly configFile: string,
    private readonly packageRoot: string,
    private dist: string,
    private readonly inputs: Map<string, Set<string>>,
    private readonly options: DevCommandOptions,
    private readonly plugin: string,
  ) {}

  async start(settings: PreviewSettings): Promise<void> {
    const done = new Promise<void>((resolveDone, rejectDone) => {
      this.complete = resolveDone
      this.fail = rejectDone
    })
    this.ignoredUserDirs.add(settings.userDir)
    await prepareUserDir(settings.userDir)

    this.watcher = watch([this.packageRoot, this.configFile], {
      ignoreInitial: true,
      atomic: true,
      usePolling: true,
      interval: 500,
      ignored: path => this.shouldIgnore(path),
    })
    this.watcher.on('all', (event, path) => {
      if (event === 'add' || event === 'change' || event === 'unlink') this.scheduleBuild(path)
    })
    this.watcher.on('error', error => void this.shutdown(asError(error)))
    // Flowup commits by renaming the staged directory. Node-RED keeps editor HTML
    // in memory, so an external build can invalidate its hashed script URLs.
    this.outputInode = this.readOutputInode()
    this.outputTimer = setInterval(() => {
      if (this.building || this.closing) return
      const inode = this.readOutputInode()
      if (inode === undefined || inode === this.outputInode) return
      this.outputInode = inode
      this.scheduleBuild(this.dist)
    }, 500)
    console.log(`Flowup watching: ${this.packageRoot}`)

    const onInterrupt = () => void this.shutdown()
    const onTerminate = () => void this.shutdown()
    process.on('SIGINT', onInterrupt)
    process.on('SIGTERM', onTerminate)
    const cleanup = shortcuts({
      r: () => {
        this.forceRestart = true
        this.scheduleBuild(this.dist)
      },
      b: () => {
        this.retryAll = true
        this.scheduleBuild(this.configFile)
      },
      o: () => (this.url ? openPreview(this.url) : console.log('Node-RED is not ready yet.')),
      q: onInterrupt,
    })
    try {
      this.startNodeRed(settings, fingerprint(this.dist, settings.args, settings.dev))
      await done
    } finally {
      cleanup?.()
      process.off('SIGINT', onInterrupt)
      process.off('SIGTERM', onTerminate)
    }
  }

  private readOutputInode() {
    try {
      return statSync(this.dist).ino
    } catch {
      return undefined
    }
  }

  private shouldIgnore(path: string): boolean {
    if (path === this.configFile || path === this.packageRoot) return false
    if (isInside(this.dist, path)) return true
    const editorResources = resolve(this.packageRoot, editorResourceDirectory)
    if (
      isInside(editorResources, path) ||
      (dirname(path) === dirname(editorResources) &&
        basename(path).startsWith(`.${basename(editorResources)}.flowup-`))
    )
      return true
    if ([...this.ignoredUserDirs].some(dir => isInside(dir, path))) return true
    const relativePath = relative(this.packageRoot, path)
    if (relativePath.startsWith('..') || isAbsolute(relativePath)) return false
    const outputTempPrefix = `.${basename(this.dist)}.flowup-`
    const segments = relativePath.split(sep)
    if (['test', 'tests', 'coverage'].includes(segments[0])) return true
    return segments.some(
      segment =>
        segment.startsWith(outputTempPrefix) ||
        ['node_modules', '.git', '.flowup'].includes(segment),
    )
  }

  private scheduleBuild(path: string): void {
    if (this.closing || (path !== this.dist && this.shouldIgnore(path))) return
    this.changes.add(resolve(path))
    this.lastChange = Date.now()
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = undefined
      if (!this.building) void this.rebuild()
    }, CHANGE_DELAY_MS)
  }

  private async waitForQuiet(): Promise<void> {
    while (!this.closing && Date.now() - this.lastChange < CHANGE_DELAY_MS)
      await new Promise(resolve => setTimeout(resolve, CHANGE_DELAY_MS))
  }

  private async rebuild(): Promise<void> {
    if (this.building || this.closing) return
    this.building = true
    let restartNeeded = false
    try {
      while (this.pending && !this.closing) {
        const changes = this.changes
        this.changes = new Set()
        let settings: PreviewSettings
        try {
          const project = await resolveProject(this.configFile)
          if (project.root !== this.packageRoot)
            throw new Error('Changing the Flowup root requires restarting flowup dev.')
          settings = resolvePreviewSettings(project, this.options, this.plugin)
          const outputChanged = changes.delete(this.dist)
          const names =
            this.retryAll || this.dist !== project.outDir
              ? selectEntries(project, this.options.entry).map(entry => entry.name)
              : affectedEntries(project, this.options.entry, this.inputs, changes)
          if (names.length) {
            console.log('Flowup rebuilding: ' + names.join(', '))
            const started = Date.now()
            this.dist = await buildProject(
              project,
              { ...this.options, entry: names.join(',') },
              this.inputs,
              this.options.entry,
            )
            this.outputInode = this.readOutputInode()
            console.log(`Flowup rebuilt in ${Date.now() - started} ms`)
            this.retryAll = false
            restartNeeded = true
          } else if (outputChanged) restartNeeded = true
          else if (!restartNeeded) continue
        } catch (error) {
          this.retryAll = true
          console.error('Flowup rebuild failed; keeping the current Node-RED preview:', error)
          await this.waitForQuiet()
          continue
        }

        await this.waitForQuiet()
        if (this.closing) continue
        if (this.pending) continue

        let hash: string
        try {
          hash = fingerprint(this.dist, settings.args, settings.dev)
          if (!this.forceRestart && this.child && hash === this.activeHash) {
            restartNeeded = false
            console.log('Flowup output unchanged; skipping restart.')
            continue
          }
          this.ignoredUserDirs.add(settings.userDir)
          await prepareUserDir(settings.userDir)
        } catch (error) {
          console.error('Node-RED preview configuration failed:', error)
          continue
        }

        this.forceRestart = false
        const started = Date.now()
        await this.stopNodeRed()
        if (this.closing) continue
        restartNeeded = false
        this.startNodeRed(settings, hash, started)
      }
    } catch (error) {
      await this.shutdown(asError(error))
    } finally {
      this.building = false
      if (this.pending && !this.closing && !this.debounceTimer) void this.rebuild()
    }
  }

  private startNodeRed(settings: PreviewSettings, hash: string, started = Date.now()): void {
    const revision = writePreviewPlugin(this.plugin, settings.dev)
    console.log(`Node-RED working directory: ${settings.packageRoot}`)
    console.log(`Node-RED userDir: ${settings.userDir}`)
    console.log(`Node-RED nodesDir: ${settings.nodesDir.join(', ')}`)
    const child = spawn(process.execPath, settings.args, {
      cwd: settings.packageRoot,
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      shell: false,
    })
    this.child = child
    this.activeHash = hash
    const timeout = setTimeout(() => {
      if (this.child === child)
        console.warn(
          'Node-RED readiness not confirmed after 30s. Check startup logs or press r to retry.',
        )
    }, 30000)
    child.on(
      'message',
      (msg: {
        revision?: string
        port: number
        root?: string | false
        host?: string
        https: boolean
      }) => {
        if (this.child !== child || this.closing || msg.revision !== revision) return
        clearTimeout(timeout)
        console.log(`Node-RED ready in ${Date.now() - started} ms`)
        if (msg.root === false || !msg.port) return
        const host = !msg.host || ['0.0.0.0', '::'].includes(msg.host) ? '127.0.0.1' : msg.host
        const root = (msg.root || '').replace(/^\/+|\/+$/g, '')
        this.url = `${msg.https ? 'https' : 'http'}://${host.includes(':') ? '[' + host + ']' : host}:${msg.port}/${root ? root + '/' : ''}`
        console.log(`Node-RED preview: ${this.url}`)
        if (!this.opened && settings.dev.open) {
          this.opened = true
          openPreview(this.url)
        }
      },
    )
    const failed = (reason: string) => {
      clearTimeout(timeout)
      if (this.child !== child || this.closing) return
      this.child = undefined
      this.url = undefined
      console.error(`Node-RED stopped (${reason}). Watching for changes, press r to retry.`)
    }
    child.once('error', error => failed(error.message))
    child.once('exit', (code, signal) => failed(signal ?? `code ${code}`))
  }

  private async stopNodeRed(): Promise<void> {
    this.url = undefined
    const child = this.child
    this.child = undefined
    if (!child || child.exitCode !== null || child.signalCode !== null) return
    await new Promise<void>(resolveDone => {
      const timer = setTimeout(() => child.kill('SIGKILL'), STOP_TIMEOUT_MS)
      child.once('exit', () => {
        clearTimeout(timer)
        resolveDone()
      })
      if (child.exitCode !== null || child.signalCode !== null) {
        clearTimeout(timer)
        resolveDone()
      } else {
        child.kill('SIGTERM')
      }
    })
  }

  private async shutdown(error?: Error): Promise<void> {
    if (this.closing) return
    this.closing = true
    clearInterval(this.outputTimer)
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    await this.watcher?.close()
    await this.stopNodeRed()
    if (error) this.fail(error)
    else this.complete()
  }
}

function resolvePreviewSettings(
  project: Project,
  options: DevCommandOptions,
  plugin: string,
): PreviewSettings {
  const { config: flowup, file: configFile, root: packageRoot, outDir: dist } = project
  const nodesDir = [
    ...new Set(selectEntries(project, options.entry).map(entry => resolve(dist, entry.packageDir))),
  ]
  const nodeRed = flowup.nodeRed ?? {}
  validateNodeRedConfig(nodeRed)
  const redEntry = resolveNodeRedEntry(packageRoot)
  const coreNodesDir = dirname(createRequire(redEntry).resolve('@node-red/nodes'))
  const nodesIncludes = [
    ...collectCoreNodeFileNames(coreNodesDir),
    basename(plugin),
    'flowup-dev-preview',
    ...nodesDir.map(dir => basename(dir)),
  ]
  const userDir = resolve(packageRoot, nodeRed.userDir ?? '.flowup/node-red')
  const settingsFile = nodeRed.settingsFile
    ? resolve(dirname(configFile), nodeRed.settingsFile)
    : undefined
  if (settingsFile && !existsSync(settingsFile))
    throw new Error(`Node-RED settings file not found: ${settingsFile}`)
  if (isInside(dist, userDir))
    throw new Error('nodeRed.userDir must be outside the build output directory.')

  const args = [
    redEntry,
    '--userDir',
    userDir,
    '-D',
    `nodesDir=${JSON.stringify([...nodesDir, plugin])}`,
    '-D',
    `nodesIncludes=${JSON.stringify(nodesIncludes)}`,
  ]
  if (settingsFile) args.push('--settings', settingsFile)
  if (nodeRed.port !== undefined) args.push('--port', String(nodeRed.port))
  if (nodeRed.host) args.push('-D', `uiHost=${JSON.stringify(nodeRed.host)}`)
  if (nodeRed.safe) args.push('--safe')
  if (nodeRed.flowsFile) args.push(nodeRed.flowsFile)

  return {
    args,
    nodesDir,
    packageRoot,
    userDir,
    dev: {
      ...flowup.dev,
      open: options.open ?? flowup.dev?.open,
      reload: options.reload === false ? false : flowup.dev?.reload,
    },
  }
}

function collectCoreNodeFileNames(root: string): string[] {
  const names = new Set<string>()
  const visit = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true })
    const entryNames = new Set(entries.map(entry => entry.name))
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!['node_modules', 'icons', 'locales', 'examples', 'test'].includes(entry.name))
          visit(join(dir, entry.name))
      } else if (entry.isFile() && /\.c?js$/.test(entry.name)) {
        const template = entry.name.replace(/\.c?js$/, '.html')
        if (entryNames.has(template)) names.add(entry.name)
      }
    }
  }
  visit(root)
  return [...names].sort()
}

function validateNodeRedConfig(config: FlowupNodeRedDevConfig): void {
  if (
    config.port !== undefined &&
    (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535)
  )
    throw new Error('nodeRed.port must be an integer from 1 to 65535.')
  if (config.flowsFile && (config.flowsFile.includes('/') || config.flowsFile.includes('\\')))
    throw new Error('nodeRed.flowsFile must be a file name inside userDir.')
}

function resolveNodeRedEntry(packageRoot: string): string {
  const require = createRequire(join(packageRoot, 'package.json'))
  try {
    return require.resolve('node-red/red.js')
  } catch {
    throw new Error(
      `Node-RED is not installed for ${packageRoot}. Add node-red as a devDependency.`,
    )
  }
}

async function prepareUserDir(userDir: string): Promise<void> {
  await mkdir(userDir, { recursive: true })
  const packageFile = join(userDir, 'package.json')
  try {
    await writeFile(
      packageFile,
      '{\n  "name": "flowup-node-red-preview",\n  "version": "1.0.0",\n  "private": true,\n  "type": "commonjs"\n}\n',
      {
        flag: 'wx',
      },
    )
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
  }

  const packageJson = JSON.parse(await readFile(packageFile, 'utf8')) as { type?: unknown }
  if (packageJson.type === 'module') {
    throw new Error(
      `Node-RED userDir package.json must use CommonJS because Node-RED loads settings.js with require(): ${packageFile}`,
    )
  }
}

function isInside(parent: string, child: string): boolean {
  const relativePath = relative(parent, child)
  return relativePath === '' || (!relativePath.startsWith('..') && !isAbsolute(relativePath))
}

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error))
}
