import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { parseClaudeCodeFile } from '../src/adapters/claude-code.js';
import { PROVIDER_PRESETS } from '../src/config/providers.js';
import { LlmClient } from '../src/llm/client.js';
import { buildCostEstimateItem, prepareSessionForDistillation } from '../src/pipeline/cleaner.js';
import { DistilledOutputSchema } from '../src/types/schema.js';
import { dryRunDistillSession } from '../src/pipeline/distiller.js';
import { computeMerkleRoot, computeSimHash64, simHashHammingDistance } from '../src/pipeline/fingerprint.js';
import { redactText } from '../src/pipeline/redactor.js';
import { ExperienceVault } from '../src/storage/vault.js';

const FIXTURE_PATH = path.resolve('test/fixtures/claude-code-sample.jsonl');

test('Privacy Gate redacts API keys, DB URIs, private IPs, user paths, and custom terms', () => {
  const sample = [
    'OpenAI key sk-proj-1234567890abcdefghijklmnop',
    'Zhipu key 0123456789abcdef0123456789abcdef.AbCdEfGhIjKlMnOpQr',
    'DB postgres://admin:SuperSecret99@192.168.1.50:5432/acme',
    'Path C:\\Users\\Alice\\projects\\acme-importer\\data.zip',
    'Contact alice@acme.io or 13800138000 at AcmeSecretProject',
  ].join('\n');

  const { redactedText, report } = redactText(sample, {
    customTerms: ['AcmeSecretProject'],
    workspacePath: 'C:\\Users\\Alice\\projects\\acme-importer',
  });

  assert.equal(redactedText.includes('sk-proj-1234567890'), false);
  assert.equal(redactedText.includes('0123456789abcdef0123456789abcdef'), false);
  assert.equal(redactedText.includes('SuperSecret99'), false);
  assert.equal(redactedText.includes('192.168.1.50'), false);
  assert.equal(redactedText.includes('Alice'), false);
  assert.equal(redactedText.includes('alice@acme.io'), false);
  assert.equal(redactedText.includes('13800138000'), false);
  assert.equal(redactedText.includes('AcmeSecretProject'), false);
  assert.ok(redactedText.includes('<WORKSPACE_ROOT>'));
  assert.ok(report.summary.total_redactions >= 7);
});

test('End-to-end Claude Code parse -> clean -> redact -> dual-track pack -> search -> encrypted export', () => {
  const session = parseClaudeCodeFile(FIXTURE_PATH);
  assert.ok(session, 'Should parse Claude Code fixture JSONL');
  assert.equal(session.tool, 'claude_code');
  assert.equal(session.messages.length, 5);

  const prepared = prepareSessionForDistillation(session, {
    customRedactTerms: ['acme-importer'],
  });
  assert.ok(prepared.potentialCorrectionTurns.length >= 1, 'Should detect human correction signal');
  assert.ok(prepared.verificationSignals.length >= 1, 'Should detect verification evidence');
  assert.equal(prepared.redactedTranscript.includes('SuperSecret99'), false);
  assert.equal(prepared.redactedTranscript.includes('sk-proj-1234567890'), false);

  const estimate = buildCostEstimateItem(prepared, 'zhipu', 'glm-5.4');
  assert.equal(estimate.recommendedToDistill, true);
  assert.ok(estimate.estimatedInputTokens > 100);
  assert.ok(estimate.estimatedCostUsd > 0);

  const bundle = dryRunDistillSession(prepared);
  assert.ok(bundle.experienceMarkdown.includes('## 有效解法'));
  assert.ok(bundle.skillMarkdown.includes('---'));
  assert.ok(bundle.trajectory.correction_pairs.length >= 1);
  assert.ok(bundle.metadata.fingerprints.canonical_content_hash.startsWith('sha256:'));
  assert.ok(bundle.metadata.fingerprints.simhash64.startsWith('0x'));

  const tmpVaultDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mindpack-vault-'));
  const tmpExportDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mindpack-export-'));
  const tmpSkillsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mindpack-skills-'));

  try {
    const vault = new ExperienceVault(tmpVaultDir);
    const { unitDir } = vault.saveUnit(bundle);

    // Verify all 5 standard unit files + manifest.json exist
    for (const file of ['unit.json', 'experience.md', 'skill.md', 'trajectory.json', 'redaction_report.json']) {
      assert.ok(fs.existsSync(path.join(unitDir, file)), `Missing ${file}`);
    }
    assert.ok(fs.existsSync(path.join(tmpVaultDir, 'manifest.json')));

    // Search works for Chinese & English tokens
    const hits = vault.search('zipfile 乱码 PowerShell');
    assert.equal(hits.length, 1);
    assert.equal(hits[0].unit.unit_id, bundle.metadata.unit_id);

    // Review status update
    const updated = vault.updateUnit(bundle.metadata.unit_id, {
      review_status: 'approved',
      user_approved: true,
    });
    assert.equal(updated?.metadata.review_status, 'approved');

    // Skills export
    const exportedSkills = vault.exportSkillsDirectory(tmpSkillsDir, true);
    assert.equal(exportedSkills.length, 1);

    // Encrypted pack export
    const encRes = vault.exportShareablePack(tmpExportDir, {
      passphrase: 'test-passphrase-2026',
      onlyApproved: true,
    });
    assert.equal(encRes.exportedUnits, 1);
    assert.equal(encRes.encrypted, true);
    assert.ok(fs.existsSync(path.join(tmpExportDir, 'units', bundle.metadata.unit_id, 'payload.enc.json')));
  } finally {
    fs.rmSync(tmpVaultDir, { recursive: true, force: true });
    fs.rmSync(tmpExportDir, { recursive: true, force: true });
    fs.rmSync(tmpSkillsDir, { recursive: true, force: true });
  }
});

