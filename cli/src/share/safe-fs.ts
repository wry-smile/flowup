import { createHash, randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, open, readdir, realpath, rename, rm, stat } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import process from 'node:process'

const STALE_STAGING_AGE_MS = 24 * 60 * 60 * 1000
const STALE_LOCK_AGE_MS = 5 * 60 * 1000

export async function canonicalPath(filePath: string): Promise<string> {
  const absolutePath = resolve(filePath)
  if (existsSync(absolutePath)) return realpath(absolutePath)

  const parent = dirname(absolutePath)
  if (parent === absolutePath) return absolutePath

  return join(await canonicalPath(parent), basename(absolutePath))
}

export function isPathInside(parentDir: string, childPath: string): boolean {
  const relPath = relative(parentDir, childPath)
  return (
    relPath !== '' && relPath !== '..' && !relPath.startsWith('..' + sep) && !isAbsolute(relPath)
  )
}

export function pathsOverlap(left: string, right: string): boolean {
  return left === right || isPathInside(left, right) || isPathInside(right, left)
}

export interface CreateStagingDirOptions {
  tempRoot?: string
}

export async function createStagingDir(
  finalDir: string,
  options: CreateStagingDirOptions = {},
): Promise<string> {
  const resolvedFinal = resolve(finalDir)
  const parentDir = dirname(resolvedFinal)
  const stagingRoot = resolve(options.tempRoot ?? parentDir)
  await mkdir(parentDir, { recursive: true })
  await mkdir(stagingRoot, { recursive: true })
  await withOutputLock(
    resolvedFinal,
    async () => {
      await recoverInterruptedCommit(resolvedFinal, stagingRoot)
      await cleanupStaleStagingDirs(
        stagingRoot,
        options.tempRoot ? '.flowup-tmp-' : `.${basename(resolvedFinal)}.flowup-tmp-`,
        Boolean(options.tempRoot),
      )
      if (options.tempRoot)
        await cleanupStaleStagingDirs(parentDir, `.${basename(resolvedFinal)}.flowup-tmp-`)
    },
    stagingRoot,
  )

  const prefix = options.tempRoot
    ? `.flowup-tmp-${basename(resolvedFinal)}-`
    : `.${basename(resolvedFinal)}.flowup-tmp-`
  const owner = options.tempRoot ? `${process.pid}-` : ''
  const stagingDir = join(stagingRoot, `${prefix}${owner}${randomUUID()}`)
  await mkdir(stagingDir)
  return stagingDir
}

export interface CommitStagedDirectoryOptions {
  /** Runs under the output lock after recovery, before replacing the previous tree. */
  prepareCommit?: () => Promise<void>
  replaceExisting?: boolean
  transactionRoot?: string
}

export async function commitStagedDirectory(
  stagingDir: string,
  finalDir: string,
  options: CommitStagedDirectoryOptions = {},
): Promise<void> {
  const resolvedStaging = resolve(stagingDir)
  const resolvedFinal = resolve(finalDir)
  const transactionRoot = resolve(options.transactionRoot ?? dirname(resolvedFinal))
  await mkdir(transactionRoot, { recursive: true })
  await withOutputLock(
    resolvedFinal,
    async () => {
      const backupDir = getBackupDir(resolvedFinal, transactionRoot)
      await recoverInterruptedCommit(resolvedFinal, transactionRoot)
      const hadExistingOutput = existsSync(resolvedFinal)
      if (hadExistingOutput && options.replaceExisting === false)
        throw new Error(`Target directory already exists: ${resolvedFinal}`)

      await options.prepareCommit?.()
      if (hadExistingOutput) await rename(resolvedFinal, backupDir)

      try {
        await rename(resolvedStaging, resolvedFinal)
      } catch (error) {
        if (hadExistingOutput && existsSync(backupDir)) await rename(backupDir, resolvedFinal)
        throw error
      }

      if (hadExistingOutput) await rm(backupDir, { recursive: true, force: true })
    },
    transactionRoot,
  )
}

async function recoverInterruptedCommit(finalDir: string, transactionRoot: string): Promise<void> {
  const backupDir = getBackupDir(finalDir, transactionRoot)
  if (!existsSync(backupDir)) return

  if (existsSync(finalDir)) {
    await rm(backupDir, { recursive: true, force: true })
    return
  }

  await rename(backupDir, finalDir)
}

async function cleanupStaleStagingDirs(
  parentDir: string,
  prefix: string,
  hasOwnerPid = false,
): Promise<void> {
  for (const entry of await readdir(parentDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith(prefix)) continue
    const stagingDir = join(parentDir, entry.name)
    const stagingStats = await stat(stagingDir)
    const age = Date.now() - stagingStats.mtimeMs
    const ownerMatch = hasOwnerPid
      ? /-(\d+)-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/u.exec(entry.name)
      : undefined
    const ownerIsAlive = ownerMatch ? isProcessAlive(Number(ownerMatch[1])) : false
    if (ownerMatch ? !ownerIsAlive : age >= STALE_STAGING_AGE_MS)
      await rm(stagingDir, { recursive: true, force: true })
  }
}

function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== 'ESRCH'
  }
}

function getBackupDir(finalDir: string, transactionRoot: string): string {
  if (transactionRoot === dirname(finalDir))
    return join(transactionRoot, `.${basename(finalDir)}.flowup-backup`)
  return join(transactionRoot, `.flowup-backup-${basename(finalDir)}-${getPathHash(finalDir)}`)
}

function getLockPath(finalDir: string, transactionRoot: string): string {
  if (transactionRoot === dirname(finalDir))
    return join(transactionRoot, `.${basename(finalDir)}.flowup-lock`)
  return join(transactionRoot, `.flowup-lock-${getPathHash(finalDir)}`)
}

function getPathHash(filePath: string): string {
  return createHash('sha256').update(resolve(filePath)).digest('hex').slice(0, 12)
}

async function withOutputLock<T>(
  finalDir: string,
  action: () => Promise<T>,
  transactionRoot = dirname(finalDir),
): Promise<T> {
  const lockPath = getLockPath(finalDir, transactionRoot)
  const lock = await acquireOutputLock(lockPath)
  try {
    return await action()
  } finally {
    try {
      await lock.close()
    } finally {
      await rm(lockPath, { force: true })
    }
  }
}

async function acquireOutputLock(lockPath: string) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const lock = await open(lockPath, 'wx')
      try {
        await lock.writeFile(
          `${JSON.stringify({ pid: process.pid, createdAt: new Date().toISOString() })}\n`,
        )
        return lock
      } catch (error) {
        await lock.close()
        await rm(lockPath, { force: true })
        throw error
      }
    } catch (error) {
      if (!isAlreadyExistsError(error)) throw error

      let lockStats
      try {
        lockStats = await stat(lockPath)
      } catch (statError) {
        if (isNotFoundError(statError)) continue
        throw statError
      }
      if (Date.now() - lockStats.mtimeMs < STALE_LOCK_AGE_MS) {
        throw new Error(`Another Flowup operation is committing output: ${lockPath}`, {
          cause: error,
        })
      }
      await rm(lockPath, { force: true })
    }
  }

  throw new Error(`Unable to acquire Flowup output lock: ${lockPath}`)
}

function isAlreadyExistsError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error && error.code === 'EEXIST'
}

function isNotFoundError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}
