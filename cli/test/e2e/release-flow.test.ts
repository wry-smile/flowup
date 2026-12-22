type Manifest = {
  name: string
  version: string
  bin: { flowup: string }
  exports: Record<string, { types: string; import: string }>
  dependencies: Record<string, string>
  peerDependencies: Record<string, string>
}
type Pack = { files: { path: string }[]; version: string; filename: string; tarball: string }
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { appendFile, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { createTemporaryRoot, writeJson } from '../helpers/fixtures'

const execFileAsync = promisify(execFile)
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const cliDir = join(repositoryRoot, 'cli')
const probeScript = join(repositoryRoot, 'cli/test/helpers/node-red-probe.ts')
// execFile cannot launch Windows .cmd shims directly.
const windows = process.platform === 'win32'
const npmCommand = windows
  ? join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')
  : 'npm'
const pnpmCommand = windows ? (process.env.npm_execpath ?? 'pnpm.exe') : 'pnpm'

test(
  'published CLI drives gen, build, pack, install, and Node-RED load',
  {
    skip: process.env.FLOWUP_SKIP_RELEASE_E2E ? 'FLOWUP_SKIP_RELEASE_E2E is set' : false,
    timeout: Number(process.env.FLOWUP_E2E_TIMEOUT_MS ?? 600_000),
  },
  async t => {
    const rootDir = await createTemporaryRoot(t, 'flowup-release-e2e-')
    const packDir = join(rootDir, 'packs')
    const consumerDir = join(rootDir, 'consumer')
    const componentsDir = join(consumerDir, 'components')
    await mkdir(packDir, { recursive: true })
    await mkdir(componentsDir, { recursive: true })

    const cliPack = await packPackage(cliDir, packDir)
    assertTarballFiles(cliPack, [
      'LICENSE',
      'README.md',
      'dist/bin/flowup.js',
      'dist/index.d.ts',
      'dist/index.js',
      'package.json',
      'skills/flowup-consumer/SKILL.md',
      'skills/flowup-components/SKILL.md',
    ])

    await writeJson(join(consumerDir, 'package.json'), {
      name: 'flowup-release-e2e-consumer',
      version: '1.0.0',
      private: true,
    })
    await run(npmCommand, installArguments(cliPack.tarball), { cwd: consumerDir })

    const installed = join(consumerDir, 'node_modules/@wry-smile/flowup')
    const manifest: Manifest = JSON.parse(await readFile(join(installed, 'package.json'), 'utf8'))
    assert.equal(manifest.version, cliPack.version)
    for (const entry of Object.values(manifest.exports)) {
      for (const path of [entry.types, entry.import])
        assert.ok(existsSync(join(installed, path)), `Missing packed entry ${path}`)
    }
    for (const deps of [manifest.dependencies, manifest.peerDependencies]) {
      for (const version of Object.values(deps))
        assert.doesNotMatch(version, /^(catalog|workspace|link|file):/)
    }
    const binShim = join(
      consumerDir,
      'node_modules/.bin',
      process.platform === 'win32' ? 'flowup.cmd' : 'flowup',
    )
    assert.equal(existsSync(binShim), true)
    const flowupBin = windows ? join(installed, manifest.bin.flowup) : binShim

    await run(
      flowupBin,
      [
        'gen',
        '--type',
        'node',
        '--name',
        'e2e-node',
        '--locales',
        'en-US',
        '--framework',
        'vue',
        '--unocss=false',
        '--non-interactive',
      ],
      { cwd: componentsDir },
    )
    await run(
      flowupBin,
      [
        'gen',
        '--type',
        'plugin',
        '--name',
        'e2e-plugin',
        '--locales',
        'en-US',
        '--framework',
        'vue',
        '--unocss=false',
        '--non-interactive',
      ],
      { cwd: componentsDir },
    )

    const nodeDir = join(componentsDir, 'e2e-node')
    const pluginDir = join(componentsDir, 'e2e-plugin')
    const mixedDir = join(componentsDir, 'mixed')
    await run(flowupBin, ['gen', 'package', 'mixed'], { cwd: componentsDir })
    for (const [type, name, framework] of [
      ['node', 'solid-node', 'solid'],
      ['plugin', 'solid-plugin', 'solid'],
      ['node', 'vue-node', 'vue'],
    ]) {
      await run(flowupBin, ['gen', 'add', type, name, '--framework', framework, '--unocss'], {
        cwd: mixedDir,
      })
    }

    // Install only build dependencies alongside the packed CLI, outside the repository.
    const tools = new Map()
    for (const dir of [nodeDir, pluginDir, mixedDir]) {
      const { devDependencies } = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
      assert.equal(devDependencies[manifest.name], `^${manifest.version}`)
      for (const [name, version] of Object.entries(devDependencies)) {
        if (name === manifest.name || name === 'node-red' || name.startsWith('@types/')) continue
        tools.set(name, version)
      }
    }
    await run(
      npmCommand,
      installArguments(...Array.from(tools, ([name, version]) => `${name}@${version}`)),
      { cwd: consumerDir },
    )
    await run(flowupBin, ['build'], { cwd: mixedDir })
    for (const name of ['solid-node', 'solid-plugin', 'vue-node'])
      assert.ok(existsSync(join(mixedDir, 'dist', name, name + '.html')), name)

    await writeFile(join(nodeDir, 'resources/e2e.txt'), 'e2e-node-resource\n', 'utf8')
    await appendFile(
      join(nodeDir, 'client/editor.html'),
      '<a data-e2e-resource href="resources/e2e-node/e2e.txt">resource</a>\n',
      'utf8',
    )

    await run(flowupBin, ['build'], { cwd: nodeDir })
    await run(flowupBin, ['build'], { cwd: pluginDir })
    assert.equal(existsSync(join(nodeDir, 'dist/package.json')), true)
    assert.equal(existsSync(join(pluginDir, 'dist/package.json')), true)

    await assertGeneratedMetadata(nodeDir, 'node-red-node')
    await assertGeneratedMetadata(pluginDir, 'node-red-plugin')

    const componentPackDir = join(packDir, 'components')
    await mkdir(componentPackDir)
    const nodePack = await packPackage(nodeDir, componentPackDir)
    const pluginPack = await packPackage(pluginDir, componentPackDir)
    assertTarballFiles(nodePack, [
      'LICENSE',
      'README.md',
      'dist/e2e-node.html',
      'dist/e2e-node.js',
      'dist/package.json',
      'package.json',
      'dist/resources/e2e.txt',
      'resources/e2e.txt',
    ])
    assertTarballFiles(pluginPack, [
      'LICENSE',
      'README.md',
      'dist/e2e-plugin.js',
      'dist/package.json',
      'package.json',
    ])

    const modulePackDir = join(packDir, 'modules')
    const nodeModule = await packPackage(join(nodeDir, 'dist'), modulePackDir)
    const pluginModule = await packPackage(join(pluginDir, 'dist'), modulePackDir)
    assertTarballFiles(nodeModule, [
      'package.json',
      'e2e-node.js',
      'e2e-node.html',
      'resources/e2e.txt',
    ])
    assertTarballFiles(pluginModule, ['package.json', 'e2e-plugin.js', 'e2e-plugin.html'])
    const singleUserDir = join(rootDir, 'node-red-single')
    await installNodeRedPackages(singleUserDir, [nodePack.tarball, pluginPack.tarball])
    await runNodeRedProbe(rootDir, 'single-probe.json', {
      userDir: singleUserDir,
      nodes: ['e2e-node'],
      plugins: ['e2e-plugin'],
      requests: [
        { path: '/resources/e2e-node/e2e.txt', includes: 'e2e-node-resource' },
        {
          path: '/nodes/e2e-node/e2e-node',
          includes: 'data-e2e-resource',
        },

        {
          path: '/plugins/e2e-plugin/e2e-plugin',
          includes: 'RED.plugins.registerPlugin',
        },
      ],
    })

    const moduleUserDir = join(rootDir, 'node-red-modules')
    await installNodeRedPackages(moduleUserDir, [nodeModule.tarball, pluginModule.tarball])
    await runNodeRedProbe(rootDir, 'modules-probe.json', {
      userDir: moduleUserDir,
      nodes: ['e2e-node'],
      plugins: ['e2e-plugin'],
      requests: [
        { path: '/nodes/e2e-node/e2e-node', includes: 'data-e2e-resource' },
        { path: '/plugins/e2e-plugin/e2e-plugin', includes: 'RED.plugins.registerPlugin' },
        { path: '/resources/e2e-node/e2e.txt', includes: 'e2e-node-resource' },
      ],
    })

    // Release the exact archive that passed the consumer and Node-RED checks.
    if (process.env.FLOWUP_VERIFIED_TARBALL)
      await copyFile(cliPack.tarball, process.env.FLOWUP_VERIFIED_TARBALL)
  },
)

async function packPackage(packageDir: string, packDir: string): Promise<Pack> {
  await mkdir(packDir, { recursive: true })
  const { stdout } = await run(pnpmCommand, ['pack', '--json', '--pack-destination', packDir], {
    cwd: packageDir,
  })
  const parsedResult = JSON.parse(stdout)
  const result = Array.isArray(parsedResult)
    ? parsedResult[0]
    : parsedResult.files
      ? parsedResult
      : Object.values(parsedResult)[0]
  assert.ok(result?.filename, `npm pack returned no filename for ${packageDir}`)
  return {
    ...result,
    tarball: resolve(packDir, result.filename),
  }
}

function assertTarballFiles(packResult: Pack, requiredPaths: string[]) {
  const paths = new Set(packResult.files.map(file => file.path))
  for (const requiredPath of requiredPaths)
    assert.ok(paths.has(requiredPath), `Missing ${requiredPath} in ${packResult.filename}`)
}

async function assertGeneratedMetadata(packageDir: string, expectedKeyword: string) {
  const packageJson = JSON.parse(await readFile(join(packageDir, 'package.json'), 'utf8'))
  assert.equal(packageJson.license, 'MIT')
  assert.ok(packageJson.description)
  assert.ok(packageJson.keywords.includes('node-red'))
  assert.ok(packageJson.keywords.includes(expectedKeyword))
  assert.match(await readFile(join(packageDir, 'LICENSE'), 'utf8'), /MIT License/)
}

async function installNodeRedPackages(userDir: string, tarballs: string[]) {
  await mkdir(userDir, { recursive: true })
  await writeJson(join(userDir, 'package.json'), {
    name: `flowup-e2e-${userDir.endsWith('single') ? 'single' : 'modules'}`,
    version: '1.0.0',
    private: true,
  })
  await run(npmCommand, installArguments(...tarballs), { cwd: userDir })
}

function installArguments(...packages: string[]) {
  return [
    'install',
    '--prefer-offline',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--no-package-lock',
    '--save-exact',
    ...packages,
  ]
}

async function runNodeRedProbe(rootDir: string, fileName: string, config: unknown) {
  const configPath = join(rootDir, fileName)
  await writeJson(configPath, config)
  const { stdout } = await run(
    process.execPath,
    ['--import', import.meta.resolve('tsx'), probeScript, configPath],
    {
      cwd: repositoryRoot,
    },
  )
  const result = JSON.parse(stdout.trim())
  assert.ok(result.nodeRedVersion)
}

async function run(command: string, args: string[], options: { cwd: string }) {
  try {
    const script = windows && /\.[cm]?js$/i.test(command)
    return await execFileAsync(
      script ? process.execPath : command,
      script ? [command, ...args] : args,
      {
        ...options,
        env: {
          ...process.env,
          ...(process.env.FLOWUP_E2E_NPM_CACHE && {
            npm_config_cache: process.env.FLOWUP_E2E_NPM_CACHE,
          }),
          NO_COLOR: '1',
        },
        maxBuffer: 20 * 1024 * 1024,
      },
    )
  } catch (error) {
    if (!(error instanceof Error)) throw error
    const details = [
      error.message,
      'stdout' in error && error.stdout,
      'stderr' in error && error.stderr,
    ]
      .filter(Boolean)
      .join('\n')
    throw new Error(`Command failed: ${command} ${args.join(' ')}\n${details}`, { cause: error })
  }
}
