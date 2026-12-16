import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ProviderId, ProviderPreset, UserLlmConfig } from '../types/schema.js';

export const PROVIDER_PRESETS: Record<ProviderId, ProviderPreset> = {
  zhipu: {
    id: 'zhipu',
    name: '智谱 BigModel (国内)',
    protocol: 'openai_compatible',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultFastModel: 'glm-4.7-flash',
    defaultSmartModel: 'glm-5.4',
    recommendedModels: [
      { id: 'glm-4.7-flash', tier: 'fast', note: '高速低成本初筛/打标', inputPer1MUsd: 0.05, outputPer1MUsd: 0.2 },
      { id: 'glm-4.5-air', tier: 'fast', note: '轻量均衡版', inputPer1MUsd: 0.12, outputPer1MUsd: 0.4 },
      { id: 'glm-4.7', tier: 'smart', note: '性价比主力编程模型', inputPer1MUsd: 0.4, outputPer1MUsd: 1.6 },
      { id: 'glm-5.4', tier: 'smart', note: '最新旗舰，1M 上下文深度推理与提炼', inputPer1MUsd: 1.0, outputPer1MUsd: 4.0 },
    ],
    requiresApiKey: true,
    envKeyNames: ['ZHIPU_API_KEY', 'BIGMODEL_API_KEY', 'MINDPACK_API_KEY'],
  },
  zhipu_coding: {
    id: 'zhipu_coding',
    name: '智谱 GLM Coding Plan (OpenAI 兼容)',
    protocol: 'openai_compatible',
    baseUrl: 'https://open.bigmodel.cn/api/coding/paas/v4',
    defaultFastModel: 'glm-4.7-flash',
    defaultSmartModel: 'glm-5.4',
    recommendedModels: [
      { id: 'glm-4.7-flash', tier: 'fast', note: 'Coding Plan 高速初筛', inputPer1MUsd: 0, outputPer1MUsd: 0 },
      { id: 'glm-4.7', tier: 'smart', note: 'Coding Plan 编程主力', inputPer1MUsd: 0, outputPer1MUsd: 0 },
      { id: 'glm-5.4', tier: 'smart', note: 'Coding Plan 旗舰深度提炼', inputPer1MUsd: 0, outputPer1MUsd: 0 },
    ],
    requiresApiKey: true,
    envKeyNames: ['ZHIPU_CODING_API_KEY', 'ZHIPU_API_KEY', 'BIGMODEL_API_KEY', 'MINDPACK_API_KEY'],
  },
  zhipu_intl: {
    id: 'zhipu_intl',
    name: 'Zhipu Z.ai (国际站)',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.z.ai/v1',
    defaultFastModel: 'glm-4.7-flash',
    defaultSmartModel: 'glm-5.4',
    recommendedModels: [
      { id: 'glm-4.7-flash', tier: 'fast', note: 'Fast screening', inputPer1MUsd: 0.05, outputPer1MUsd: 0.2 },
      { id: 'glm-5.4', tier: 'smart', note: 'Flagship distillation', inputPer1MUsd: 1.0, outputPer1MUsd: 4.0 },
    ],
    requiresApiKey: true,
    envKeyNames: ['ZAI_API_KEY', 'ZHIPU_API_KEY', 'MINDPACK_API_KEY'],
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek (V4 系列)',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.deepseek.com',
    defaultFastModel: 'deepseek-flash',
    defaultSmartModel: 'deepseek-v4-pro',
    recommendedModels: [
      { id: 'deepseek-flash', tier: 'fast', note: 'V4.1-Flash，1M 上下文高性价比初筛与主力', inputPer1MUsd: 0.14, outputPer1MUsd: 0.55 },
      { id: 'deepseek-v4-pro', tier: 'smart', note: 'V4-Pro 深度知识提炼与推理', inputPer1MUsd: 0.55, outputPer1MUsd: 2.2 },
    ],
    requiresApiKey: true,
    envKeyNames: ['DEEPSEEK_API_KEY', 'MINDPACK_API_KEY'],
  },
  openai: {
    id: 'openai',
    name: 'OpenAI (GPT-5 系列)',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.openai.com/v1',
    defaultFastModel: 'gpt-5-mini',
    defaultSmartModel: 'gpt-5.2',
    recommendedModels: [
      { id: 'gpt-5-nano', tier: 'fast', note: '超低成本初筛', inputPer1MUsd: 0.05, outputPer1MUsd: 0.4 },
      { id: 'gpt-5-mini', tier: 'fast', note: '400K+ 上下文高性价比', inputPer1MUsd: 0.25, outputPer1MUsd: 2.0 },
      { id: 'gpt-5.2', tier: 'smart', note: '生产级编程主力', inputPer1MUsd: 1.75, outputPer1MUsd: 14.0 },
      { id: 'gpt-5.4', tier: 'smart', note: '长上下文开发与深度提炼', inputPer1MUsd: 2.0, outputPer1MUsd: 12.0 },
    ],
    requiresApiKey: true,
    envKeyNames: ['OPENAI_API_KEY', 'MINDPACK_API_KEY'],
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic (Claude 5.5 系列)',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    defaultFastModel: 'claude-haiku-5-5',
    defaultSmartModel: 'claude-sonnet-5-5',
    recommendedModels: [
      { id: 'claude-haiku-5-5', tier: 'fast', note: '高速低成本初筛', inputPer1MUsd: 0.8, outputPer1MUsd: 4.0 },
      { id: 'claude-sonnet-5-5', tier: 'smart', note: '均衡主力提炼', inputPer1MUsd: 3.0, outputPer1MUsd: 15.0 },
      { id: 'claude-opus-5-5', tier: 'smart', note: '旗舰长程工程推理', inputPer1MUsd: 15.0, outputPer1MUsd: 75.0 },
    ],
    requiresApiKey: true,
    envKeyNames: ['ANTHROPIC_API_KEY', 'MINDPACK_API_KEY'],
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini (3.8 / 4 系列)',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultFastModel: 'gemini-3.8-flash',
    defaultSmartModel: 'gemini-4-neon',
    recommendedModels: [
      { id: 'gemini-3.5-flash-lite', tier: 'fast', note: '超低价高吞吐初筛', inputPer1MUsd: 0.08, outputPer1MUsd: 0.3 },
      { id: 'gemini-3.8-flash', tier: 'fast', note: '1M+ 上下文快模型', inputPer1MUsd: 0.15, outputPer1MUsd: 0.6 },
      { id: 'gemini-4-hydrogen', tier: 'smart', note: '均衡编程与 Agent 工作流', inputPer1MUsd: 1.0, outputPer1MUsd: 6.0 },
      { id: 'gemini-4-neon', tier: 'smart', note: '重度编程与复杂推理', inputPer1MUsd: 1.5, outputPer1MUsd: 9.0 },
    ],
    requiresApiKey: true,
    envKeyNames: ['GEMINI_API_KEY', 'GOOGLE_API_KEY', 'MINDPACK_API_KEY'],
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter (聚合多厂商)',
    protocol: 'openai_compatible',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultFastModel: 'deepseek/deepseek-flash',
    defaultSmartModel: 'anthropic/claude-sonnet-5-5',
    recommendedModels: [
      { id: 'deepseek/deepseek-flash', tier: 'fast', note: '高性价比初筛', inputPer1MUsd: 0.15, outputPer1MUsd: 0.6 },
      { id: 'anthropic/claude-sonnet-5-5', tier: 'smart', note: '主力深度提炼', inputPer1MUsd: 3.0, outputPer1MUsd: 15.0 },
    ],
    requiresApiKey: true,
    envKeyNames: ['OPENROUTER_API_KEY', 'MINDPACK_API_KEY'],
  },
  ollama: {
    id: 'ollama',
    name: 'Ollama (本地模型，零 API 费)',
    protocol: 'openai_compatible',
    baseUrl: 'http://127.0.0.1:11434/v1',
    defaultFastModel: 'qwen3:8b',
    defaultSmartModel: 'qwen3:32b',
    recommendedModels: [
      { id: 'qwen3:8b', tier: 'fast', note: '本地轻量初筛', inputPer1MUsd: 0, outputPer1MUsd: 0 },
      { id: 'qwen3:32b', tier: 'smart', note: '本地深度提炼', inputPer1MUsd: 0, outputPer1MUsd: 0 },
    ],
    requiresApiKey: false,
    envKeyNames: [],
  },
  custom: {
    id: 'custom',
    name: '自定义 OpenAI-Compatible 端点',
    protocol: 'openai_compatible',
    baseUrl: 'https://api.example.com/v1',
    defaultFastModel: '',
    defaultSmartModel: '',
    recommendedModels: [],
    requiresApiKey: true,
    envKeyNames: ['MINDPACK_API_KEY'],
  },
};

