import { useState, useCallback } from 'react'
import type { ServerConfig } from './MCPTypes'

/**
 * Custom hook for managing server configuration state
 * Handles env vars, headers, and mask visibility
 */
export function useServerConfig(initialConfig: ServerConfig) {
  const [config, setConfig] = useState<ServerConfig>(initialConfig)
  const [maskedEnvVars, setMaskedEnvVars] = useState<Set<number>>(new Set())
  const [maskedHeaders, setMaskedHeaders] = useState<Set<number>>(new Set())

  // Environment variable handlers
  const addEnvVar = useCallback(() => {
    setConfig(prev => ({
      ...prev,
      envVars: [...prev.envVars, { key: '', value: '' }]
    }))
  }, [])

  const updateEnvVar = useCallback((index: number, field: 'key' | 'value', value: string) => {
    setConfig(prev => ({
      ...prev,
      envVars: prev.envVars.map((env, i) =>
        i === index ? { ...env, [field]: value } : env
      )
    }))
  }, [])

  const removeEnvVar = useCallback((index: number) => {
    setConfig(prev => ({
      ...prev,
      envVars: prev.envVars.filter((_, i) => i !== index)
    }))
    setMaskedEnvVars(prev => {
      const newMasked = new Set(prev)
      newMasked.delete(index)
      return newMasked
    })
  }, [])

  const toggleEnvMask = useCallback((index: number) => {
    setMaskedEnvVars(prev => {
      const newMasked = new Set(prev)
      if (newMasked.has(index)) {
        newMasked.delete(index)
      } else {
        newMasked.add(index)
      }
      return newMasked
    })
  }, [])

  // Header handlers (only for HTTP servers)
  const updateHeader = useCallback((key: string, value: string) => {
    if (config.type !== 'http-streamable') return

    setConfig(prev => {
      if (prev.type !== 'http-streamable') return prev
      return {
        ...prev,
        headers: {
          ...prev.headers,
          [key]: value
        }
      }
    })
  }, [config.type])

  const removeHeader = useCallback((key: string) => {
    if (config.type !== 'http-streamable') return

    setConfig(prev => {
      if (prev.type !== 'http-streamable') return prev
      const newHeaders = { ...prev.headers }
      delete newHeaders[key]
      return {
        ...prev,
        headers: newHeaders
      }
    })
  }, [config.type])

  const addHeader = useCallback(() => {
    if (config.type !== 'http-streamable') return

    setConfig(prev => {
      if (prev.type !== 'http-streamable') return prev
      return {
        ...prev,
        headers: { ...prev.headers, '': '' }
      }
    })
  }, [config.type])

  const toggleHeaderMask = useCallback((index: number) => {
    setMaskedHeaders(prev => {
      const newMasked = new Set(prev)
      if (newMasked.has(index)) {
        newMasked.delete(index)
      } else {
        newMasked.add(index)
      }
      return newMasked
    })
  }, [])

  // Update config name
  const updateName = useCallback((name: string) => {
    setConfig(prev => ({ ...prev, name }))
  }, [])

  // Update package-specific fields
  const updatePackageName = useCallback((packageName: string) => {
    setConfig(prev => {
      if (prev.type !== 'package') return prev
      return { ...prev, packageName }
    })
  }, [])

  // Update HTTP-specific fields
  const updateUrl = useCallback((url: string) => {
    setConfig(prev => {
      if (prev.type !== 'http-streamable') return prev
      return { ...prev, url }
    })
  }, [])

  // Validation
  const isValid = useCallback(() => {
    if (!config.name.trim()) return false
    if (config.type === 'package' && !(config as any).packageName?.trim()) return false
    if (config.type === 'http-streamable' && !(config as any).url?.trim()) return false
    return true
  }, [config])

  return {
    config,
    setConfig,
    maskedEnvVars,
    maskedHeaders,
    // Environment variable operations
    addEnvVar,
    updateEnvVar,
    removeEnvVar,
    toggleEnvMask,
    // Header operations
    addHeader,
    updateHeader,
    removeHeader,
    toggleHeaderMask,
    // Field updates
    updateName,
    updatePackageName,
    updateUrl,
    // Validation
    isValid
  }
}