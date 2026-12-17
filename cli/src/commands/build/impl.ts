import type { UserConfig } from 'vite'
import type { Entry, Project } from './project'
import { constants, existsSync } from 'node:fs'
import { cp, lstat, mkdir, readFile, readdir, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { resolve, join, isAbsolute } from 'node:path'
import process from 'node:process'
import { build, mergeConfig } from 'vite'
import { flowupClientHtmlEntryPlugin } from '../../sdk/plugins/client-html-entry'
import { flowupClientHtmlExternalEntryPlugin } from '../../sdk/plugins/client-html-external-entry'
import { flowupEntryLocalesPlugin } from '../../sdk/plugins/entry-locales'
import { flowupStaticAssetsPlugin } from '../../sdk/plugins/static-assets'
import { findFlowupConfig } from '../../share/config-file'
import { canonicalPath, commitStagedDirectory, createStagingDir } from '../../share/safe-fs'
import { checkOutput, resolveProject, selectEntries } from './project'

export type BuildMode = 'all' | 'runtime' | 'editor'
export interface BuildOptions {
  cwd?: string
  config?: string
  mode?: BuildMode
  entry?: string
  concurrency?: number
}

export async function runBuild(options: BuildOptions = {}): Promise<string> {
  const cwd = resolve(options.cwd ?? process.cwd())
  const file = options.config ? resolve(cwd, options.config) : await findFlowupConfig(cwd)
  const mode = options.mode ?? 'all'
  if (!['all', 'runtime', 'editor'].includes(mode)) throw new Error('Invalid build mode: ' + mode)
  return buildProject(await resolveProject(file), options)
}

export async function buildProject(
  project: Project,
  options: BuildOptions,
  inputs?: Map<string, Set<string>>,
  previewSelection?: string,
): Promise<string> {
  const { mode = 'all', concurrency = project.config.concurrency ?? 2 } = options
  if (!Number.isSafeInteger(concurrency) || concurrency < 1)
    throw new Error('concurrency must be a positive integer.')
  const entries = selectEntries(project, options.entry)
  const target = mode === 'all' ? project.outDir : resolve(project.root, '.flowup', mode)
  await checkOutput(project, target, mode !== 'all')
  const tempRoot = resolve(project.root, '.flowup/tmp')
  const collected = new Map<string, Set<string>>()
  const staging = await createStagingDir(target, { tempRoot })
  try {
    await buildEntries(entries, concurrency, async entry => {
      const dir = resolve(staging, entry.dir)
      const files = inputs ? new Set<string>() : undefined
      if (files) collected.set(entry.name, files)
      if (mode !== 'editor') await buildModule(project, entry, 'runtime', dir, files)
      if (mode !== 'runtime') {
        await buildModule(project, entry, 'editor', dir, files)
        if (project.collection) {
          const resources = join(dir, 'resources', entry.name)
          if (entry.dir !== '.' && existsSync(resources)) {
            await mkdir(join(staging, 'resources'), { recursive: true })
            await rename(resources, join(staging, 'resources', entry.name))
          }
        } else
          await writeFile(
            join(dir, 'package.json'),
            JSON.stringify(entry.manifest, null, 2) + '\n',
            {
              flag: 'wx',
            },
          )
      }
    })
    await commitStagedDirectory(staging, target, {
      transactionRoot: tempRoot,
      async prepareCommit() {
        await checkOutput(project, target, mode !== 'all')
        if (project.collection && mode !== 'runtime') {
          await assembleCollection(project, entries, target, staging, previewSelection)
          return
        }
        if (entries.length === project.entries.length || !existsSync(target)) return
        if (existsSync(join(target, 'package.json')))
          throw new Error('Existing standalone output. Run a full build before selecting entries.')
        // Merge only after acquiring the lock so a concurrent build cannot restore stale siblings.
        const replaced = new Set(entries.map(entry => resolve(target, entry.dir)))
        await cp(target, staging, {
          recursive: true,
          // Request independent copy-on-write clones where the filesystem supports them.
          mode: constants.COPYFILE_FICLONE,
          preserveTimestamps: true,
          force: false,
          verbatimSymlinks: true,
          filter: path => !replaced.has(path),
        })
      },
    })
    for (const [name, files] of collected) inputs?.set(name, files)
    return target
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
}

// Called under the commit lock so concurrent selective builds see the latest siblings.
async function assembleCollection(
  project: Project,
  built: Entry[],
  target: string,
  staging: string,
  previewSelection?: string,
) {
  const candidates = selectEntries(project, previewSelection)
  const included = new Set(built)
  const previous = join(target, 'package.json')
  if (built.length < candidates.length && existsSync(target)) {
    if (!existsSync(previous)) {
      if ((await readdir(target)).length)
        throw new Error('Run a full build before switching to collection mode.')
    } else {
      const pkg = JSON.parse(await readFile(previous, 'utf8'))
      if (pkg.name !== project.manifest.name)
        throw new Error('Run a full build after changing the package name.')
      for (const entry of candidates) {
        if (included.has(entry)) continue
        const group = entry.options.type === 'node' ? 'nodes' : 'plugins'
        const path = pkg['node-red']?.[group]?.[entry.nodeRedName]
        if (path === undefined) continue
        if (path !== entry.runtimeFile)
          throw new Error('Run a full build after changing entry output.')
        for (const part of [entry.dir, 'resources/' + entry.name]) {
          const from = join(target, part)
          if (part !== entry.dir && !existsSync(from)) continue
          if ((await canonicalPath(from)) !== resolve(await canonicalPath(target), part))
            throw new Error('Unsafe collection output: ' + from)
          await cp(from, join(staging, part), {
            recursive: true,
            mode: constants.COPYFILE_FICLONE,
            preserveTimestamps: true,
            verbatimSymlinks: true,
          })
        }
        included.add(entry)
      }
    }
  }
  const nodes: Record<string, string> = {}
  const plugins: Record<string, string> = {}
  const entries = candidates.filter(entry => included.has(entry))
  for (const entry of entries) {
    // Also clean empty directories copied from older builds during selective builds.
    if (entry.dir !== '.') {
      await rmdir(join(staging, entry.dir, 'resources')).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT' && error.code !== 'ENOTEMPTY' && error.code !== 'EEXIST')
          throw error
      })
    }
    const group = entry.options.type === 'node' ? nodes : plugins
    group[entry.nodeRedName] = entry.runtimeFile
  }
  const manifest = {
    ...project.manifest,
    main: './' + entries[0].runtimeFile,
    'node-red': {
      ...project.manifest['node-red'],
      ...(Object.keys(nodes).length ? { nodes } : {}),
      ...(Object.keys(plugins).length ? { plugins } : {}),
    },
  }
  await writeFile(join(staging, 'package.json'), JSON.stringify(manifest, null, 2) + '\n', {
    flag: 'wx',
  })
}