export function getHomeConfigDir(): string {
  return process.env.MINDPACK_HOME || path.join(os.homedir(), '.mindpack');
}

export function getDefaultVaultDir(): string {
  return path.join(getHomeConfigDir(), 'vault');
}

export function getDefaultConfig(): UserLlmConfig {
  const preset = PROVIDER_PRESETS.zhipu;
  return {
    provider: preset.id,
    protocol: preset.protocol,
    baseUrl: preset.baseUrl,
    fastModel: preset.defaultFastModel,
    smartModel: preset.defaultSmartModel,
    maxBudgetUsd: 2.0,
    customRedactTerms: [],
    vaultDir: getDefaultVaultDir(),
  };
}

function getLocalSecretKey(): Buffer {
  // Machine-scoped local encryption key to avoid storing plaintext API keys on disk.
  const seed = `mindpack-local-v1:${os.hostname()}:${os.userInfo().username}:${os.homedir()}`;
  return crypto.scryptSync(seed, 'mindpack-salt-v1', 32);
}

function encryptSecretPayload(plain: string): string {
  const key = getLocalSecretKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    alg: 'aes-256-gcm',
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
  });
}

function decryptSecretPayload(raw: string): string {
  const parsed = JSON.parse(raw) as { iv: string; tag: string; data: string };
  const key = getLocalSecretKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(parsed.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(parsed.tag, 'base64'));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(parsed.data, 'base64')),
    decipher.final(),
  ]);
  return plain.toString('utf8');
}

