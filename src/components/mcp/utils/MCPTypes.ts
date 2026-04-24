// Discriminated unions for better type safety
export interface EnvVar {
  key: string
  value: string
}

// Base config shared by all server types
interface BaseServerConfig {
  name: string
  envVars: EnvVar[]
}

// NPM Package server configuration
export interface NPMServerConfig extends BaseServerConfig {
  type: 'package'
  packageName: string
}

// HTTP Streamable server configuration
export interface HTTPServerConfig extends BaseServerConfig {
  type: 'http-streamable'
  url: string
  headers: Record<string, string>
}

// Union type for all server configurations
export type ServerConfig = NPMServerConfig | HTTPServerConfig

// Server save configuration (what gets sent to backend)
export interface ServerSaveConfig {
  name: string
  transport_type: 'Stdio' | 'HttpStreamable'
  command?: string
  args: string[]
  env: Record<string, string>
  working_dir?: string
  url?: string | null
  headers?: Record<string, string>
}

// Helper type guards
export const isNPMServer = (config: ServerConfig): config is NPMServerConfig => {
  return config.type === 'package'
}

export const isHTTPServer = (config: ServerConfig): config is HTTPServerConfig => {
  return config.type === 'http-streamable'
}