test('SimHash near-duplicate detection & Merkle root determinism', () => {
  const h1 = computeSimHash64('Windows PowerShell 5.1 Python zipfile 中文乱码 cp437 gbk flag_bits 0x800');
  const h2 = computeSimHash64('Windows PowerShell 5.1 Python zipfile 中文乱码 cp437 gbk flag_bits 0x800 解决方案');
  const h3 = computeSimHash64('Kubernetes ingress TLS certificate renewal cert-manager letsencrypt');

  const distNear = simHashHammingDistance(h1, h2);
  const distFar = simHashHammingDistance(h1, h3);
  assert.ok(distNear < distFar, `Expected near (${distNear}) < far (${distFar})`);

  const m1 = computeMerkleRoot(['sha256:aaa', 'sha256:bbb']);
  const m2 = computeMerkleRoot(['sha256:bbb', 'sha256:aaa']);
  assert.equal(m1, m2, 'Merkle root should be order-independent via canonical sorting');
});

test('LlmClient retries without response_format on empty content and emits diagnostic error when still empty', async () => {
  assert.equal(PROVIDER_PRESETS.zhipu_coding.baseUrl, 'https://open.bigmodel.cn/api/coding/paas/v4');
  assert.equal(PROVIDER_PRESETS.zhipu_coding.protocol, 'openai_compatible');

  let mode: 'retry_succeeds' | 'always_empty' = 'retry_succeeds';
  const seenResponseFormats: Array<unknown> = [];

  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as { response_format?: unknown };
      seenResponseFormats.push(body.response_format);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      if (mode === 'retry_succeeds' && !body.response_format) {
        res.end(
          JSON.stringify({
            choices: [
              {
                finish_reason: 'stop',
                message: { content: '{"ok":true}', reasoning_content: 'thought' },
              },
            ],
            usage: { prompt_tokens: 10, completion_tokens: 5 },
          }),
        );
      } else {
        res.end(
          JSON.stringify({
            choices: [
              {
                finish_reason: 'length',
                message: { content: '   ', reasoning_content: 'long reasoning chain...' },
              },
            ],
            usage: { prompt_tokens: 10, completion_tokens: 100 },
          }),
        );
      }
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');

  try {
    const client = new LlmClient({
      provider: 'deepseek',
      protocol: 'openai_compatible',
      baseUrl: `http://127.0.0.1:${addr.port}`,
      apiKey: 'test-key',
    });

    const okRes = await client.chat('deepseek-v4-pro', [{ role: 'user', content: 'hi' }], {
      jsonMode: true,
      maxTokens: 2048,
    });
    assert.equal(okRes.content, '{"ok":true}');
    assert.equal(seenResponseFormats.length, 2);
    assert.deepEqual(seenResponseFormats[0], { type: 'json_object' });
    assert.equal(seenResponseFormats[1], undefined);

    mode = 'always_empty';
    await assert.rejects(
      () =>
        client.chat('deepseek-v4-pro', [{ role: 'user', content: 'hi' }], {
          jsonMode: true,
          maxTokens: 2048,
        }),
      (err: Error) => {
        assert.match(err.message, /deepseek\/deepseek-v4-pro/);
        assert.match(err.message, /finish_reason=length/);
        assert.match(err.message, /reasoning_chars=23/);
        return true;
      },
    );
  } finally {
    server.close();
  }
});

