// Settings store for AI model configuration
import { ref, watch } from 'vue'

export type AIModel = 'gemini' | 'openai' | 'claude'

export interface AISettings {
  model: AIModel
  apiKey: string
}

const STORAGE_KEY = 'pvi-ai-settings'

// Load settings from localStorage
function loadSettings(): AISettings {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored) {
    try {
      return JSON.parse(stored)
    } catch {
      // Invalid JSON, return defaults
    }
  }
  return {
    model: 'gemini',
    apiKey: ''
  }
}

// Save settings to localStorage
function saveSettings(settings: AISettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}

// Reactive settings
const settings = ref<AISettings>(loadSettings())

// Watch for changes and persist
watch(settings, (newSettings) => {
  saveSettings(newSettings)
}, { deep: true })

export function useSettings() {
  const setModel = (model: AIModel) => {
    settings.value.model = model
  }

  const setApiKey = (apiKey: string) => {
    settings.value.apiKey = apiKey
  }

  const getHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {}
    if (settings.value.model) {
      headers['X-AI-Model'] = settings.value.model
    }
    if (settings.value.apiKey) {
      headers['X-AI-API-Key'] = settings.value.apiKey
    }
    return headers
  }

  return {
    settings,
    setModel,
    setApiKey,
    getHeaders
  }
}

export const modelOptions = [
  {
    value: 'gemini' as AIModel,
    label: 'Google Gemini',
    description: 'Gemini 2.0 Flash - Fast and capable'
  },
  {
    value: 'openai' as AIModel,
    label: 'OpenAI ChatGPT',
    description: 'GPT-4o - Advanced reasoning'
  },
  {
    value: 'claude' as AIModel,
    label: 'Anthropic Claude',
    description: 'Claude 3.5 Sonnet - Balanced performance'
  }
]
