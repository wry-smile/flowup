import type { FlowupConfig } from '../../sdk/define-config'
import { existsSync } from 'node:fs'
import { readFile, readdir, lstat } from 'node:fs/promises'
import { resolve, dirname, basename, relative } from 'node:path'
import { loadConfigFromFile } from 'vite'
import { canonicalPath, isPathInside, pathsOverlap } from '../../share/safe-fs'

async function loadFlowupConfig(file: string): Promise<FlowupConfig> {
  if (!existsSync(file)) throw new Error(`Flowup config file not found: ${file}`)
  const loaded = await loadConfigFromFile(
    { command: 'build', mode: 'flowup' },
    file,
    dirname(file),
    'silent',
    undefined,
    'runner',
  )
  const config = loaded?.config as unknown as FlowupConfig
  if (!config || !validName(config.scope)) throw new Error('Flowup requires a kebab-case scope.')
  if (
    !config.entries ||
    Array.isArray(config.entries) ||
    typeof config.entries !== 'object' ||
    !Object.keys(config.entries).length
  )
    throw new Error('Declare at least one module in entries.')
  if ('runtime' in config || 'client' in config)
    throw new Error('Use vite.runtime, vite.editor and clientAssets on the project.')
  if (
    config.concurrency !== undefined &&
    (!Number.isSafeInteger(config.concurrency) || config.concurrency < 1)
  )
    throw new Error('concurrency must be a positive integer.')
  return config
}

function validName(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z][a-z0-9-]*$/.test(value)
}

export async function resolveProject(file: string) {
  const config = await loadFlowupConfig(file)
  const root = resolve(dirname(file), config.root ?? '.')
  const outDir = resolve(root, config.outDir ?? 'dist')
  const source = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'))
  const mode = config.package?.mode ?? 'independent'
  if (mode !== 'independent' && mode !== 'collection')
    throw new Error('Invalid package.mode: ' + mode)
  const collection = mode === 'collection'
  const baseName = source.name || 'node-red-contrib-' + config.scope
  const { nodes: _nodes, plugins: _plugins, ...metadata } = source['node-red'] ?? {}
  const keywords = new Set(Array.isArray(source.keywords) ? source.keywords : [])
  keywords.add('node-red')
  const packageDefaults = {
    version: source.version ?? '0.0.0',
    description: source.description,
    author: source.author,
    license: source.license,
    keywords: [...keywords],
    dependencies: source.dependencies,
    peerDependencies: source.peerDependencies,
    optionalDependencies: source.optionalDependencies,
    ...config.package?.extra,
    name: baseName as string,
    type: 'commonjs',
    'node-red': { ...metadata, scope: config.scope },
  }
  const ids = new Set<string>()
  const directories: string[] = []
  const entries = Object.entries(config.entries).map(([name, entry]) => {
    if (!validName(name) || !entry || !['node', 'plugin'].includes(entry.type))
      throw new Error(
        'Invalid entry "' + name + '". Use entries: { name: { type: "node" | "plugin" } }.',
      )
    if ('clientPlugins' in entry || 'runtimePlugins' in entry)
      throw new Error('Use vite.runtime or vite.editor factories for entry ' + name)
    const nodeRedName = entry.nodeRedName ?? name
    if (!validName(nodeRedName) || ids.has(nodeRedName))
      throw new Error('Invalid or duplicate Node-RED name: ' + nodeRedName)
    ids.add(nodeRedName)
    const output = entry.output ?? name + '/' + name
    if (typeof output !== 'string' || !output.split('/').every(validName))
      throw new Error('Invalid output for ' + name + ': ' + output)
    const dir = dirname(output)
    if (directories.some(other => pathsOverlap(resolve(outDir, other), resolve(outDir, dir))))
      throw new Error('Overlapping module output for ' + name + ': ' + dir)
    directories.push(dir)
    const entryRoot = resolve(root, entry.root ?? 'entries/' + name)
    const assets = resolve(entryRoot, entry.assets ?? '.')
    if (assets !== root && !isPathInside(root, assets))
      throw new Error('Assets must stay inside the project: ' + assets)
    const stem = basename(output)
    const nested = dir !== '.'
    if (collection && dir.split('/')[0] === 'resources')
      throw new Error('Collection output reserves resources/ for editor assets: ' + output)
    const moduleName = nested && !collection ? baseName + '-' + name : baseName
    const group = entry.type === 'node' ? 'nodes' : 'plugins'
    const manifest = {
      ...packageDefaults,
      name: moduleName,
      type: 'commonjs',
      main: './' + stem + '.js',
      'node-red': { ...metadata, scope: config.scope, [group]: { [nodeRedName]: stem + '.js' } },
    }
    return {
      name,
      nodeRedName,
      packageDir: collection ? '.' : dir,
      runtimeFile: output + '.js',
      i18nNamespace: moduleName + '/' + nodeRedName,
      resourceBase: 'resources/' + moduleName + (nested ? '/' + name : ''),
      dir,
      stem,
      entryRoot,
      assets,
      manifest,
      options: entry,
      runtime: resolve(entryRoot, entry.runtime ?? 'runtime/index.ts'),
      client: resolve(
        entryRoot,
        entry.client ??
          (existsSync(resolve(entryRoot, 'client/index.ts')) ||
          !existsSync(resolve(entryRoot, 'client/index.tsx'))
            ? 'client/index.ts'
            : 'client/index.tsx'),
      ),
      template: resolve(entryRoot, entry.template ?? 'client/editor.html'),
      resourcePrefix: nested ? name : 'flowup-editor',
    }
  })
  return {
    root,
    outDir,
    config,
    file,
    entries,
    collection,
    manifest: packageDefaults,
  }
}

