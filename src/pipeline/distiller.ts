import crypto from 'node:crypto';
import { LlmClient, extractJsonFromLlmText } from '../llm/client.js';
import {
  DistilledOutputSchema,
  type DistilledOutput,
  type ExperienceUnitBundle,
  type TrajectoryAsset,
  type UnitMetadata,
  type UserLlmConfig,
} from '../types/schema.js';
import type { PreparedSession } from './cleaner.js';
import { computeCanonicalHash, computeSimHash64 } from './fingerprint.js';

const SYSTEM_PROMPT = `You are MindPack, an expert AI engineering & knowledge-asset distiller.
Your job is to transform a redacted human-AI problem-solving session into TWO high-value, reusable asset tracks:
- Track A: A crisp, non-fluffy Experience Card + reusable Agent Skill (so the user and any future AI coding tool never repeat the same mistake).
- Track B: A pruned execution trajectory (dead-ends removed) + Human Correction Pairs (every turning point where the AI went wrong and the human intervened/corrected it).

STRICT RULES:
1. NEVER write a diary ("today we fixed some bugs"). Write actionable engineering/workflow knowledge.
2. Preserve all placeholders like <REDACTED_API_KEY_1>, <WORKSPACE_ROOT>, <USER_HOME> verbatim.
3. If the session is trivial small talk or unresolved with zero useful takeaway, set "worth_keeping": false.
4. Pay special attention to turns marked [HUMAN_CORRECTION_SIGNAL] — ONLY extract genuine HUMAN interventions (from role="user") into "correction_pairs" with clear rejected_summary, human_critique, and chosen_summary. NEVER treat automated tool errors or missing-dependency tracebacks (from role="tool", e.g., ModuleNotFoundError, HTTP 404, missing binary) as human_critique.
5. Output ONLY valid JSON matching the exact schema below. Use the primary language of the user's conversation (Chinese if the user wrote Chinese, English if English).

REQUIRED JSON SCHEMA:
{
  "worth_keeping": true,
  "skip_reason": "",
  "type": "troubleshooting | decision | playbook | workflow",
  "title": "Specific, searchable title",
  "public_summary": "2-3 sentence preview suitable for browsing or marketplace listing without leaking secrets",
  "tags": ["tag1", "tag2"],
  "env": { "os": "...", "runtime": "...", "tool": "..." },
  "confidence": 0.9,
  "experience": {
    "symptoms_or_context": "Concrete error messages, symptoms, or problem background",
    "dead_ends_to_avoid": ["Wrong approach 1 and why it failed", "..."],
    "root_cause_or_rationale": "Exact root cause or architectural rationale",
    "solution_steps": "Actionable markdown steps with key code snippets or commands",
    "verification": "How the fix/outcome was verified"
  },
  "skill": {
    "name": "kebab-case-skill-name",
    "description": "When an AI agent should trigger this skill",
    "triggers": ["keyword1", "error_token"],
    "rules_markdown": "Concise numbered rules/checklist in Markdown that another AI agent can follow directly"
  },
  "pruned_trajectory": [
    { "step": 1, "role": "user", "intent_or_action": "report_issue", "summary": "..." },
    { "step": 2, "role": "assistant", "intent_or_action": "edit_code", "tool": "bash", "summary": "..." }
  ],
  "correction_pairs": [
    {
      "pair_id": "corr_01",
      "turn_index_original": 4,
      "category": "wrong_root_cause_fix | wrong_architecture | ignored_constraint | tool_misuse | other",
      "context_summary": "...",
      "rejected_summary": "What the AI wrongly did or proposed",
      "human_critique": "How the human corrected or redirected it",
      "chosen_summary": "The corrected winning approach",
      "value_score": 0.92
    }
  ]
}`;

