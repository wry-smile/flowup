import type { ClientFramework, FileMap } from './context'
import type { LocaleCode } from './locale'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import * as p from '@clack/prompts'
import pc from 'picocolors'
import { resolveCliVersion } from '../../share/cli-pkg'
import { confirmOrExit, multiselectOrExit, selectOrExit } from '../../share/prompts'
import { commitStagedDirectory, createStagingDir, isPathInside } from '../../share/safe-fs'
import { TEMPLATE_DEPENDENCY_VERSIONS } from '../../templates/renderers/dependency-versions'
import { renderVueTypes } from '../../templates/renderers/client/framework-assets'
import { nodeTemplate } from '../../templates/renderers/node'
import { pluginTemplate } from '../../templates/renderers/plugin'
import { createContext, isClientFramework } from './context'
import { showGenerationGuide } from './feedback'
import { collectClientOptions, promptEntryName } from './collect'
import { DEFAULT_LOCALES, SUPPORTED_LOCALES } from './locale'

export type MultiEntryType = 'node' | 'plugin'

export interface AddEntryOptions {
  type: MultiEntryType
  name: string
  framework?: ClientFramework
  unocss?: boolean
  locales?: LocaleCode[]
  packageRoot?: string
}

interface GeneratedEntry {
  type: MultiEntryType
  framework: ClientFramework
  unocss: boolean
}

type GeneratedEntries = Record<string, GeneratedEntry>

function validateName(name: string): void {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error(`Invalid name: ${name}. Use kebab-case.`)
}

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}

async function writeFiles(root: string, files: FileMap): Promise<void> {
  for (const [name, content] of Object.entries(files)) {
    const target = resolve(root, name)
    if (!isPathInside(root, target)) throw new Error(`Unsafe generated path: ${name}`)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, content, 'utf8')
  }
}

function renderMultiPackageConfig(scope: string, entries: GeneratedEntries = {}): string {
  const list = Object.entries(entries).sort(([a], [b]) => a.localeCompare(b))
  const frameworks = new Set(list.map(([, entry]) => entry.framework))
  const imports = [
    `import { defineConfig${list.some(([, entry]) => entry.unocss) ? ', presetFlowupWind4' : ''} } from '@wry-smile/flowup'`,
    "import { fileURLToPath } from 'node:url'",
    ...(list.some(([, entry]) => entry.unocss) ? ["import UnoCSS from 'unocss/vite'"] : []),
    ...(frameworks.has('vue') ? ["import vue from '@vitejs/plugin-vue'"] : []),
    ...(frameworks.has('solid') ? ["import solid from '@solidjs/vite-plugin'"] : []),
  ]
  const entriesConfig = list
    .map(([path, entry]) => {
      const plugins: string[] = []
      if (entry.unocss) plugins.push('UnoCSS({ presets: [presetFlowupWind4({ scope })] })')
      const include = `'**/${path}/client/**/*.{jsx,tsx}'`
      if (entry.framework === 'solid')
        plugins.push(`solid({ include: [${include}, '**/components/**/*.{jsx,tsx}'] })`)
      else plugins.push(`${entry.framework}()`)
      const vite = plugins.length
        ? `, vite: { editor: () => ({ plugins: [${plugins.join(', ')}] }) }`
        : ''
      return `    '${path.slice('entries/'.length)}': { type: '${entry.type}'${vite} },`
    })
    .join('\n')
  const alias = `{
  '@': fileURLToPath(new URL('.', import.meta.url)),
  '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
  '@client-shared': fileURLToPath(new URL('./client-shared', import.meta.url)),
  '@runtime-shared': fileURLToPath(new URL('./runtime-shared', import.meta.url)),
}`
  return `${imports.join('\n')}

const scope = '${scope}'
const sharedAlias = ${alias}

export default defineConfig({
  scope,
  entries: {
${entriesConfig}
  },
  vite: { shared: { resolve: { alias: sharedAlias } } },
})
`
}