async function buildEntries(
  entries: Entry[],
  limit: number,
  buildEntry: (entry: Entry) => Promise<void>,
) {
  let next = 0
  let failure: Error | undefined
  async function worker() {
    while (!failure && next < entries.length) {
      const entry = entries[next++]
      try {
        await buildEntry(entry)
      } catch (cause) {
        failure ??= new Error('Failed to build ' + entry.name + ': ' + String(cause), { cause })
      }
    }
  }
  // Drain active writers before the staging directory can be removed.
  await Promise.all(Array.from({ length: Math.min(limit, entries.length) }, worker))
  if (failure) throw failure
}

function viteOptions(project: Project, entry: Entry, mode: 'runtime' | 'editor') {
  const defaults = project.config.vite
  const local = entry.options.vite
  let result: UserConfig = {}
  for (const layer of [defaults?.shared, defaults?.[mode], local?.shared, local?.[mode]]) {
    if (!layer) continue
    if (typeof layer !== 'function' && layer.plugins)
      throw new Error('Use a Vite config factory to create fresh plugins for each build.')
    const options =
      typeof layer === 'function'
        ? layer({
            name: entry.name,
            type: entry.options.type,
            root: project.root,
            entryRoot: entry.entryRoot,
            mode,
          })
        : layer
    result = mergeConfig(result, options)
  }
  return result
}