export function renderExperienceMarkdown(
  unitId: string,
  distilled: DistilledOutput,
  verified: boolean,
  evidenceTypes: string[],
): string {
  const envLines = Object.entries(distilled.env)
    .map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`)
    .join('\n');

  const deadEnds =
    distilled.experience.dead_ends_to_avoid.length > 0
      ? distilled.experience.dead_ends_to_avoid.map((d) => `- ❌ ${d}`).join('\n')
      : '- 无明显误区记录';

  return `---
id: ${unitId}
type: ${distilled.type}
title: ${JSON.stringify(distilled.title)}
tags: [${distilled.tags.map((t) => JSON.stringify(t)).join(', ')}]
env:
${envLines || '  general: "unspecified"'}
verification:
  status: ${verified ? 'verified' : 'unverified'}
  evidence: [${evidenceTypes.map((e) => JSON.stringify(e)).join(', ')}]
confidence: ${distilled.confidence.toFixed(2)}
---

# ${distilled.title}

## 症状与背景
${distilled.experience.symptoms_or_context}

## 踩过的误区（避免重复踩坑）
${deadEnds}

## 根因与决策依据
${distilled.experience.root_cause_or_rationale}

## 有效解法
${distilled.experience.solution_steps}

## 验证方式
${distilled.experience.verification}
`;
}

export function renderSkillMarkdown(distilled: DistilledOutput): string {
  return `---
name: ${distilled.skill.name}
description: ${JSON.stringify(distilled.skill.description)}
triggers: [${distilled.skill.triggers.map((t) => JSON.stringify(t)).join(', ')}]
---

# ${distilled.title}

${distilled.skill.rules_markdown}
`;
}

function buildUnitId(sessionId: string): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const shortHash = crypto.createHash('sha256').update(sessionId).digest('hex').slice(0, 8);
  return `exp_${datePart}_${shortHash}`;
}

export function buildBundleFromDistilled(
  prepared: PreparedSession,
  distilled: DistilledOutput,
): ExperienceUnitBundle {
  const unitId = buildUnitId(prepared.session.id);
  const verified = prepared.verificationSignals.length > 0;
  const evidenceTypes = prepared.verificationSignals.map((s) => s.type);

  const experienceMarkdown = renderExperienceMarkdown(unitId, distilled, verified, evidenceTypes);
  const skillMarkdown = renderSkillMarkdown(distilled);

  const trajectory: TrajectoryAsset = {
    schema_version: '0.1',
    unit_id: unitId,
    source: {
      tool: prepared.session.tool,
      original_turns: prepared.session.messages.length,
      pruned_turns: distilled.pruned_trajectory.length,
      compression_ratio: Number(
        (
          1 -
          Math.min(distilled.pruned_trajectory.length, prepared.session.messages.length) /
            Math.max(1, prepared.session.messages.length)
        ).toFixed(2),
      ),
    },
    outcome: {
      resolved: verified || distilled.confidence >= 0.75,
      verification_signals: prepared.verificationSignals,
    },
    pruned_trajectory: distilled.pruned_trajectory,
    correction_pairs: distilled.correction_pairs.map((c) => ({
      pair_id: c.pair_id,
      turn_index_original: c.turn_index_original,
      category: c.category,
      context_summary: c.context_summary,
      rejected_action: { role: 'assistant', summary: c.rejected_summary },
      human_intervention: { role: 'user', critique: c.human_critique },
      chosen_action: { role: 'assistant', summary: c.chosen_summary },
      value_score: c.value_score,
    })),
  };

  const redactionReport = {
    ...prepared.redactionReport,
    unit_id: unitId,
  };

  const canonicalContentHash = computeCanonicalHash([
    distilled.title,
    distilled.experience.symptoms_or_context,
    distilled.experience.root_cause_or_rationale,
    distilled.experience.solution_steps,
    distilled.skill.rules_markdown,
  ]);
  const simhash64 = computeSimHash64(
    `${distilled.title}\n${distilled.public_summary}\n${distilled.experience.root_cause_or_rationale}\n${distilled.experience.solution_steps}`,
  );

  const now = new Date().toISOString();
  const metadata: UnitMetadata = {
    schema_version: '0.1',
    unit_id: unitId,
    type: distilled.type,
    title: distilled.title,
    review_status: 'pending',
    public_preview: {
      summary: distilled.public_summary,
      tags: distilled.tags,
      env: distilled.env,
      has_skill: true,
      has_trajectory: trajectory.pruned_trajectory.length > 0,
      correction_pairs_count: trajectory.correction_pairs.length,
    },
    quality: {
      verified,
      confidence: distilled.confidence,
      recurrence_count: 1,
    },
    privacy: {
      level: 'shareable_redacted',
      redactions_count: redactionReport.summary.total_redactions,
      user_approved: false,
    },
    fingerprints: {
      canonical_content_hash: canonicalContentHash,
      simhash64,
      encrypted_blob_hash: null,
    },
    source_ref: {
      tool: prepared.session.tool,
      session_id: prepared.session.id,
      source_file_hash: prepared.session.sourceFileHash,
    },
    created_at: now,
    updated_at: now,
  };

  return {
    metadata,
    experienceMarkdown,
    skillMarkdown,
    trajectory,
    redactionReport,
  };
}

/**
 * Local heuristic dry-run distiller for pipeline verification and preview without spending API credits.
 */
export function dryRunDistillSession(prepared: PreparedSession): ExperienceUnitBundle {
  const firstUser = prepared.cleanedTurns.find((t) => t.role === 'user');
  const lastAssistant = [...prepared.cleanedTurns].reverse().find((t) => t.role === 'assistant');

  const correctionPairs: DistilledOutput['correction_pairs'] = [];
  for (let i = 0; i < prepared.cleanedTurns.length; i++) {
    const turn = prepared.cleanedTurns[i];
    if (!turn.isPotentialCorrection) continue;
    const prevAssistant = [...prepared.cleanedTurns.slice(0, i)]
      .reverse()
      .find((t) => t.role === 'assistant');
    const nextAssistant = prepared.cleanedTurns.slice(i + 1).find((t) => t.role === 'assistant');
    correctionPairs.push({
      pair_id: `corr_${String(correctionPairs.length + 1).padStart(2, '0')}`,
      turn_index_original: turn.originalIndex,
      category: 'wrong_root_cause_fix',
      context_summary: (firstUser?.content ?? prepared.session.title ?? '').slice(0, 140),
      rejected_summary: (prevAssistant?.content ?? 'AI earlier attempt').slice(0, 220),
      human_critique: turn.content.slice(0, 220),
      chosen_summary: (nextAssistant?.content ?? 'Updated solution after human feedback').slice(0, 220),
      value_score: 0.85,
    });
  }

  const slug = (prepared.session.title || prepared.session.id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42) || 'session-experience';

  const distilled: DistilledOutput = {
    worth_keeping: true,
    type: prepared.cleanedTurns.some((t) => t.hasToolError) ? 'troubleshooting' : 'workflow',
    title: `[DryRun] ${prepared.session.title || prepared.session.id}`,
    public_summary: `从 ${prepared.session.tool} 会话（${prepared.session.messages.length} 轮）预清洗生成的样板结构，包含 ${correctionPairs.length} 条潜在人类纠偏信号与 ${prepared.redactionReport.summary.total_redactions} 处本地脱敏替换。`,
    tags: [prepared.session.tool, 'dry-run'],
    env: { source_tool: prepared.session.tool },
    confidence: prepared.verificationSignals.length > 0 ? 0.85 : 0.65,
    experience: {
      symptoms_or_context: (firstUser?.content ?? '见原始问题上下文').slice(0, 400),
      dead_ends_to_avoid: correctionPairs.map((c) => c.rejected_summary.slice(0, 160)),
      root_cause_or_rationale:
        correctionPairs[0]?.human_critique ?? '启用真实 LLM API Key 后将自动提炼根因与决策依据。',
      solution_steps: (lastAssistant?.content ?? '启用真实 LLM API Key 后将生成完整解法步骤。').slice(0, 600),
      verification:
        prepared.verificationSignals.map((s) => `${s.type}: ${s.excerpt ?? s.value ?? ''}`).join('\n') ||
        '待人工确认验证状态',
    },
    skill: {
      name: slug,
      description: `Preview skill extracted from ${prepared.session.tool} session.`,
      triggers: [prepared.session.tool],
      rules_markdown: correctionPairs.length
        ? correctionPairs.map((c, idx) => `${idx + 1}. 避免：${c.rejected_summary.slice(0, 120)}\n   改用：${c.human_critique.slice(0, 120)}`).join('\n')
        : '1. 接入智谱 / DeepSeek API Key 后运行正式提炼，生成可直接复用的 Agent Skill 规则。',
    },
    pruned_trajectory: prepared.cleanedTurns.slice(0, 8).map((t, idx) => ({
      step: idx + 1,
      role: t.role === 'user' ? 'user' : 'assistant',
      intent_or_action: t.isPotentialCorrection
        ? 'human_correction'
        : t.hasToolError
          ? 'diagnose_error'
          : t.role === 'user'
            ? 'user_request'
            : 'assistant_action',
      summary: t.content.slice(0, 200),
    })),
    correction_pairs: correctionPairs,
  };

  return buildBundleFromDistilled(prepared, distilled);
}

export interface DistillResult {
  skipped: boolean;
  skipReason?: string;
  bundle?: ExperienceUnitBundle;
  tokensUsed: { input: number; output: number };
  costUsd: number;
}

export async function distillSessionWithLlm(
  prepared: PreparedSession,
  config: UserLlmConfig,
  apiKey?: string,
  options?: { useFastScreening?: boolean },
): Promise<DistillResult> {
  const client = LlmClient.fromConfig(config, apiKey);
  let totalInput = 0;
  let totalOutput = 0;
  let totalCost = 0;

  // Stage 1 (optional fast screening when fastModel differs from smartModel)
  if (
    options?.useFastScreening !== false &&
    config.fastModel &&
    config.fastModel !== config.smartModel
  ) {
    const screenRes = await client.chat(
      config.fastModel,
      [
        {
          role: 'system',
          content:
            'You are a strict value screener for engineering/knowledge sessions. Return JSON only: {"worth_distilling": boolean, "reason": string}. Reject pure greetings, trivial syntax lookups, or abandoned empty sessions.',
        },
        {
          role: 'user',
          content: `Session title: ${prepared.session.title}\nVerification signals: ${JSON.stringify(prepared.verificationSignals)}\nPotential human corrections: ${prepared.potentialCorrectionTurns.length}\n\nExcerpt:\n${prepared.redactedTranscript.slice(0, 5000)}`,
        },
      ],
      { jsonMode: true, temperature: 0, maxTokens: 2048 },
    );
    totalInput += screenRes.inputTokens;
    totalOutput += screenRes.outputTokens;
    totalCost += screenRes.estimatedCostUsd;

    try {
      const parsed = extractJsonFromLlmText(screenRes.content) as {
        worth_distilling?: boolean;
        reason?: string;
      };
      if (parsed.worth_distilling === false) {
        return {
          skipped: true,
          skipReason: parsed.reason || 'Filtered out by fast model screening',
          tokensUsed: { input: totalInput, output: totalOutput },
          costUsd: totalCost,
        };
      }
    } catch {
      // If fast screen JSON fails, proceed to smart model rather than dropping silently
    }
  }

  // Stage 2: Deep dual-track distillation with smartModel
  const userPrompt = `Source tool: ${prepared.session.tool}
Original turns: ${prepared.session.messages.length}
Verification signals detected locally: ${JSON.stringify(prepared.verificationSignals)}
Turn indices with potential human correction signals: ${JSON.stringify(prepared.potentialCorrectionTurns)}

REDACTED SESSION TRANSCRIPT:
${prepared.redactedTranscript}`;

  const distillRes = await client.chat(
    config.smartModel,
    [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    { jsonMode: true, temperature: 0.2, maxTokens: 16384 },
  );

  totalInput += distillRes.inputTokens;
  totalOutput += distillRes.outputTokens;
  totalCost += distillRes.estimatedCostUsd;

  const rawObj = extractJsonFromLlmText(distillRes.content);
  const parsed = DistilledOutputSchema.parse(rawObj);

  if (!parsed.worth_keeping) {
    return {
      skipped: true,
      skipReason: parsed.skip_reason || 'Model judged session not worth keeping',
      tokensUsed: { input: totalInput, output: totalOutput },
      costUsd: totalCost,
    };
  }

  const bundle = buildBundleFromDistilled(prepared, parsed);
  return {
    skipped: false,
    bundle,
    tokensUsed: { input: totalInput, output: totalOutput },
    costUsd: totalCost,
  };
}
