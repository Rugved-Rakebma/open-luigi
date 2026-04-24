use serde::{Deserialize, Serialize};

/// Primary LLM provider enum
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "lowercase")]
pub enum LLMProvider {
    Anthropic,
    Gemini,
    OpenAI,
    // Future providers can be added here
    // Cohere,
}

/// Comprehensive model enum with provider-specific variants
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "provider", content = "model", rename_all = "lowercase")]
pub enum LLMModel {
    #[serde(rename = "anthropic")]
    Anthropic(AnthropicModel),
    #[serde(rename = "gemini")]
    Gemini(GeminiModel),
    #[serde(rename = "openai")]
    OpenAI(OpenAIModel),
}

/// Anthropic model variants
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub enum AnthropicModel {
    #[serde(rename = "claude-sonnet-4-5-20250929")]
    ClaudeSonnet45,
    #[serde(rename = "claude-opus-4-1-20250805")]
    ClaudeOpus41,
    #[serde(rename = "claude-sonnet-4-20250514")]
    ClaudeSonnet4,
}

/// Google Gemini model variants
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub enum GeminiModel {
    #[serde(rename = "gemini-2.5-pro")]
    Gemini25Pro,
    #[serde(rename = "gemini-2.5-flash")]
    Gemini25Flash,
    #[serde(rename = "gemini-2.5-flash-lite")]
    Gemini25FlashLite,
}

/// OpenAI model variants
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub enum OpenAIModel {
    #[serde(rename = "gpt-4.1")]
    GPT41,
    #[serde(rename = "gpt-4.1-mini")]
    GPT41Mini,
    #[serde(rename = "o3")]
    O3,
}

/// Model metadata and capabilities
impl LLMModel {
    /// Human-readable display name for UI
    pub fn display_name(&self) -> &str {
        match self {
            LLMModel::Anthropic(model) => match model {
                AnthropicModel::ClaudeSonnet45 => "Claude Sonnet 4.5",
                AnthropicModel::ClaudeOpus41 => "Claude Opus 4.1",
                AnthropicModel::ClaudeSonnet4 => "Claude Sonnet 4",
            },
            LLMModel::Gemini(model) => match model {
                GeminiModel::Gemini25Pro => "Gemini 2.5 Pro",
                GeminiModel::Gemini25Flash => "Gemini 2.5 Flash",
                GeminiModel::Gemini25FlashLite => "Gemini 2.5 Flash Lite",
            },
            LLMModel::OpenAI(model) => match model {
                OpenAIModel::GPT41 => "GPT-4.1",
                OpenAIModel::GPT41Mini => "GPT-4.1 Mini",
                OpenAIModel::O3 => "O3",
            },
        }
    }

    /// API model identifier
    pub fn model_id(&self) -> &str {
        match self {
            LLMModel::Anthropic(model) => match model {
                AnthropicModel::ClaudeSonnet45 => "claude-sonnet-4-5-20250929",
                AnthropicModel::ClaudeOpus41 => "claude-opus-4-1-20250805",
                AnthropicModel::ClaudeSonnet4 => "claude-sonnet-4-20250514",
            },
            LLMModel::Gemini(model) => match model {
                GeminiModel::Gemini25Pro => "gemini-2.5-pro",
                GeminiModel::Gemini25Flash => "gemini-2.5-flash",
                GeminiModel::Gemini25FlashLite => "gemini-2.5-flash-lite",
            },
            LLMModel::OpenAI(model) => match model {
                OpenAIModel::GPT41 => "gpt-4.1",
                OpenAIModel::GPT41Mini => "gpt-4.1-mini",
                OpenAIModel::O3 => "o3",
            },
        }
    }

