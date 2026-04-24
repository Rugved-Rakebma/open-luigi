import type { ServerConfig, ServerSaveConfig } from './MCPTypes'

/**
 * Transform a user-friendly ServerConfig into backend ServerSaveConfig
 * This transformation is used when saving servers to the database
 */
export function transformServerConfig(config: ServerConfig): ServerSaveConfig {
  const isHTTPServer = config.type === 'http-streamable'

  // Transform environment variables
  const env = config.envVars.reduce((acc, { key, value }) => {
    if (key.trim() && value.trim()) {
      acc[key.trim()] = value.trim()
    }
    return acc
  }, {} as Record<string, string>)

  // Build the save configuration
  const saveConfig: ServerSaveConfig = {
    name: config.name,
    transport_type: isHTTPServer ? 'HttpStreamable' : 'Stdio',
    command: isHTTPServer ? undefined : 'npx',
    args: isHTTPServer ? [] : ['-y', (config as any).packageName?.trim() || ''],
    env,
    working_dir: undefined,
    url: null,
    headers: {}
  }

  // Add HTTP-specific fields
  if (isHTTPServer) {
    const httpConfig = config as any // We know this is HTTPServerConfig
    saveConfig.url = httpConfig.url || null
    saveConfig.headers = httpConfig.headers || {}
  }

  return saveConfig
}

/**
 * Transform backend server data back into user-friendly ServerConfig
 * This is used when loading servers from the database for editing
 */
export function transformServerFromBackend(server: any): ServerConfig {
  const isHTTPServer = server.url || server.transport_type === 'HttpStreamable'

  // Extract package name from args for NPM servers
  let packageName = ''
  if (!isHTTPServer && server.args && Array.isArray(server.args)) {
    const yIndex = server.args.indexOf('-y')
    if (yIndex !== -1 && yIndex < server.args.length - 1) {
      packageName = server.args[yIndex + 1]
    }
  }

  // Transform env object to array
  const envVars = Object.entries(server.env || {}).map(([key, value]) => ({
    key,
    value: value as string
  }))

  if (isHTTPServer) {
    return {
      type: 'http-streamable',
      name: server.name,
      url: server.url || '',
      headers: server.headers || {},
      envVars
    }
  } else {
    return {
      type: 'package',
      name: server.name,
      packageName,
      envVars
    }
  }
}