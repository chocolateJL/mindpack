import { z } from 'zod';

export type SourceTool =
  | 'claude_code'
  | 'codex'
  | 'cursor'
  | 'antigravity'
  | 'generic_jsonl'
  | 'markdown';

export type ExperienceType = 'troubleshooting' | 'decision' | 'playbook' | 'workflow';

export type PrivacyLevel = 'private' | 'shareable_redacted' | 'public';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ToolCallEvent {
  name: string;
  inputSummary: string;
  outputSummary?: string;
  exitCode?: number;
  isError?: boolean;
}

export interface RawMessage {
  index: number;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp?: string;
  toolCalls?: ToolCallEvent[];
}

export interface RawSession {
  id: string;
  tool: SourceTool;
  sourcePath: string;
  projectPath?: string;
  title?: string;
  startedAt?: string;
  endedAt?: string;
  fileSizeBytes: number;
  sourceFileHash: string;
  messages: RawMessage[];
}

export interface GitCommitEvidence {
  hash: string;
  timestamp: string;
  subject: string;
  files: string[];
}

export interface RedactionRuleHit {
  rule_id: string;
  category: string;
  placeholder: string;
  count: number;
  action: 'masked' | 'generalized';
}

export interface RedactionReport {
  schema_version: '0.1';
  unit_id: string;
  privacy_gate_passed: boolean;
  user_reviewed: boolean;
  summary: {
    total_redactions: number;
    by_category: Record<string, number>;
  };
  rules_triggered: RedactionRuleHit[];
}

export interface PrunedStep {
  step: number;
  role: 'user' | 'assistant';
  intent_or_action: string;
  tool?: string;
  summary: string;
}

export interface CorrectionPair {
  pair_id: string;
  turn_index_original: number;
  category:
    | 'wrong_root_cause_fix'
    | 'wrong_architecture'
    | 'ignored_constraint'
    | 'tool_misuse'
    | 'other';
  context_summary: string;
  rejected_action: {
    role: 'assistant';
    summary: string;
  };
  human_intervention: {
    role: 'user';
    critique: string;
  };
  chosen_action: {
    role: 'assistant';
    summary: string;
  };
  value_score: number;
}

export interface TrajectoryAsset {
  schema_version: '0.1';
  unit_id: string;
  source: {
    tool: SourceTool;
    original_turns: number;
    pruned_turns: number;
    compression_ratio: number;
  };
  outcome: {
    resolved: boolean;
    verification_signals: Array<{
      type: 'command_exit_code' | 'git_commit_matched' | 'user_confirmation' | 'test_passed';
      value?: string | number;
      excerpt?: string;
    }>;
  };
  pruned_trajectory: PrunedStep[];
  correction_pairs: CorrectionPair[];
}

export interface UnitMetadata {
  schema_version: '0.1';
  unit_id: string;
  type: ExperienceType;
  title: string;
  review_status: ReviewStatus;
  public_preview: {
    summary: string;
    tags: string[];
    env: Record<string, string>;
    has_skill: boolean;
    has_trajectory: boolean;
    correction_pairs_count: number;
  };
  quality: {
    verified: boolean;
    confidence: number;
    recurrence_count: number;
  };
  privacy: {
    level: PrivacyLevel;
    redactions_count: number;
    user_approved: boolean;
  };
  fingerprints: {
    canonical_content_hash: string;
    simhash64: string;
    encrypted_blob_hash: string | null;
  };
  source_ref: {
    tool: SourceTool;
    session_id: string;
    source_file_hash: string;
  };
  created_at: string;
  updated_at: string;
}

export interface ExperienceUnitBundle {
  metadata: UnitMetadata;
  experienceMarkdown: string;
  skillMarkdown: string;
  trajectory: TrajectoryAsset;
  redactionReport: RedactionReport;
}