async function buildModule(
  project: Project,
  entry: Entry,
  mode: 'runtime' | 'editor',
  outDir: string,
  files?: Set<string>,
) {
  const { config, root } = project
  const runtime = mode === 'runtime'
  const external = !runtime && (entry.options.clientAssets ?? config.clientAssets) === 'external'
  const resources = 'resources/' + entry.resourcePrefix
  const entryFileNames = external ? resources + '/[name]-[hash].js' : '[name].js'
  const user = viteOptions(project, entry, mode)
  if (
    user.root ||
    user.build?.outDir ||
    user.build?.watch ||
    user.build?.write === false ||
    user.build?.rollupOptions ||
    user.build?.lib
  )
    throw new Error(
      'Configure the project root and outDir at the top level. Flowup controls build output and watch mode.',
    )
  const defaults: UserConfig = {
    root,
    publicDir: false,
    ...(runtime ? { ssr: { noExternal: true } } : external ? { base: './' } : {}),
    build: {
      ssr: runtime,
      cssCodeSplit: false,
      ...(external ? { assetsDir: resources } : {}),
      rolldownOptions: {
        platform: runtime ? 'node' : 'browser',
        input: { [entry.stem]: runtime ? entry.runtime : entry.client },
        ...(runtime ? { preserveEntrySignatures: 'strict' } : {}),
        output: { format: runtime ? 'commonjs' : 'iife', codeSplitting: false, entryFileNames },
      },
    },
  }
  const resolved = mergeConfig(defaults, user)
  if (!runtime) {
    resolved.define = {
      ...resolved.define,
      __FLOWUP_I18N_NAMESPACE__: JSON.stringify(entry.i18nNamespace),
      __FLOWUP_RESOURCE_BASE__: JSON.stringify(entry.resourceBase),
    }
    resolved.plugins = [...(resolved.plugins ?? []), ...editorPlugins(entry, external, resources)]
  }
  const output = resolved.build?.rolldownOptions?.output
  if (
    !output ||
    Array.isArray(output) ||
    output.format !== (runtime ? 'commonjs' : 'iife') ||
    output.codeSplitting !== false ||
    output.entryFileNames !== entryFileNames ||
    output.dir ||
    output.file ||
    resolved.build?.ssr !== runtime ||
    (!runtime && resolved.build.cssCodeSplit !== false) ||
    user.build?.rolldownOptions?.input
  )
    throw new Error(
      'Invalid ' +
        mode +
        ' build override for ' +
        entry.name +
        '. Flowup controls the entry and output format.',
    )
  if (files) {
    resolved.plugins = [
      ...(resolved.plugins ?? []),
      {
        name: 'flowup-dev-inputs',
        generateBundle() {
          for (const id of this.getModuleIds()) {
            if (isAbsolute(id)) files.add(resolve(id.split('?')[0]))
          }
        },
      },
    ]
  }
  await build({
    ...resolved,
    configFile: false,
    mode,
    build: { ...resolved.build, outDir, emptyOutDir: runtime },
  })
  const file = join(outDir, entry.stem + (runtime ? '.js' : '.html'))
  if (!(await lstat(file)).isFile()) throw new Error('Missing module file: ' + file)
}

function editorPlugins(entry: Entry, external: boolean, resources: string) {
  const html = {
    name: entry.stem,
    template: entry.template,
    preservedAssetDirectories: ['icons', 'resources', 'locales'],
  }
  return [
    external
      ? flowupClientHtmlExternalEntryPlugin({
          ...html,
          packageName: entry.manifest.name,
          resourceDirectory: resources,
          resourceUrlPrefix: entry.resourcePrefix,
        })
      : flowupClientHtmlEntryPlugin(html),
    flowupStaticAssetsPlugin({
      cwd: entry.assets,
      dirs: ['icons'],
      mappedDirs: [{ dir: 'resources', outDir: entry.dir === '.' ? 'resources' : resources }],
      excludedDirs: ['resources/flowup-editor'],
    }),
    flowupEntryLocalesPlugin(entry.stem, join(entry.assets, 'locales'), '.'),
  ]
}
