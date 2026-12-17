#!/usr/bin/env node

import process from 'node:process'
import { Command } from 'commander'
import { registerInspectCommand } from '../src/commands/inspect'
import { registerBuildCommand } from '../src/commands/build/command'
import { registerDevCommand } from '../src/commands/dev/command'
import { registerGenCommand } from '../src/commands/gen/command'
import { resolveCliVersion } from '../src/share/cli-pkg'

const program = new Command()

program
  .name('flowup')
  .description('CLI tool for scaffolding Node-RED custom nodes and plugins.')
  .version(resolveCliVersion())

registerBuildCommand(program)
registerInspectCommand(program)
registerDevCommand(program)
registerGenCommand(program)

await program.parseAsync(process.argv)
