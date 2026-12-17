import type { Command } from 'commander'
import process from 'node:process'
import { runBuild, type BuildOptions } from './impl'

export function registerBuildCommand(program: Command): void {
  program
    .command('build')
    .description('Build a Node-RED node or plugin using flowup.config.ts as the entry point.')
    .option('--entry <names>', 'Select configured entries by name, separated by commas')
    .option('--concurrency <count>', 'Maximum simultaneous entry builds (default 2)', Number)
    .option('--cwd <path>', 'Working directory, defaults to process.cwd()')
    .option('--config <path>', 'Path to flowup.config.ts, defaults to find-up from cwd')
    .option('--mode <mode>', 'Build mode: runtime, editor, or all', 'all')
    .action(async (options: BuildOptions) => {
      try {
        await runBuild(options)
      } catch (error) {
        console.error('Build failed:', error)
        process.exitCode = 1
      }
    })
}
