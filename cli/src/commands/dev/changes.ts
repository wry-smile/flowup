import type { Project } from '../build/project'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { isPathInside } from '../../share/safe-fs'
import { selectEntries } from '../build/project'

/** Changes outside explicit entry roots (including shared sources) invalidate the whole preview. */
export function affectedEntries(
  project: Project,
  selection: string | undefined,
  inputs: ReadonlyMap<string, ReadonlySet<string>>,
  paths: Iterable<string>,
): string[] {
  const active = selectEntries(project, selection)
  const all = active.map(entry => entry.name)
  const affected = new Set<string>()
  for (const path of paths) {
    if (path === project.file || path === join(project.root, 'package.json')) return all
    const owners = project.entries.filter(entry => isPathInside(entry.entryRoot, path))
    if (!owners.length) return all
    for (const entry of active) {
      if (
        owners.includes(entry) ||
        inputs.get(entry.name)?.has(path) ||
        [entry.runtime, entry.client, entry.template].includes(path) ||
        ['resources', 'icons', 'locales'].some(dir => isPathInside(join(entry.assets, dir), path))
      ) {
        affected.add(entry.name)
      }
    }
  }
  // A removed output must be rebuilt before Node-RED restarts.
  for (const entry of active) {
    const dir = resolve(project.outDir, entry.dir)
    if (
      !existsSync(join(project.outDir, entry.packageDir, 'package.json')) ||
      ![entry.stem + '.js', entry.stem + '.html'].every(file => existsSync(join(dir, file)))
    )
      affected.add(entry.name)
  }
  return all.filter(name => affected.has(name))
}
