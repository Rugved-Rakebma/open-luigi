// LLM Provider and Model Types (matching Rust enums)

export type LLMProvider = 'anthropic' | 'gemini' | 'openai';

export type AnthropicModel =
  | 'claude-sonnet-4-5-20250929'
  | 'claude-opus-4-1-20250805'
  | 'claude-sonnet-4-20250514';

export type GeminiModel =
  | 'gemini-2.5-pro'
  | 'gemini-2.5-flash'
  | 'gemini-2.5-flash-lite';

export type OpenAIModel =
  | 'gpt-4.1'
  | 'gpt-4.1-mini'
  | 'o3';

export type LLMModel =
  | { provider: 'anthropic'; model: AnthropicModel }
  | { provider: 'gemini'; model: GeminiModel }
  | { provider: 'openai'; model: OpenAIModel };

export type ModelTier = 'fast' | 'balanced' | 'premium';

export interface ModelInfo {
  provider: LLMProvider;
  modelId: string;
  displayName: string;
  contextWindow: number;
  maxOutputTokens: number;
  supportsTools: boolean;
  supportsVision: boolean;
  tier: ModelTier;
}

export interface LLMConfiguration {
  provider: LLMProvider;
  model: LLMModel;
  apiKeyConfigured: boolean;
}

export interface ApiKeyStatus {
  isSet: boolean;
  maskedKey?: string;
}

// Helper functions

export function getProviderDisplayName(provider: LLMProvider): string {
  switch (provider) {
    case 'anthropic':
      return 'Anthropic';
    case 'gemini':
      return 'Google Gemini';
    case 'openai':
      return 'OpenAI';
  }
}


export function getDefaultModel(provider: LLMProvider): LLMModel {
  switch (provider) {
    case 'anthropic':
      return { provider: 'anthropic', model: 'claude-sonnet-4-5-20250929' };
    case 'gemini':
      return { provider: 'gemini', model: 'gemini-2.5-flash' };
    case 'openai':
      return { provider: 'openai', model: 'gpt-4.1-mini' };
  }
}