function discoverGeneratedEntries(root: string): GeneratedEntries {
  const entries: GeneratedEntries = {}
  const packageJson = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {
    devDependencies?: Record<string, string>
    dependencies?: Record<string, string>
  }
  const unocss = !!(packageJson.devDependencies?.unocss || packageJson.dependencies?.unocss)
  const directory = resolve(root, 'entries')

  for (const item of readdirSync(directory, { withFileTypes: true })) {
    if (!item.isDirectory() || !/^[a-z][a-z0-9-]*$/.test(item.name)) continue
    const key = `entries/${item.name}`
    const child = resolve(directory, item.name)
    const tsconfigPath = resolve(child, 'tsconfig.json')
    const jsxImportSource = existsSync(tsconfigPath)
      ? (
          JSON.parse(readFileSync(tsconfigPath, 'utf8')) as {
            compilerOptions?: { jsxImportSource?: string }
          }
        ).compilerOptions?.jsxImportSource
      : undefined
    const framework = existsSync(resolve(child, 'client/App.vue'))
      ? 'vue'
      : jsxImportSource === '@solidjs/web'
        ? 'solid'
        : undefined
    if (!framework) throw new Error('Unsupported entry framework in ' + child)
    const hasUnoImport = ['client/index.ts', 'client/index.tsx'].some(entry => {
      const entryPath = resolve(child, entry)
      return existsSync(entryPath) && readFileSync(entryPath, 'utf8').includes('virtual:uno.css')
    })
    const constants = resolve(child, 'constant/index.ts')
    const type =
      existsSync(constants) && /export const PLUGIN_NAME\b/.test(readFileSync(constants, 'utf8'))
        ? 'plugin'
        : 'node'
    entries[key] = { type, framework, unocss: unocss && hasUnoImport }
  }
  return entries
}

function sameGeneratedConfig(actual: string, expected: string): boolean {
  return actual.replace(/\s+/g, '') === expected.replace(/\s+/g, '')
}

export async function generateMultiPackage(name: string): Promise<string> {
  validateName(name)
  const root = resolve(process.cwd(), name)
  if (!isPathInside(process.cwd(), root)) throw new Error(`Unsafe target directory: ${root}`)
  if (existsSync(root)) throw new Error(`Package "${name}" already exists. Choose another name.`)

  const version = resolveCliVersion()
  const flowupVersion = `^${version}`
  const dependencies = TEMPLATE_DEPENDENCY_VERSIONS
  const packageJson = {
    name,
    type: 'module',
    version: '1.0.0',
    private: true,
    files: ['dist', 'resources'],
    scripts: {
      build: 'flowup build',
      dev: 'flowup dev',
      typecheck: 'tsc --noEmit -p tsconfig.json',
    },
    'node-red': { scope: name },
    devDependencies: {
      '@types/jquery': dependencies['@types/jquery'],
      '@types/node': dependencies['@types/node'],
      '@types/node-red': dependencies['@types/node-red'],
      '@wry-smile/flowup': flowupVersion,
      'node-red': dependencies['node-red'],
      typescript: dependencies.typescript,
      vite: dependencies.vite,
    },
  }
  const componentGuide =
    'Browse the [Solid editor components](https://github.com/wry-smile/flowup/tree/main/packages/ui-solid) and the [flowup-components skill](https://github.com/wry-smile/flowup/blob/main/cli/skills/flowup-components/SKILL.md). For Solid entries with scoped UnoCSS, copy shared controls into components/ at the package root.'
  const files: FileMap = {
    'package.json': json(packageJson),
    'flowup.config.ts': renderMultiPackageConfig(name),
    'entries/.gitkeep': '',
    'tsconfig.json': json({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'preserve',
        lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        strict: true,
        isolatedModules: true,
        noEmit: true,
        skipLibCheck: true,
        types: ['vite/client', 'node', 'jquery'],
        allowArbitraryExtensions: true,
        paths: {
          '@/*': ['./*'],
          '@shared/*': ['./shared/*'],
          '@client-shared/*': ['./client-shared/*'],
          '@runtime-shared/*': ['./runtime-shared/*'],
        },
      },
      include: [
        'flowup.config.ts',
        'entries/**/*.ts',
        'entries/**/*.tsx',
        'client-shared/**/*',
        'runtime-shared/**/*',
        'shared/**/*',
        'types/**/*.d.ts',
      ],
    }),
    'types/globals.d.ts': `/// <reference types="jquery" />\nimport type { EditorRED } from 'node-red'\n\ndeclare global {\n  const RED: EditorRED\n  const jQuery: JQueryStatic\n  const $: JQueryStatic\n}\nexport {}\n`,
    '.gitignore': 'dist\n.flowup\nnode_modules\n',
    'README.md': `# ${name}\n\nAdd entries with \`flowup gen add node example --framework vue --unocss\` or \`flowup gen add plugin sidebar\`. Then run \`pnpm install\` and \`pnpm build\`. Shared code belongs in \`shared/\`, \`runtime-shared/\`, or \`client-shared/\`.\n\n${componentGuide}\n`,
  }

  const staging = await createStagingDir(root)
  try {
    await writeFiles(staging, files)
    await commitStagedDirectory(staging, root, { replaceExisting: false })
  } catch (error) {
    await rm(staging, { recursive: true, force: true })
    throw error
  }
  p.log.success(pc.green(`Created ${name}`))
  showGenerationGuide(
    'Package ready',
    [`${name}/`, 'Add nodes and plugins when you are ready'],
    [
      `cd ${name}`,
      'flowup gen add node example --framework vue --unocss',
      'pnpm install && pnpm dev',
    ],
  )
  return root
}

