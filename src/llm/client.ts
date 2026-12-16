import { PROVIDER_PRESETS, lookupModelPricing } from '../config/providers.js';
import type { ApiProtocol, ProviderId, UserLlmConfig } from '../types/schema.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmResponse {
  content: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
}

export interface LlmClientOptions {
  provider: ProviderId;
  protocol: ApiProtocol;
  baseUrl: string;
  apiKey?: string;
  timeoutMs?: number;
}

export class LlmClient {
  private readonly provider: ProviderId;
  private readonly protocol: ApiProtocol;
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly timeoutMs: number;

  constructor(opts: LlmClientOptions) {
    this.provider = opts.provider;
    this.protocol = opts.protocol;
    this.baseUrl = opts.baseUrl.replace(/\/+$/, '');
    this.apiKey = opts.apiKey;
    this.timeoutMs = opts.timeoutMs ?? 120_000;
  }

  static fromConfig(config: UserLlmConfig, apiKey?: string): LlmClient {
    return new LlmClient({
      provider: config.provider,
      protocol: config.protocol,
      baseUrl: config.baseUrl,
      apiKey,
    });
  }

  async chat(
    model: string,
    messages: ChatMessage[],
    options?: { jsonMode?: boolean; temperature?: number; maxTokens?: number },
  ): Promise<LlmResponse> {
    const preset = PROVIDER_PRESETS[this.provider];
    if (preset?.requiresApiKey && !this.apiKey) {
      throw new Error(
        `Missing API Key for provider "${this.provider}". Set it in Web UI Settings, CLI "mindpack config", or environment variable (${preset.envKeyNames.join(' / ')}).`,
      );
    }

    if (this.protocol === 'anthropic') {
      return this.callAnthropic(model, messages, options);
    }
    if (this.protocol === 'gemini') {
      return this.callGemini(model, messages, options);
    }
    return this.callOpenAiCompatible(model, messages, options);
  }

