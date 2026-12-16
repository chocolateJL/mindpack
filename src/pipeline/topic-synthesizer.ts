import crypto from 'node:crypto';
import { LlmClient } from '../llm/client.js';
import type { ExperienceUnitBundle, UnitMetadata, UserLlmConfig } from '../types/schema.js';
import { simHashHammingDistance, tokenizeCjkAndLatin } from './fingerprint.js';

export interface TopicClusterSuggestion {
  clusterId: string;
  suggestedTitle: string;
  sharedKeywords: string[];
  unitIds: string[];
  unitTitles: string[];
  totalCorrectionPairs: number;
}

export interface TopicHandbook {
  topic_id: string;
  title: string;
  summary: string;
  unit_ids: string[];
  tags: string[];
  correction_pairs_count: number;
  handbook_markdown: string;
  created_at: string;
  updated_at: string;
}

const STOP_KEYWORDS = new Set([
  'claude_code',
  'cursor',
  'codex',
  'antigravity',
  'dry-run',
  'bash',
  'git',
  'python',
  'javascript',
  'typescript',
  'node',
  'linux',
  'windows',
  'workflow',
  'troubleshooting',
  'decision',
  'playbook',
]);

function extractTopicSignals(u: UnitMetadata): Set<string> {
  const sigs = new Set<string>();
  for (const tag of u.public_preview.tags) {
    const clean = tag.trim().toLowerCase();
    if (clean.length >= 2 && !STOP_KEYWORDS.has(clean)) {
      sigs.add(clean);
    }
  }
  for (const tok of tokenizeCjkAndLatin(u.title)) {
    if (tok.length >= 2 && !STOP_KEYWORDS.has(tok)) {
      sigs.add(tok);
    }
  }
  return sigs;
}

export function detectTopicClusters(units: UnitMetadata[]): TopicClusterSuggestion[] {
  if (units.length < 2) return [];

  const signalMap = new Map<string, Set<string>>();
  for (const u of units) {
    signalMap.set(u.unit_id, extractTopicSignals(u));
  }

  // Union-Find clustering by shared tags / title tokens / close SimHash
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    const p = parent.get(x) ?? x;
    if (p === x) return x;
    const root = find(p);
    parent.set(x, root);
    return root;
  };
  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };

  for (let i = 0; i < units.length; i++) {
    for (let j = i + 1; j < units.length; j++) {
      const a = units[i];
      const b = units[j];
      const sa = signalMap.get(a.unit_id) ?? new Set();
      const sb = signalMap.get(b.unit_id) ?? new Set();

      let overlap = 0;
      for (const k of sa) {
        if (sb.has(k)) overlap += 1;
      }
      const dist = simHashHammingDistance(a.fingerprints.simhash64, b.fingerprints.simhash64);
      if (overlap >= 2 || dist <= 10) {
        union(a.unit_id, b.unit_id);
      }
    }
  }

  const groups = new Map<string, UnitMetadata[]>();
  for (const u of units) {
    const root = find(u.unit_id);
    const arr = groups.get(root) ?? [];
    arr.push(u);
    groups.set(root, arr);
  }

  const suggestions: TopicClusterSuggestion[] = [];
  for (const members of groups.values()) {
    if (members.length < 2) continue;

    // Rank shared tags/tokens across cluster members
    const freq = new Map<string, number>();
    for (const m of members) {
      for (const t of m.public_preview.tags) {
        const clean = t.trim();
        if (!clean || STOP_KEYWORDS.has(clean.toLowerCase())) continue;
        freq.set(clean, (freq.get(clean) ?? 0) + 2);
      }
      for (const tok of tokenizeCjkAndLatin(m.title)) {
        if (tok.length < 2 || STOP_KEYWORDS.has(tok)) continue;
        freq.set(tok, (freq.get(tok) ?? 0) + 1);
      }
    }

    const topKeywords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([k]) => k);

    const clusterId = `cluster_${crypto
      .createHash('sha256')
      .update(members.map((m) => m.unit_id).sort().join(','))
      .digest('hex')
      .slice(0, 8)}`;

    const topicLead = topKeywords.slice(0, 2).join(' / ') || members[0].title.slice(0, 18);
    suggestions.push({
      clusterId,
      suggestedTitle: `${topicLead} 专题实战手册（${members.length} 篇聚合）`,
      sharedKeywords: topKeywords,
      unitIds: members.map((m) => m.unit_id),
      unitTitles: members.map((m) => m.title),
      totalCorrectionPairs: members.reduce((acc, m) => acc + m.public_preview.correction_pairs_count, 0),
    });
  }

  return suggestions.sort((a, b) => b.unitIds.length - a.unitIds.length);
}