export function isMultiEntryPackage(root = process.cwd()): boolean {
  return (
    existsSync(resolve(root, 'entries')) &&
    existsSync(resolve(root, 'flowup.config.ts')) &&
    existsSync(resolve(root, 'package.json'))
  )
}

export async function runMultiPackageGenerator(name?: string): Promise<void> {
  const packageName = name ?? (await promptEntryName('package', 'my-package', process.cwd()))
  const root = await generateMultiPackage(packageName)
  if (name) return

  let addAnother = await confirmOrExit({
    message: 'Add a node or plugin to this package now?',
    initialValue: true,
  })
  while (addAnother) {
    await runAddEntryGenerator({}, root)
    addAnother = await confirmOrExit({
      message: 'Add another node or plugin?',
      initialValue: false,
    })
  }
  p.outro(pc.green(`Ready: cd ${packageName} && pnpm install && pnpm dev`))
}

export async function runAddEntryGenerator(
  options: Partial<AddEntryOptions> = {},
  packageRoot = process.cwd(),
): Promise<void> {
  if (!isMultiEntryPackage(packageRoot))
    throw new Error(
      'Run this command inside a multi-entry package, or use flowup gen package first.',
    )
  const type =
    options.type ??
    (await selectOrExit<MultiEntryType>({
      message: 'What do you want to add?',
      options: [
        { value: 'node', label: 'Node' },
        { value: 'plugin', label: 'Plugin' },
      ],
      initialValue: 'node',
    }))
  const name =
    options.name ??
    (await promptEntryName(type, type === 'node' ? 'my-node' : 'my-plugin', [
      resolve(packageRoot, 'entries'),
    ]))
  const { framework, unocss } = await collectClientOptions(options)
  const locales =
    options.locales ??
    (await multiselectOrExit<LocaleCode>({
      message: 'Select locales for this entry',
      options: Object.entries(SUPPORTED_LOCALES).map(([value, label]) => ({
        value: value as LocaleCode,
        label,
      })),
      initialValues: DEFAULT_LOCALES,
      required: false,
    }))
  await addMultiEntry({ type, name, framework, unocss, locales, packageRoot })
}