export interface PackManifest {
  spec: 'experience-asset-pack/0.1';
  pack_id: string;
  title: string;
  author_did: string | null;
  created_at: string;
  updated_at: string;
  stats: {
    units_count: number;
    approved_count: number;
    skills_count: number;
    correction_pairs_count: number;
    sources: SourceTool[];
  };
  integrity: {
    pack_merkle_root: string;
    units: Array<{
      unit_id: string;
      review_status: ReviewStatus;
      privacy_level: PrivacyLevel;
      canonical_content_hash: string;
      simhash64: string;
      encrypted_blob_hash: string | null;
    }>;
  };
  xchain_extension: {
    license_mode: 'download_use' | 'training' | 'resale' | null;
    trade_mode: 'buyout' | 'pay_per_use' | null;
    encryption_scheme: string;
  };
}

export type ProviderId =
  | 'zhipu'
  | 'zhipu_coding'
  | 'zhipu_intl'
  | 'deepseek'
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'openrouter'
  | 'ollama'
  | 'custom';

export type ApiProtocol = 'openai_compatible' | 'anthropic' | 'gemini';

export interface ProviderPreset {
  id: ProviderId;
  name: string;
  protocol: ApiProtocol;
  baseUrl: string;
  defaultFastModel: string;
  defaultSmartModel: string;
  recommendedModels: Array<{
    id: string;
    tier: 'fast' | 'smart';
    note: string;
    inputPer1MUsd: number;
    outputPer1MUsd: number;
  }>;
  requiresApiKey: boolean;
  envKeyNames: string[];
}

export interface UserLlmConfig {
  provider: ProviderId;
  protocol: ApiProtocol;
  baseUrl: string;
  fastModel: string;
  smartModel: string;
  maxBudgetUsd: number;
  customRedactTerms: string[];
  vaultDir: string;
}

export interface CostEstimateItem {
  sessionId: string;
  tool: SourceTool;
  title: string;
  originalTurns: number;
  prunedChars: number;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedCostUsd: number;
  hasPotentialCorrections: boolean;
  hasVerificationEvidence: boolean;
  redactionsPreviewCount: number;
  alreadyDistilled?: boolean;
  recommendedToDistill: boolean;
  skipReason?: string;
}

const EXPERIENCE_TYPES = ['troubleshooting', 'decision', 'playbook', 'workflow'] as const;
const CORRECTION_CATEGORIES = [
  'wrong_root_cause_fix',
  'wrong_architecture',
  'ignored_constraint',
  'tool_misuse',
  'other',
] as const;

function normalizeExperienceType(val: unknown): (typeof EXPERIENCE_TYPES)[number] {
  const s = String(val ?? '').trim().toLowerCase();
  if ((EXPERIENCE_TYPES as readonly string[]).includes(s)) {
    return s as (typeof EXPERIENCE_TYPES)[number];
  }
  if (/debug|error|fix|bug|trouble/.test(s)) return 'troubleshooting';
  if (/arch|design|decision|tradeoff/.test(s)) return 'decision';
  if (/play|guide|recipe|skill/.test(s)) return 'playbook';
  return 'workflow';
}

function normalizeCorrectionCategory(val: unknown): (typeof CORRECTION_CATEGORIES)[number] {
  const s = String(val ?? '').trim().toLowerCase();
  if ((CORRECTION_CATEGORIES as readonly string[]).includes(s)) {
    return s as (typeof CORRECTION_CATEGORIES)[number];
  }
  if (/root|cause|bug|fix|diagnos/.test(s)) return 'wrong_root_cause_fix';
  if (/arch|design|struct|refactor/.test(s)) return 'wrong_architecture';
  if (/constraint|scope|miss|omit|req|rule|ignore|spec/.test(s)) return 'ignored_constraint';
  if (/tool|cmd|command|bash|shell|cli|api/.test(s)) return 'tool_misuse';
  return 'other';
}