export function loadConfig(): UserLlmConfig {
  const dir = getHomeConfigDir();
  const cfgPath = path.join(dir, 'config.json');
  const defaults = getDefaultConfig();
  if (!fs.existsSync(cfgPath)) {
    return defaults;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as Partial<UserLlmConfig>;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function saveConfig(config: UserLlmConfig): void {
  const dir = getHomeConfigDir();
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify(config, null, 2), 'utf8');
}

export function loadSecrets(): Record<string, string> {
  const secPath = path.join(getHomeConfigDir(), 'secrets.enc');
  if (!fs.existsSync(secPath)) {
    return {};
  }
  try {
    const decrypted = decryptSecretPayload(fs.readFileSync(secPath, 'utf8'));
    return JSON.parse(decrypted) as Record<string, string>;
  } catch {
    return {};
  }
}

export function saveProviderApiKey(provider: ProviderId, apiKey: string): void {
  const dir = getHomeConfigDir();
  fs.mkdirSync(dir, { recursive: true });
  const secrets = loadSecrets();
  if (apiKey.trim()) {
    secrets[provider] = apiKey.trim();
  } else {
    delete secrets[provider];
  }
  const secPath = path.join(dir, 'secrets.enc');
  fs.writeFileSync(secPath, encryptSecretPayload(JSON.stringify(secrets)), {
    encoding: 'utf8',
    mode: 0o600,
  });
}

export function resolveApiKey(provider: ProviderId): string | undefined {
  const preset = PROVIDER_PRESETS[provider];
  for (const envName of preset?.envKeyNames ?? ['MINDPACK_API_KEY']) {
    const val = process.env[envName];
    if (val && val.trim()) {
      return val.trim();
    }
  }
  const secrets = loadSecrets();
  return secrets[provider] || undefined;
}

export function maskApiKey(key?: string): string {
  if (!key) return '';
  if (key.length <= 8) return '****';
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

export function lookupModelPricing(
  provider: ProviderId,
  modelId: string,
): { inputPer1MUsd: number; outputPer1MUsd: number } {
  const preset = PROVIDER_PRESETS[provider];
  const found = preset?.recommendedModels.find((m) => m.id === modelId);
  if (found) {
    return { inputPer1MUsd: found.inputPer1MUsd, outputPer1MUsd: found.outputPer1MUsd };
  }
  if (provider === 'ollama') {
    return { inputPer1MUsd: 0, outputPer1MUsd: 0 };
  }
  // Conservative fallback estimate if custom/unknown model ID is entered
  return { inputPer1MUsd: 0.8, outputPer1MUsd: 3.2 };
}
