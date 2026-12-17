import { join } from 'node:path'
import process from 'node:process'
import { findUp } from 'find-up'

const FLOWUP_CONFIG_CANDIDATES = [
  'flowup.config.ts',
  'flowup.config.js',
  'flowup.config.mjs',
  'flowup.config.cjs',
]

export async function findFlowupConfig(startDir: string = process.cwd()): Promise<string> {
  return (
    (await findUp(FLOWUP_CONFIG_CANDIDATES, { cwd: startDir, type: 'file' })) ??
    join(startDir, 'flowup.config.ts')
  )
}