export type Project = Awaited<ReturnType<typeof resolveProject>>
export type Entry = Project['entries'][number]

export async function checkOutput(project: Project, target: string, partial: boolean) {
  const { root, config, entries, file } = project
  const base = await canonicalPath(root)
  const output = await canonicalPath(target)
  if (
    !isPathInside(root, target) ||
    !isPathInside(base, output) ||
    output !== resolve(base, relative(root, target))
  )
    throw new Error('Unsafe build output: ' + target)
  const protectedPaths = [
    file,
    resolve(root, config.nodeRed?.userDir ?? '.flowup/node-red'),
    ...[
      'package.json',
      '.git',
      'node_modules',
      'src',
      'entries',
      'client',
      'runtime',
      'shared',
      'client-shared',
      'runtime-shared',
      'components',
      'public',
      'types',
      'constant',
      'locales',
      'icons',
      'resources',
      partial ? '.flowup/tmp' : '.flowup',
    ].map(p => resolve(root, p)),
  ]
  if (config.nodeRed?.settingsFile)
    protectedPaths.push(resolve(dirname(file), config.nodeRed.settingsFile))
  for (const entry of entries) {
    const assetRoot = await canonicalPath(entry.assets)
    if (assetRoot !== base && !isPathInside(base, assetRoot))
      throw new Error('Unsafe asset directory: ' + entry.assets)
    for (const dir of [entry.entryRoot, entry.assets]) if (dir !== root) protectedPaths.push(dir)
    protectedPaths.push(
      dirname(entry.runtime) === root ? entry.runtime : dirname(entry.runtime),
      dirname(entry.client) === root ? entry.client : dirname(entry.client),
      entry.template,
    )
  }
  for (const source of new Set(protectedPaths)) {
    if (pathsOverlap(output, await canonicalPath(source)))
      throw new Error('Unsafe build output ' + target + ' overlaps ' + source)
  }
  for (const dir of [resolve(root, '.flowup'), resolve(root, '.flowup/tmp'), target]) {
    const stat = await lstat(dir).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
    })
    if (stat && !stat.isDirectory()) throw new Error('Unsafe build directory: ' + dir)
  }
  if (!partial && existsSync(target) && !(await isModuleTree(target))) {
    throw new Error('Refusing to replace unrelated files in ' + target)
  }
}

// A build output may contain standalone modules or directories of modules.
// One nested module must never authorize replacement of unrelated siblings.
async function isModuleTree(dir: string): Promise<boolean> {
  const files = await readdir(dir, { withFileTypes: true })
  if (files.some(file => file.name === 'package.json' && file.isFile())) {
    const pkg = JSON.parse(await readFile(resolve(dir, 'package.json'), 'utf8'))
    if (pkg.type !== 'commonjs' || !pkg['node-red'] || typeof pkg.main !== 'string') return false
    if (files.some(file => file.isFile() && './' + file.name === pkg.main)) return true
    // A collection's main is a declared entry inside the package.
    const paths = [
      ...Object.values(pkg['node-red'].nodes ?? {}),
      ...Object.values(pkg['node-red'].plugins ?? {}),
    ]
    const main = pkg.main.slice(2)
    if (!/^\.\/(?:[a-z][a-z0-9-]*\/)+[a-z][a-z0-9-]*\.js$/.test(pkg.main) || !paths.includes(main))
      return false
    const target = resolve(dir, main)
    return (
      (await canonicalPath(target)) === resolve(await canonicalPath(dir), main) &&
      (await lstat(target).catch(() => undefined))?.isFile() === true
    )
  }
  for (const child of files) {
    if (!child.isDirectory() || !(await isModuleTree(resolve(dir, child.name)))) return false
  }
  return true
}

export function selectEntries(project: Project, selection?: string) {
  if (selection === undefined) return project.entries
  const names = new Set(selection.split(',').map(name => name.trim()))
  const entries = project.entries.filter(entry => names.has(entry.name))
  for (const entry of entries) names.delete(entry.name)
  if (names.size)
    throw new Error(
      `Unknown entry: ${[...names].map(name => name || '(empty)').join(', ')}. Available: ${project.entries.map(entry => entry.name).join(', ')}`,
    )
  return entries
}