export async function synthesizeTopicHandbook(
  bundles: ExperienceUnitBundle[],
  title: string,
  config?: UserLlmConfig,
  apiKey?: string,
): Promise<TopicHandbook> {
  const now = new Date().toISOString();
  const topicId = `topic_${now.slice(0, 10).replace(/-/g, '')}_${crypto
    .createHash('sha256')
    .update(bundles.map((b) => b.metadata.unit_id).sort().join(','))
    .digest('hex')
    .slice(0, 6)}`;

  const allTags = Array.from(new Set(bundles.flatMap((b) => b.metadata.public_preview.tags))).slice(0, 12);
  const totalPairs = bundles.reduce((acc, b) => acc + b.trajectory.correction_pairs.length, 0);

  let markdown = '';
  let summary = `由 ${bundles.length} 份实战经验聚合而成的专题手册，汇总核心排错路径、架构决策与 ${totalPairs} 条真人避坑红线。`;

  if (config && (apiKey || config.provider === 'ollama')) {
    try {
      const client = LlmClient.fromConfig(config, apiKey);
      const sourceMaterial = bundles
        .map(
          (b, idx) =>
            `## Source ${idx + 1}: ${b.metadata.title}\n${b.experienceMarkdown.slice(0, 2200)}\n### 避坑红线:\n${b.trajectory.correction_pairs
              .map((p) => `- 避免: ${p.rejected_action.summary} | 纠正: ${p.human_intervention.critique} | 改用: ${p.chosen_action.summary}`)
              .join('\n')}`,
        )
        .join('\n\n---\n\n');

      const res = await client.chat(
        config.smartModel,
        [
          {
            role: 'system',
            content:
              '你是一位资深技术文档与工程实践专家。请把下面多篇同一主题的零散经验，整合成一篇去重、结构清晰、可直接复用的体系化《专题实战手册》（Markdown）。要求：1) 保留所有脱敏占位符；2) 必须包含「核心全景与适用场景」「高频避坑红线汇总」「分步落地与排错清单」「验证检查表」四个章节；3) 精炼无废话，使用中文输出。',
          },
          {
            role: 'user',
            content: `专题标题：${title}\n\n原始经验单元（共 ${bundles.length} 份）：\n${sourceMaterial.slice(0, 26000)}`,
          },
        ],
        { temperature: 0.25, maxTokens: 8192 },
      );
      markdown = res.content.trim();
      const firstPara = markdown
        .split(/\n+/)
        .find((l) => l.trim() && !l.startsWith('#') && !l.startsWith('---'));
      if (firstPara) summary = firstPara.trim().slice(0, 220);
    } catch {
      // Fall back to deterministic structured handbook synthesis
    }
  }

  if (!markdown) {
    const redlines = bundles.flatMap((b) =>
      b.trajectory.correction_pairs.map(
        (p) =>
          `- **避免**：${p.rejected_action.summary}\n  - **纠正理由**：${p.human_intervention.critique}\n  - **推荐做法**：${p.chosen_action.summary}`,
      ),
    );

    markdown = `# ${title}

> 本文档由 MindPack 自动聚合自 ${bundles.length} 份实战经验单元（共提炼 ${totalPairs} 条真人避坑红线）。

## 一、收录专题索引
${bundles.map((b, i) => `${i + 1}. **${b.metadata.title}**（\`${b.metadata.type}\`）— ${b.metadata.public_preview.summary}`).join('\n')}

## 二、核心避坑红线汇总（真人纠偏精华）
${redlines.length > 0 ? redlines.join('\n') : '- 暂无单独记录的避坑红线'}

## 三、分模块实战经验与解法
${bundles.map((b) => `### ${b.metadata.title}\n\n${b.experienceMarkdown.replace(/^---[\s\S]*?---\s*/, '')}`).join('\n\n---\n\n')}
`;
  }

  return {
    topic_id: topicId,
    title,
    summary,
    unit_ids: bundles.map((b) => b.metadata.unit_id),
    tags: allTags,
    correction_pairs_count: totalPairs,
    handbook_markdown: markdown,
    created_at: now,
    updated_at: now,
  };
}
