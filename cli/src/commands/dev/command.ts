import type { Command } from 'commander'
import process from 'node:process'
import { runDev } from './impl'

export interface DevCommandOptions {
  cwd?: string
  config?: string
  entry?: string
  concurrency?: number
  open?: boolean
  reload?: boolean
}

export function registerDevCommand(program: Command): void {
  program
    .command('dev')
    .description('Build and watch the current Flowup package, restarting Node-RED after changes.')
    .option('--open', 'Open the browser once Node-RED is ready')
    .option('--no-reload', 'Disable browser reloads and update prompts')
    .option('--entry <names>', 'Select configured entries by name, separated by commas')
    .option('--concurrency <count>', 'Maximum simultaneous entry builds (default 2)', Number)
    .option('--cwd <path>', 'Package directory, defaults to process.cwd()')
    .option('--config <path>', 'Path to flowup.config.ts (or another supported config file)')
    .action(async (options: DevCommandOptions) => {
      try {
        await runDev(options)
      } catch (error) {
        console.error('Dev preview failed:', error)
        process.exitCode = 1
      }
    })
}