function normalizeScore(val: unknown, fallback = 0.8): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  const scaled = n > 1 && n <= 100 ? n / 100 : n;
  return Math.max(0, Math.min(1, scaled));
}

function normalizeStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => (v == null ? '' : String(v).trim())).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return [val.trim()];
  }
  return [];
}

function normalizeEnvRecord(val: unknown): Record<string, string> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (v === null || v === undefined || v === '') continue;
    out[k] = typeof v === 'string' ? v : JSON.stringify(v);
  }
  return out;
}

const tolerantString = (fallback = '') =>
  z.preprocess((v) => (v == null ? fallback : typeof v === 'string' ? v : JSON.stringify(v)), z.string());

export const DistilledOutputSchema = z.object({
  worth_keeping: z.preprocess((v) => (typeof v === 'boolean' ? v : v !== 'false' && Boolean(v)), z.boolean()),
  skip_reason: z.preprocess((v) => (v == null ? undefined : String(v)), z.string().optional()),
  type: z.preprocess(normalizeExperienceType, z.enum(EXPERIENCE_TYPES)),
  title: z.preprocess((v) => {
    const s = String(v ?? '').trim();
    return s.length >= 2 ? s : 'Untitled Experience';
  }, z.string()),
  public_summary: z.preprocess((v) => {
    const s = String(v ?? '').trim();
    return s || 'Distilled engineering experience unit.';
  }, z.string()),
  tags: z.preprocess(normalizeStringArray, z.array(z.string())),
  env: z.preprocess(normalizeEnvRecord, z.record(z.string())),
  confidence: z.preprocess((v) => normalizeScore(v, 0.8), z.number().min(0).max(1)),
  experience: z
    .object({
      symptoms_or_context: tolerantString(''),
      dead_ends_to_avoid: z.preprocess(normalizeStringArray, z.array(z.string())),
      root_cause_or_rationale: tolerantString(''),
      solution_steps: tolerantString(''),
      verification: tolerantString(''),
    })
    .default({
      symptoms_or_context: '',
      dead_ends_to_avoid: [],
      root_cause_or_rationale: '',
      solution_steps: '',
      verification: '',
    }),
  skill: z
    .object({
      name: tolerantString('reusable-skill'),
      description: tolerantString(''),
      triggers: z.preprocess(normalizeStringArray, z.array(z.string())),
      rules_markdown: tolerantString(''),
    })
    .default({
      name: 'reusable-skill',
      description: '',
      triggers: [],
      rules_markdown: '',
    }),
  pruned_trajectory: z
    .array(
      z.object({
        step: z.preprocess((v) => {
          const n = Math.floor(Number(v));
          return Number.isFinite(n) && n > 0 ? n : 1;
        }, z.number().int().positive()),
        role: z.preprocess(
          (v) => (String(v ?? '').toLowerCase() === 'user' ? 'user' : 'assistant'),
          z.enum(['user', 'assistant']),
        ),
        intent_or_action: tolerantString('action'),
        tool: z.preprocess((v) => (v == null || v === '' ? undefined : String(v)), z.string().optional()),
        summary: tolerantString(''),
      }),
    )
    .default([]),
  correction_pairs: z
    .array(
      z.object({
        pair_id: tolerantString('corr_01'),
        turn_index_original: z.preprocess((v) => {
          const n = Math.floor(Number(v));
          return Number.isFinite(n) && n >= 0 ? n : 0;
        }, z.number().int().nonnegative()),
        category: z.preprocess(normalizeCorrectionCategory, z.enum(CORRECTION_CATEGORIES)),
        context_summary: tolerantString(''),
        rejected_summary: tolerantString(''),
        human_critique: tolerantString(''),
        chosen_summary: tolerantString(''),
        value_score: z.preprocess((v) => normalizeScore(v, 0.8), z.number().min(0).max(1)),
      }),
    )
    .default([]),
});

export type DistilledOutput = z.infer<typeof DistilledOutputSchema>;