export async function addMultiEntry(options: AddEntryOptions): Promise<void> {
  const { type, name } = options
  validateName(name)
  if (type !== 'node' && type !== 'plugin') throw new Error('Type must be node or plugin.')
  const framework = options.framework ?? 'solid'
  if (!isClientFramework(framework)) throw new Error(`Invalid framework: ${framework}`)
  if (options.locales?.some(locale => !(locale in SUPPORTED_LOCALES)))
    throw new Error('Unsupported locale. See flowup gen --help for --locales usage.')

  const root = resolve(options.packageRoot ?? process.cwd())
  const packagePath = resolve(root, 'package.json')
  const tsconfigPath = resolve(root, 'tsconfig.json')
  const configPath = resolve(root, 'flowup.config.ts')
  if (!isMultiEntryPackage(root))
    throw new Error('Run this command inside a package created by flowup gen package.')
  const originalPackage = await readFile(packagePath, 'utf8')
  const originalTsconfig = await readFile(tsconfigPath, 'utf8')
  const originalConfig = await readFile(configPath, 'utf8')
  const packageJson = JSON.parse(originalPackage) as Record<string, any>
  const tsconfig = JSON.parse(originalTsconfig) as Record<string, any>
  const scope = packageJson['node-red']?.scope as string | undefined
  if (!scope) throw new Error('Invalid multi-entry package metadata.')
  const previousEntries = discoverGeneratedEntries(root)
  const mayUpdateConfig = sameGeneratedConfig(
    originalConfig,
    renderMultiPackageConfig(scope, previousEntries),
  )
  const child = resolve(root, 'entries', name)
  if (!isPathInside(root, child) || existsSync(child))
    throw new Error(
      `Entry "${name}" already exists in this package, or its path is unsafe. Choose another name.`,
    )

  const files = await renderEntryFiles(
    type,
    name,
    scope,
    framework,
    !!options.unocss,
    options.locales ?? DEFAULT_LOCALES,
  )
  const nextEntries: GeneratedEntries = {
    ...previousEntries,
    [`entries/${name}`]: { type, framework, unocss: !!options.unocss },
  }
  const dependencies = packageJson.devDependencies as Record<string, string>
  const includes = tsconfig.include as string[]
  if (framework === 'solid') {
    const entryPath = `entries/${name}`
    const excluded = `${entryPath}/client/**/*.tsx`
    const excludes = (tsconfig.exclude ??= []) as string[]
    if (!excludes.includes(excluded)) excludes.push(excluded)
    packageJson.scripts.typecheck ??= 'tsc --noEmit -p tsconfig.json'
    packageJson.scripts.typecheck += ` && tsc --noEmit -p ${entryPath}/tsconfig.json`
  }
  let typeFile: string | undefined
  let typeContent: string | undefined
  if (framework === 'vue') {
    dependencies['@vitejs/plugin-vue'] = TEMPLATE_DEPENDENCY_VERSIONS['@vitejs/plugin-vue']
    dependencies.vue = TEMPLATE_DEPENDENCY_VERSIONS.vue
    const pattern = 'entries/**/*.vue'
    if (!includes.includes(pattern)) includes.push(pattern)
    typeFile = resolve(root, 'types/vue.d.ts')
    typeContent = renderVueTypes()
  } else if (framework === 'solid') {
    dependencies['@solidjs/web'] = TEMPLATE_DEPENDENCY_VERSIONS['@solidjs/web']
    dependencies['solid-js'] = TEMPLATE_DEPENDENCY_VERSIONS['solid-js']
    dependencies['@solidjs/vite-plugin'] = TEMPLATE_DEPENDENCY_VERSIONS['@solidjs/vite-plugin']
  }
  if (options.unocss) dependencies.unocss = TEMPLATE_DEPENDENCY_VERSIONS.unocss

  const staging = await createStagingDir(child)
  let committed = false
  let createdTypeFile = false
  try {
    await writeFiles(staging, files)
    await commitStagedDirectory(staging, child, { replaceExisting: false })
    committed = true
    await writeFile(packagePath, json(packageJson), 'utf8')
    await writeFile(tsconfigPath, json(tsconfig), 'utf8')
    if (mayUpdateConfig) await writeFile(configPath, renderMultiPackageConfig(scope, nextEntries))
    if (typeFile && typeContent && !existsSync(typeFile)) {
      await writeFile(typeFile, typeContent, { flag: 'wx' })
      createdTypeFile = true
    }
  } catch (error) {
    await writeFile(packagePath, originalPackage, 'utf8')
    await writeFile(tsconfigPath, originalTsconfig, 'utf8')
    if (mayUpdateConfig) await writeFile(configPath, originalConfig, 'utf8')
    if (createdTypeFile && typeFile) await rm(typeFile, { force: true })
    if (committed) await rm(child, { recursive: true, force: true })
    else await rm(staging, { recursive: true, force: true })
    throw error
  }
  p.log.success(pc.green(`Added ${type} ${name}`))
  showGenerationGuide(
    `${type === 'node' ? 'Node' : 'Plugin'} ready`,
    [
      `entries/${name}`,
      `flowup.config.ts ${mayUpdateConfig ? 'updated' : 'kept (custom configuration)'}`,
    ],
    ['pnpm install', 'pnpm typecheck', 'pnpm dev'],
  )
  if (!mayUpdateConfig)
    p.note(renderMultiPackageConfig(scope, nextEntries).trim(), 'Suggested generated config')
}

