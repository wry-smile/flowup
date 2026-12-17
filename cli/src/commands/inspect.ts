import type { Command } from 'commander'
import { resolve } from 'node:path'
import process from 'node:process'
import { findFlowupConfig } from '../share/config-file'
import { resolveProject, selectEntries, checkOutput } from './build/project'

export function registerInspectCommand(program: Command) {
  program
    .command('inspect')
    .description('Resolve entries and check output paths without building.')
    .option('--cwd <path>', 'Project directory')
    .option('--config <path>', 'Path to flowup.config.ts')
    .option('--entry <names>', 'Select configured entries by name, separated by commas')
    .option('--json', 'Print machine-readable JSON')
    .action(async (options: { cwd?: string; config?: string; entry?: string; json?: boolean }) => {
      try {
        const cwd = resolve(options.cwd ?? process.cwd())
        const file = options.config ? resolve(cwd, options.config) : await findFlowupConfig(cwd)
        const project = await resolveProject(file)
        const entries = selectEntries(project, options.entry).map(entry => {
          const dir = resolve(project.outDir, entry.dir)
          return {
            name: entry.name,
            type: entry.options.type,
            module: entry.manifest.name,
            nodeRedName: entry.nodeRedName,
            i18nNamespace: entry.i18nNamespace,
            resourceBase: entry.resourceBase,
            runtime: entry.runtime,
            client: entry.client,
            template: entry.template,
            assets: entry.assets,
            output: {
              runtime: resolve(dir, entry.stem + '.js'),
              editor: resolve(dir, entry.stem + '.html'),
              package: resolve(project.outDir, entry.packageDir, 'package.json'),
            },
          }
        })
        await checkOutput(project, project.outDir, false)
        if (options.json) {
          console.log(
            JSON.stringify(
              { config: file, root: project.root, outDir: project.outDir, entries },
              null,
              2,
            ),
          )
          return
        }
        console.log('Config  ' + file)
        for (const entry of entries) {
          console.log(
            '\n' +
              entry.name +
              ' (' +
              entry.type +
              ')  ' +
              entry.module +
              ' / ' +
              entry.nodeRedName,
          )
          console.log('  Runtime  ' + entry.runtime + ' → ' + entry.output.runtime)
          console.log('  Editor   ' + entry.client + ' → ' + entry.output.editor)
          console.log('  Template ' + entry.template)
          console.log('  Assets   ' + entry.assets)
        }
      } catch (error) {
        console.error('Inspect failed:', error instanceof Error ? error.message : String(error))
        process.exitCode = 1
      }
    })
}
