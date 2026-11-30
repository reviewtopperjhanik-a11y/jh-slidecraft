export type ProviderId = 'gemini' | 'openrouter' | 'deepseek';

export type ModelBadge = 'free' | 'fast' | 'reasoning' | 'vision';

export interface ModelOption {
  id: string;
  label: string;
  badge?: ModelBadge;
}

export interface ProviderDefinition {
  id: ProviderId;
  name: string;
  shortName: string;
  keyUrl: string;
  docsUrl: string;
  defaultModel: string;
  models: ModelOption[];
  vision: 'yes' | 'some' | 'no';
  keyPattern: RegExp;
}

export const PROVIDER_IDS: ProviderId[] = ['gemini', 'openrouter', 'deepseek'];

export const PROVIDERS: Record<ProviderId, ProviderDefinition> = {
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    shortName: 'Gemini',
    keyUrl: 'https://aistudio.google.com/app/apikey',
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    defaultModel: 'gemini-2.5-flash',
    vision: 'yes',
    keyPattern: /^AIza[0-9A-Za-z_-]{20,}$/,
    // Real Google AI Studio model IDs. The custom model field in the engine
    // panel still lets users paste newer IDs without an app update.
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', badge: 'fast' },
      { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite', badge: 'free' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', badge: 'reasoning' },
    ],
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    shortName: 'OpenRouter',
    keyUrl: 'https://openrouter.ai/keys',
    docsUrl: 'https://openrouter.ai/docs',
    defaultModel: 'google/gemma-4-31b-it:free',
    vision: 'some',
    keyPattern: /^sk-or-[0-9A-Za-z_-]{12,}$/,
    // Free IDs verified 2026-11-29. OpenRouter rotates this list; the custom
    // model field lets users paste a newer free ID without an app update.
    models: [
      { id: 'google/gemma-4-31b-it:free', label: 'Gemma 4 31B', badge: 'free' },
      { id: 'nvidia/nemotron-3.5-super-vl:free', label: 'Nemotron 3.5 Super VL', badge: 'vision' },
      { id: 'baidu/ernie-5.5-flash-preview:free', label: 'ERNIE 5.5 Flash', badge: 'fast' },
      { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: 'Nemotron 3 Ultra', badge: 'reasoning' },
    ],
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    shortName: 'DeepSeek',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    docsUrl: 'https://api-docs.deepseek.com',
    defaultModel: 'deepseek-chat',
    vision: 'no',
    keyPattern: /^sk-[0-9A-Za-z_-]{16,}$/,
    models: [
      { id: 'deepseek-chat', label: 'DeepSeek Chat', badge: 'fast' },
      { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner', badge: 'reasoning' },
    ],
  },
};

export function isProviderId(value: string): value is ProviderId {
  return value === 'gemini' || value === 'openrouter' || value === 'deepseek';
}