    /// Context window size in tokens
    pub fn context_window(&self) -> usize {
        match self {
            LLMModel::Anthropic(_) => 200_000,  // All Claude models: 200K tokens
            LLMModel::Gemini(model) => match model {
                GeminiModel::Gemini25Pro => 2_097_152,       // 2M tokens
                GeminiModel::Gemini25Flash => 1_048_576,     // 1M tokens
                GeminiModel::Gemini25FlashLite => 1_048_576, // 1M tokens
            },
            LLMModel::OpenAI(model) => match model {
                OpenAIModel::GPT41 => 1_000_000,      // 1M tokens
                OpenAIModel::GPT41Mini => 1_000_000,  // 1M tokens
                OpenAIModel::O3 => 200_000,           // 200K tokens
            },
        }
    }

    /// Maximum output tokens
    pub fn max_output_tokens(&self) -> usize {
        match self {
            LLMModel::Anthropic(model) => match model {
                AnthropicModel::ClaudeSonnet45 => 64_000,  // 64K max output
                AnthropicModel::ClaudeOpus41 => 32_000,    // 32K max output
                AnthropicModel::ClaudeSonnet4 => 64_000,   // 64K max output
            },
            LLMModel::Gemini(_) => 65_536,  // All Gemini 2.5 models: 65K max output
            LLMModel::OpenAI(model) => match model {
                OpenAIModel::GPT41 => 32_000,       // 32K max output
                OpenAIModel::GPT41Mini => 32_000,   // 32K max output
                OpenAIModel::O3 => 100_000,         // 100K max output (reasoning model)
            },
        }
    }

    /// Whether the model supports tool/function calling
    pub fn supports_tools(&self) -> bool {
        true // All current models support tools
    }

    /// Whether the model supports vision/image inputs
    pub fn supports_vision(&self) -> bool {
        match self {
            LLMModel::Anthropic(_) => true,  // All Claude 3+ models support vision
            LLMModel::Gemini(_) => true,     // All Gemini models support vision
            LLMModel::OpenAI(_) => true,     // GPT-4o and GPT-4-turbo support vision
        }
    }

    /// Get the provider for this model
    pub fn provider(&self) -> LLMProvider {
        match self {
            LLMModel::Anthropic(_) => LLMProvider::Anthropic,
            LLMModel::Gemini(_) => LLMProvider::Gemini,
            LLMModel::OpenAI(_) => LLMProvider::OpenAI,
        }
    }

    /// Model speed/cost tier
    pub fn tier(&self) -> ModelTier {
        match self {
            LLMModel::Anthropic(model) => match model {
                AnthropicModel::ClaudeSonnet45 => ModelTier::Premium,  // Best coding model
                AnthropicModel::ClaudeOpus41 => ModelTier::Premium,    // Flagship model
                AnthropicModel::ClaudeSonnet4 => ModelTier::Balanced,  // Good balance
            },
            LLMModel::Gemini(model) => match model {
                GeminiModel::Gemini25Pro => ModelTier::Premium,       // Most capable
                GeminiModel::Gemini25Flash => ModelTier::Balanced,    // Best price-performance
                GeminiModel::Gemini25FlashLite => ModelTier::Fast,    // Cheapest
            },
            LLMModel::OpenAI(model) => match model {
                OpenAIModel::GPT41 => ModelTier::Balanced,      // Good balance, 1M context
                OpenAIModel::GPT41Mini => ModelTier::Fast,      // Best value
                OpenAIModel::O3 => ModelTier::Premium,          // Best reasoning
            },
        }
    }
}

/// Model performance/cost tier
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ModelTier {
    Fast,      // Fastest, cheapest (Haiku, Flash)
    Balanced,  // Good balance (Sonnet)
    Premium,   // Most capable, expensive (Opus, Pro)
}

/// Provider-specific configuration
impl LLMProvider {
    /// Get lowercase string representation for storage keys
    pub fn as_str(&self) -> &str {
        match self {
            LLMProvider::Anthropic => "anthropic",
            LLMProvider::Gemini => "gemini",
            LLMProvider::OpenAI => "openai",
        }
    }

    /// Expected API key prefix for validation
    pub fn api_key_prefix(&self) -> &str {
        match self {
            LLMProvider::Anthropic => "sk-ant-",
            LLMProvider::Gemini => "AIza",
            LLMProvider::OpenAI => "sk-",
        }
    }