  async testConnection(model: string): Promise<{ ok: boolean; latencyMs: number; reply?: string; error?: string }> {
    const started = Date.now();
    try {
      const res = await this.chat(
        model,
        [
          { role: 'system', content: 'Reply with exactly: OK' },
          { role: 'user', content: 'ping' },
        ],
        { temperature: 0, maxTokens: 256 },
      );
      return {
        ok: true,
        latencyMs: Date.now() - started,
        reply: res.content.trim().slice(0, 40),
      };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Date.now() - started,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async listModels(): Promise<string[]> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      if (this.protocol === 'gemini') {
        const url = `${this.baseUrl}/models?key=${encodeURIComponent(this.apiKey ?? '')}`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return [];
        const data = (await res.json()) as { models?: Array<{ name: string }> };
        return (data.models ?? []).map((m) => m.name.replace(/^models\//, ''));
      }

      if (this.protocol === 'anthropic') {
        const res = await fetch(`${this.baseUrl}/v1/models`, {
          headers: {
            'x-api-key': this.apiKey ?? '',
            'anthropic-version': '2023-06-01',
          },
          signal: controller.signal,
        });
        if (!res.ok) return [];
        const data = (await res.json()) as { data?: Array<{ id: string }> };
        return (data.data ?? []).map((m) => m.id);
      }

      const headers: Record<string, string> = {};
      if (this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
      const res = await fetch(`${this.baseUrl}/models`, {
        headers,
        signal: controller.signal,
      });
      if (!res.ok) return [];
      const data = (await res.json()) as { data?: Array<{ id: string }> };
      return (data.data ?? []).map((m) => m.id);
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  private estimateCost(model: string, inputTokens: number, outputTokens: number): number {
    const pricing = lookupModelPricing(this.provider, model);
    return (inputTokens * pricing.inputPer1MUsd + outputTokens * pricing.outputPer1MUsd) / 1_000_000;
  }

  private async callOpenAiCompatible(
    model: string,
    messages: ChatMessage[],
    options?: { jsonMode?: boolean; temperature?: number; maxTokens?: number },
    allowJsonModeRetry = true,
  ): Promise<LlmResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (this.apiKey) {
        headers.Authorization = `Bearer ${this.apiKey}`;
      }
      if (this.provider === 'openrouter') {
        headers['HTTP-Referer'] = 'https://github.com/mindpack';
        headers['X-Title'] = 'MindPack';
      }

      const body: Record<string, unknown> = {
        model,
        messages,
        temperature: options?.temperature ?? 0.2,
      };
      if (options?.maxTokens) {
        body.max_tokens = options.maxTokens;
      }
      if (options?.jsonMode) {
        body.response_format = { type: 'json_object' };
      }

      const res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const rawText = await res.text();
      if (!res.ok) {
        throw new Error(`LLM HTTP ${res.status} (${this.provider}/${model}): ${rawText.slice(0, 400)}`);
      }

      const data = JSON.parse(rawText) as {
        choices?: Array<{
          finish_reason?: string | null;
          message?: { content?: string | null; reasoning_content?: string | null };
        }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const choice = data.choices?.[0];
      const content = choice?.message?.content ?? '';
      const finishReason = choice?.finish_reason ?? 'unknown';
      const reasoningContent = choice?.message?.reasoning_content ?? '';

      if (!content.trim()) {
        if (options?.jsonMode && allowJsonModeRetry) {
          clearTimeout(timer);
          return this.callOpenAiCompatible(
            model,
            messages,
            { ...options, jsonMode: false },
            false,
          );
        }
        throw new Error(
          `LLM returned empty content (${this.provider}/${model}, finish_reason=${finishReason}, reasoning_chars=${reasoningContent.length}). Raw snippet: ${rawText.slice(0, 400)}`,
        );
      }

      const inputTokens = data.usage?.prompt_tokens ?? Math.ceil(JSON.stringify(messages).length / 3.5);
      const outputTokens = data.usage?.completion_tokens ?? Math.ceil(content.length / 3.5);

      return {
        content,
        model,
        inputTokens,
        outputTokens,
        estimatedCostUsd: this.estimateCost(model, inputTokens, outputTokens),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  private async callAnthropic(
    model: string,
    messages: ChatMessage[],
    options?: { jsonMode?: boolean; temperature?: number; maxTokens?: number },
  ): Promise<LlmResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const systemParts = messages.filter((m) => m.role === 'system').map((m) => m.content);
      const nonSystem = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch(`${this.baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey ?? '',
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          system: systemParts.join('\n\n') || undefined,
          messages: nonSystem,
          temperature: options?.temperature ?? 0.2,
          max_tokens: options?.maxTokens ?? 4096,
        }),
        signal: controller.signal,
      });

      const rawText = await res.text();
      if (!res.ok) {
        throw new Error(`Anthropic HTTP ${res.status} (${model}): ${rawText.slice(0, 400)}`);
      }

      const data = JSON.parse(rawText) as {
        content?: Array<{ type: string; text?: string }>;
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      const content = (data.content ?? [])
        .filter((b) => b.type === 'text')
        .map((b) => b.text ?? '')
        .join('\n');
      const inputTokens = data.usage?.input_tokens ?? 0;
      const outputTokens = data.usage?.output_tokens ?? 0;

      return {
        content,
        model,
        inputTokens,
        outputTokens,
        estimatedCostUsd: this.estimateCost(model, inputTokens, outputTokens),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  private async callGemini(
    model: string,
    messages: ChatMessage[],
    options?: { jsonMode?: boolean; temperature?: number; maxTokens?: number },
  ): Promise<LlmResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const systemText = messages
        .filter((m) => m.role === 'system')
        .map((m) => m.content)
        .join('\n\n');
      const contents = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));

      const generationConfig: Record<string, unknown> = {
        temperature: options?.temperature ?? 0.2,
      };
      if (options?.maxTokens) generationConfig.maxOutputTokens = options.maxTokens;
      if (options?.jsonMode) generationConfig.responseMimeType = 'application/json';

      const url = `${this.baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(this.apiKey ?? '')}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: systemText ? { parts: [{ text: systemText }] } : undefined,
          contents,
          generationConfig,
        }),
        signal: controller.signal,
      });

      const rawText = await res.text();
      if (!res.ok) {
        throw new Error(`Gemini HTTP ${res.status} (${model}): ${rawText.slice(0, 400)}`);
      }

      const data = JSON.parse(rawText) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const content =
        data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('\n') ?? '';
      const inputTokens = data.usageMetadata?.promptTokenCount ?? 0;
      const outputTokens = data.usageMetadata?.candidatesTokenCount ?? 0;

      return {
        content,
        model,
        inputTokens,
        outputTokens,
        estimatedCostUsd: this.estimateCost(model, inputTokens, outputTokens),
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export function extractJsonFromLlmText(raw: string): unknown {
  const trimmed = raw.trim();
  // Try direct parse first
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences if present
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch?.[1]) {
      return JSON.parse(fenceMatch[1].trim());
    }
    // Fallback: locate outermost braces
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error(`Failed to parse JSON from LLM output: ${trimmed.slice(0, 200)}`);
  }
}
