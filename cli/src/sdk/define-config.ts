import type { UserConfig } from 'vite'

export interface FlowupNodeRedDevConfig {
  /** Node-RED port. Defaults to 1880. */
  port?: number
  /** Host/interface for the editor. Defaults to Node-RED's own setting. */
  host?: string
  /** Node-RED data directory, relative to the Flowup package root. */
  userDir?: string
  /** Existing Node-RED settings.js, relative to the Flowup config file. */
  settingsFile?: string
  /** Flow file name passed to Node-RED. */
  flowsFile?: string
  /** Open the editor without starting flows. */
  safe?: boolean
}

export interface FlowupViteContext {
  name: string
  type: 'node' | 'plugin'
  mode: 'runtime' | 'editor'
  root: string
  entryRoot: string
}

export type FlowupViteOptions =
  | (Omit<UserConfig, 'plugins'> & { plugins?: never })
  | ((context: FlowupViteContext) => UserConfig)

export interface FlowupBuildConfig {
  vite?: {
    shared?: FlowupViteOptions
    runtime?: FlowupViteOptions
    editor?: FlowupViteOptions
  }
  clientAssets?: 'inline' | 'external'
}

export interface FlowupConfig extends FlowupBuildConfig {
  /** Maximum simultaneous entry builds. Defaults to 2. */
  concurrency?: number
  scope: string
  root?: string
  outDir?: string
  nodeRed?: FlowupNodeRedDevConfig
  dev?: {
    /** Refresh automatically (default), prompt each time, or disable. */
    reload?: 'auto' | 'prompt' | false
    /** Reopen the previous node drawer after refresh. Defaults to true. */
    restoreEditor?: boolean
    /** Open the browser once when the preview is ready. */
    open?: boolean
  }
  entries: Record<string, FlowupEntryConfig>
  package?: {
    /** One package per entry by default, or a shared Node-RED package in outDir. */
    mode?: 'independent' | 'collection'
    extra?: Record<string, unknown>
  }
}

export interface FlowupEntryConfig extends FlowupBuildConfig {
  type: 'node' | 'plugin'
  /** Relative to the project. Defaults to entries/<name>. */
  root?: string
  /** Source paths are relative to the entry root. */
  runtime?: string
  client?: string
  template?: string
  assets?: string
  /** Module directory and file stem under outDir. Defaults to <name>/<name>. */
  output?: string
  nodeRedName?: string
}

export function defineConfig(config: FlowupConfig): FlowupConfig {
  return config
}