    /// Human-readable provider name
    pub fn display_name(&self) -> &str {
        match self {
            LLMProvider::Anthropic => "Anthropic",
            LLMProvider::Gemini => "Google Gemini",
            LLMProvider::OpenAI => "OpenAI",
        }
    }

    /// Settings key for storing API key
    #[allow(dead_code)]
    pub fn api_key_storage_key(&self) -> &str {
        match self {
            LLMProvider::Anthropic => "anthropic_api_key",
            LLMProvider::Gemini => "gemini_api_key",
            LLMProvider::OpenAI => "openai_api_key",
        }
    }

    /// Provider documentation URL
    #[allow(dead_code)]
    pub fn docs_url(&self) -> &str {
        match self {
            LLMProvider::Anthropic => "https://console.anthropic.com/settings/keys",
            LLMProvider::Gemini => "https://makersuite.google.com/app/apikey",
            LLMProvider::OpenAI => "https://platform.openai.com/api-keys",
        }
    }

    /// API base URL
    pub fn api_base_url(&self) -> &str {
        match self {
            LLMProvider::Anthropic => "https://api.anthropic.com/v1/messages",
            LLMProvider::Gemini => "https://generativelanguage.googleapis.com/v1beta",
            LLMProvider::OpenAI => "https://api.openai.com/v1",
        }
    }

    /// List all available models for this provider
    pub fn available_models(&self) -> Vec<LLMModel> {
        match self {
            LLMProvider::Anthropic => vec![
                LLMModel::Anthropic(AnthropicModel::ClaudeSonnet45),
                LLMModel::Anthropic(AnthropicModel::ClaudeOpus41),
                LLMModel::Anthropic(AnthropicModel::ClaudeSonnet4),
            ],
            LLMProvider::Gemini => vec![
                LLMModel::Gemini(GeminiModel::Gemini25Pro),
                LLMModel::Gemini(GeminiModel::Gemini25Flash),
                LLMModel::Gemini(GeminiModel::Gemini25FlashLite),
            ],
            LLMProvider::OpenAI => vec![
                LLMModel::OpenAI(OpenAIModel::GPT41),
                LLMModel::OpenAI(OpenAIModel::GPT41Mini),
                LLMModel::OpenAI(OpenAIModel::O3),
            ],
        }
    }

    /// Default model for this provider
    #[allow(dead_code)]
    pub fn default_model(&self) -> LLMModel {
        match self {
            LLMProvider::Anthropic => LLMModel::Anthropic(AnthropicModel::ClaudeSonnet45),
            LLMProvider::Gemini => LLMModel::Gemini(GeminiModel::Gemini25Flash),
            LLMProvider::OpenAI => LLMModel::OpenAI(OpenAIModel::GPT41Mini),
        }
    }
}

/// Model configuration including API key status
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LLMConfiguration {
    pub provider: LLMProvider,
    pub model: LLMModel,
    pub api_key_configured: bool,
}

/// Model information for frontend display
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelInfo {
    pub provider: LLMProvider,
    pub model_id: String,
    pub display_name: String,
    pub context_window: usize,
    pub max_output_tokens: usize,
    pub supports_tools: bool,
    pub supports_vision: bool,
    pub tier: ModelTier,
}

impl From<LLMModel> for ModelInfo {
    fn from(model: LLMModel) -> Self {
        ModelInfo {
            provider: model.provider(),
            model_id: model.model_id().to_string(),
            display_name: model.display_name().to_string(),
            context_window: model.context_window(),
            max_output_tokens: model.max_output_tokens(),
            supports_tools: model.supports_tools(),
            supports_vision: model.supports_vision(),
            tier: model.tier(),
        }
    }
}

/// Default model for the application
pub const DEFAULT_MODEL: LLMModel = LLMModel::Anthropic(AnthropicModel::ClaudeSonnet45);