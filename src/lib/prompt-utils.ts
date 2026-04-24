import type { Prompt } from '@/lib/desk-types'

export interface ParameterMatch {
  start: number
  end: number
  name: string
  fullMatch: string
}

/**
 * Find all parameter patterns {paramName} in the text
 */
export function findParameters(text: string): ParameterMatch[] {
  const regex = /\{([^}]+)\}/g
  const matches: ParameterMatch[] = []
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    matches.push({
      start: match.index,
      end: match.index + match[0].length,
      name: match[1],
      fullMatch: match[0]
    })
  }

  return matches
}

/**
 * Get the parameter at a specific cursor position
 */
export function getParameterAtPosition(text: string, position: number): ParameterMatch | null {
  const parameters = findParameters(text)
  
  for (const param of parameters) {
    if (position >= param.start && position <= param.end) {
      return param
    }
  }
  
  return null
}

/**
 * Replace a parameter with a value, maintaining other parameters
 */
export function replaceParameter(text: string, paramName: string, value: string): string {
  // Use a regex that matches the exact parameter name
  const regex = new RegExp(`\\{${paramName}\\}`, 'g')
  return text.replace(regex, `{${value}}`)
}

/**
 * Convert prompt variables to display format with {param} syntax
 */
export function formatPromptForDisplay(prompt: Prompt): string {
  // No conversion needed since we now use single braces throughout
  return prompt.content
}

/**
 * Extract the final text by replacing all {param} with just the param value
 */
export function extractFinalText(text: string, paramValues: Record<string, string>): string {
  let finalText = text
  
  // Find all parameters
  const parameters = findParameters(text)
  
  // Replace each parameter with its value (or keep the parameter name if no value)
  for (const param of parameters) {
    const value = paramValues[param.name] || param.name
    finalText = finalText.replace(param.fullMatch, value)
  }
  
  return finalText
}

/**
 * Get the next parameter after the current position
 */
export function getNextParameter(text: string, currentPosition: number): ParameterMatch | null {
  const parameters = findParameters(text)
  
  // Find the first parameter that starts after the current position
  for (const param of parameters) {
    if (param.start > currentPosition) {
      return param
    }
  }
  
  return null
}

/**
 * Get the previous parameter before the current position
 */
export function getPreviousParameter(text: string, currentPosition: number): ParameterMatch | null {
  const parameters = findParameters(text)
  
  // Find the last parameter that ends before the current position
  for (let i = parameters.length - 1; i >= 0; i--) {
    const param = parameters[i]
    if (param.end < currentPosition) {
      return param
    }
  }
  
  return null
}

/**
 * Check if a prompt has required parameters that need values
 */
export function hasRequiredParameters(prompt: Prompt): boolean {
  return prompt.variables.some(v => v.required)
}

/**
 * Get the default values for all parameters
 */
export function getDefaultParameterValues(prompt: Prompt): Record<string, string> {
  const defaults: Record<string, string> = {}
  
  for (const variable of prompt.variables) {
    if (variable.defaultValue) {
      defaults[variable.name] = variable.defaultValue
    }
  }
  
  return defaults
}