async function renderEntryFiles(
  type: MultiEntryType,
  name: string,
  scope: string,
  framework: ClientFramework,
  unocss: boolean,
  locales: LocaleCode[],
): Promise<FileMap> {
  const context = createContext({
    name,
    multiEntry: true,
    scope,
    locales,
    flowupVersion: resolveCliVersion(),
    clientFramework: framework,
    unocss,
  })
  const template = type === 'node' ? await nodeTemplate(context) : await pluginTemplate(context)
  const files: FileMap = {}
  if (framework === 'solid') {
    files['tsconfig.json'] = json({
      extends: '../../tsconfig.json',
      compilerOptions: {
        jsx: 'preserve',
        jsxImportSource: '@solidjs/web',
      },
      exclude: [],
      include: [
        'client/**/*.ts',
        'client/**/*.tsx',
        'constant/**/*.ts',
        'types/**/*.ts',
        '../../types/globals.d.ts',
        '../../client-shared/**/*.ts',
        '../../shared/**/*.ts',
      ],
    })
  }
  for (const [filename, source] of Object.entries(template)) {
    if (
      filename !== 'x18n.config.ts' &&
      !/^(runtime|client|constant|types|icons|resources|locales)\//.test(filename)
    )
      continue
    if (filename === 'types/globals.d.ts' || filename === 'types/vue.d.ts') continue
    let content = source
    if (filename === 'client/index.ts' || filename === 'client/index.tsx')
      content = content.replaceAll(`'${name}-icon.svg'`, `'icon.svg'`)
    files[filename] = content
  }
  files['icons/README.md'] =
    `Icons for ${name}. Icon files are emitted beside the entry under dist/${name}/icons/. Set the Node-RED client icon to 'icon.svg' (the filename only).\n`
  files['resources/README.md'] =
    `Resources for ${name}. After build they are served from resources/<package-name>/${name}/<file>.\n`
  files['README.md'] =
    `# ${name}\n\n${type === 'node' ? 'Node' : 'Plugin'} entry in the ${scope} package. The runtime, client, constant, types, locales, icons, and resources directories follow the single-entry scaffold. Run flowup build from the package root.\n\nInstall x18n (antfu.x18n) in VS Code and select a display locale. This entry has its own x18n.config.ts for inline $t translations.\n`
  if (framework === 'solid')
    files['README.md'] += '\nSee the package README for shared Solid editor components.\n'
  return files
}
