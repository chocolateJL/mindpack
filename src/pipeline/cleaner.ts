import { lookupModelPricing } from '../config/providers.js';
import type {
  CostEstimateItem,
  GitCommitEvidence,
  ProviderId,
  RawMessage,
  RawSession,
  RedactionReport,
} from '../types/schema.js';
import { redactText } from './redactor.js';

const CORRECTION_PATTERNS = [
  /(?:不对|错了|不是这样|别改|不要改|方向错了|搞错了|回滚|撤销|重新来|没解决|还是报错|仍然报错|实际原因是|根因是)/i,
  /(?:\b(?:no|nope|wrong|incorrect|don't|do not|revert|undo|still fail|still broken|actually the root cause|instead of)\b)/i,
];

const CONFIRMATION_PATTERNS = [
  /(?:好了|解决了|可以了|通过了|搞定|完美|没问题了|生效了|成功了|谢谢)/i,
  /(?:\b(?:fixed|solved|works now|working now|passed|looks good|lgtm|awesome|thanks)\b)/i,
];

const TEST_PASS_PATTERNS = [
  /(?:all tests passed|passed\s+\d+|exit code 0|exited with code 0|ok\s+\(\d+\s+tests?\)|build succeeded|0 failed)/i,
];

export interface CleanedTurn {
  originalIndex: number;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  isPotentialCorrection: boolean;
  hasToolError: boolean;
  hasTestPass: boolean;
}

export interface PreparedSession {
  session: RawSession;
  cleanedTurns: CleanedTurn[];
  redactedTranscript: string;
  redactionReport: RedactionReport;
  potentialCorrectionTurns: number[];
  verificationSignals: Array<{
    type: 'command_exit_code' | 'git_commit_matched' | 'user_confirmation' | 'test_passed';
    value?: string | number;
    excerpt?: string;
  }>;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  recommendedToDistill: boolean;
  skipReason?: string;
}

function compactMessageContent(msg: RawMessage): string {
  let text = msg.content.trim();

  // Collapse massive code/log dumps to save tokens while preserving head & tail signals
  const MAX_TURN_CHARS = msg.role === 'user' ? 2400 : 1800;
  if (text.length > MAX_TURN_CHARS) {
    const head = text.slice(0, Math.floor(MAX_TURN_CHARS * 0.65));
    const tail = text.slice(-Math.floor(MAX_TURN_CHARS * 0.25));
    text = `${head}\n... [truncated ${text.length - MAX_TURN_CHARS} chars of verbose output] ...\n${tail}`;
  }

  // Append compact tool call summary if present
  if (msg.toolCalls && msg.toolCalls.length > 0) {
    const toolSummary = msg.toolCalls
      .slice(0, 6)
      .map((tc) => {
        const status = tc.isError ? 'ERROR' : 'OK';
        const detail = tc.inputSummary || tc.outputSummary || '';
        return `[Tool:${tc.name}(${status})] ${detail.slice(0, 180)}`;
      })
      .join('\n');
    if (toolSummary && !text.includes(toolSummary.slice(0, 40))) {
      text = text ? `${text}\n${toolSummary}` : toolSummary;
    }
  }

  return text.trim();
}

export function prepareSessionForDistillation(
  session: RawSession,
  options?: {
    customRedactTerms?: string[];
    gitCommits?: GitCommitEvidence[];
  },
): PreparedSession {
  const cleanedTurns: CleanedTurn[] = [];
  const potentialCorrectionTurns: number[] = [];
  const verificationSignals: PreparedSession['verificationSignals'] = [];

  let prevSignature = '';
  let repeatedCount = 0;

  for (const msg of session.messages) {
    if (msg.role === 'system') continue;
    const compacted = compactMessageContent(msg);
    if (!compacted) continue;

    // Anti-pattern scrubbing: drop consecutive identical inaction loops
    const sig = `${msg.role}:${compacted.slice(0, 120)}`;
    if (sig === prevSignature) {
      repeatedCount += 1;
      if (repeatedCount >= 2) continue;
    } else {
      prevSignature = sig;
      repeatedCount = 0;
    }

    const isPotentialCorrection =
      msg.role === 'user' &&
      cleanedTurns.length > 0 &&
      CORRECTION_PATTERNS.some((re) => re.test(compacted));
    if (isPotentialCorrection) {
      potentialCorrectionTurns.push(msg.index);
    }

    const hasToolError = Boolean(msg.toolCalls?.some((t) => t.isError));
    const hasTestPass = TEST_PASS_PATTERNS.some((re) => re.test(compacted));
    if (hasTestPass && !verificationSignals.some((s) => s.type === 'test_passed')) {
      verificationSignals.push({
        type: 'test_passed',
        excerpt: compacted.slice(0, 160),
      });
    }

    if (
      msg.role === 'user' &&
      msg.index >= Math.max(1, session.messages.length - 4) &&
      CONFIRMATION_PATTERNS.some((re) => re.test(compacted)) &&
      !verificationSignals.some((s) => s.type === 'user_confirmation')
    ) {
      verificationSignals.push({
        type: 'user_confirmation',
        excerpt: compacted.slice(0, 160),
      });
    }

    cleanedTurns.push({
      originalIndex: msg.index,
      role: msg.role,
      content: compacted,
      isPotentialCorrection,
      hasToolError,
      hasTestPass,
    });
  }

  for (const commit of options?.gitCommits ?? []) {
    verificationSignals.push({
      type: 'git_commit_matched',
      value: commit.hash.slice(0, 8),
      excerpt: commit.subject,
    });
  }

  // Keep transcript within sane token budget (~24k chars max before LLM)
  const transcriptLines = cleanedTurns.map((t) => {
    const flags: string[] = [];
    if (t.isPotentialCorrection) flags.push('HUMAN_CORRECTION_SIGNAL');
    if (t.hasToolError) flags.push('TOOL_ERROR');
    if (t.hasTestPass) flags.push('TEST_PASSED');
    const tag = flags.length > 0 ? ` [${flags.join(', ')}]` : '';
    return `### Turn ${t.originalIndex} (${t.role})${tag}\n${t.content}`;
  });

  let rawTranscript = transcriptLines.join('\n\n');
  if (rawTranscript.length > 26_000) {
    // Preserve beginning (problem statement), correction turns, and ending (resolution)
    const head = rawTranscript.slice(0, 10_000);
    const tail = rawTranscript.slice(-12_000);
    rawTranscript = `${head}\n\n... [middle turns omitted for token budget] ...\n\n${tail}`;
  }

  // Run local Privacy Gate BEFORE sending anything to an LLM
  const { redactedText, report } = redactText(rawTranscript, {
    unitId: session.id,
    customTerms: options?.customRedactTerms,
    workspacePath: session.projectPath,
  });

  const redactedTitle = redactText(session.title || session.id, {
    unitId: session.id,
    customTerms: options?.customRedactTerms,
    workspacePath: session.projectPath,
  }).redactedText;

  // Token estimation (rough CJK + Latin blended estimate: ~2.8 chars per token + system prompt)
  const estimatedInputTokens = Math.ceil(redactedText.length / 2.8) + 950;
  const estimatedOutputTokens = 1400;

  let recommendedToDistill = true;
  let skipReason: string | undefined;

  if (cleanedTurns.length < 2) {
    recommendedToDistill = false;
    skipReason = 'Too few turns (< 2)';
  } else if (redactedText.length < 180) {
    recommendedToDistill = false;
    skipReason = 'Content too short to contain reusable experience';
  }

  return {
    session: { ...session, title: redactedTitle },
    cleanedTurns,
    redactedTranscript: redactedText,
    redactionReport: report,
    potentialCorrectionTurns,
    verificationSignals,
    estimatedInputTokens,
    estimatedOutputTokens,
    recommendedToDistill,
    skipReason,
  };
}

export function buildCostEstimateItem(
  prepared: PreparedSession,
  provider: ProviderId,
  smartModel: string,
): CostEstimateItem {
  const pricing = lookupModelPricing(provider, smartModel);
  const estimatedCostUsd =
    (prepared.estimatedInputTokens * pricing.inputPer1MUsd +
      prepared.estimatedOutputTokens * pricing.outputPer1MUsd) /
    1_000_000;

  return {
    sessionId: prepared.session.id,
    tool: prepared.session.tool,
    title: prepared.session.title || prepared.session.id,
    originalTurns: prepared.session.messages.length,
    prunedChars: prepared.redactedTranscript.length,
    estimatedInputTokens: prepared.estimatedInputTokens,
    estimatedOutputTokens: prepared.estimatedOutputTokens,
    estimatedCostUsd: Number(estimatedCostUsd.toFixed(5)),
    hasPotentialCorrections: prepared.potentialCorrectionTurns.length > 0,
    hasVerificationEvidence: prepared.verificationSignals.length > 0,
    redactionsPreviewCount: prepared.redactionReport.summary.total_redactions,
    recommendedToDistill: prepared.recommendedToDistill,
    skipReason: prepared.skipReason,
  };
}