test('DistilledOutputSchema gracefully normalizes LLM category/type/env/score variations', () => {
  const parsed = DistilledOutputSchema.parse({
    worth_keeping: true,
    type: 'debugging',
    title: 'Fix missing scope update',
    public_summary: 'Resolved missed file update in scope.',
    tags: 'typescript',
    env: { node: 22, os: null, shell: 'powershell' },
    confidence: 92,
    experience: {
      symptoms_or_context: 'ctx',
      dead_ends_to_avoid: 'single string dead end',
      root_cause_or_rationale: 'cause',
      solution_steps: 'steps',
      verification: 'tests passed',
    },
    skill: {
      name: 'scope-check',
      description: 'Check scope before finishing',
      triggers: ['scope'],
      rules_markdown: '1. Check all files',
    },
    pruned_trajectory: [{ step: '0', role: 'assistant', intent_or_action: 'edit', tool: null, summary: 'did edit' }],
    correction_pairs: [
      {
        pair_id: 'corr_01',
        turn_index_original: '5',
        category: 'scope_missing_update',
        context_summary: 'ctx',
        rejected_summary: 'missed file',
        human_critique: 'update all files in scope',
        chosen_summary: 'updated all files',
        value_score: 95,
      },
    ],
  });

  assert.equal(parsed.type, 'troubleshooting');
  assert.deepEqual(parsed.tags, ['typescript']);
  assert.deepEqual(parsed.env, { node: '22', shell: 'powershell' });
  assert.equal(parsed.confidence, 0.92);
  assert.equal(parsed.correction_pairs[0].category, 'ignored_constraint');
  assert.equal(parsed.correction_pairs[0].value_score, 0.95);
  assert.equal(parsed.pruned_trajectory[0].step, 1);
});

test('Claude Code pure tool_result rows are classified as tool and Share-Mode generalizes public IPs & business domains', () => {
  const tmpFile = path.join(os.tmpdir(), `cc-tool-role-${Date.now()}.jsonl`);
  fs.writeFileSync(
    tmpFile,
    [
      JSON.stringify({
        type: 'user',
        sessionId: 'tool-sep',
        message: { role: 'user', content: 'Please extract PDF text' },
      }),
      JSON.stringify({
        type: 'user',
        sessionId: 'tool-sep',
        message: {
          role: 'user',
          content: [{ type: 'tool_result', is_error: true, content: 'ModuleNotFoundError: No module named pypdf — wrong path, fixed?' }],
        },
      }),
      JSON.stringify({
        type: 'assistant',
        sessionId: 'tool-sep',
        message: { role: 'assistant', content: 'Installing pypdf now.' },
      }),
    ].join('\n'),
    'utf8',
  );

  try {
    const parsed = parseClaudeCodeFile(tmpFile);
    assert.ok(parsed);
    assert.equal(parsed.messages[0].role, 'user');
    assert.equal(parsed.messages[1].role, 'tool');
    const prepared = prepareSessionForDistillation(parsed);
    assert.equal(prepared.potentialCorrectionTurns.length, 0, 'Tool error must not count as human correction');
    assert.equal(
      prepared.verificationSignals.some((s) => s.type === 'user_confirmation'),
      false,
      'Tool output must not count as user confirmation',
    );
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }

  const shareText =
    'Prod proxy 112.48.155.27 loopback 127.0.0.1 test URL https://test-ai-toy.withufuture.com/admin and OSS https://github.com/chocolateJL/mindpack';
  const { redactedText } = redactText(shareText, { generalizeForSharing: true });
  assert.equal(redactedText.includes('112.48.155.27'), false);
  assert.equal(redactedText.includes('test-ai-toy.withufuture.com'), false);
  assert.ok(redactedText.includes('127.0.0.1'));
  assert.ok(redactedText.includes('https://github.com/chocolateJL/mindpack'));
});
