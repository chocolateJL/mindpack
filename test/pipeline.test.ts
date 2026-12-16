import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { parseClaudeCodeFile } from '../src/adapters/claude-code.js';
import { PROVIDER_PRESETS } from '../src/config/providers.js';
import { LlmClient } from '../src/llm/client.js';
import { toggleMcpForTool } from '../src/mcp/installer.js';
import { buildCostEstimateItem, prepareSessionForDistillation } from '../src/pipeline/cleaner.js';
import { dryRunDistillSession } from '../src/pipeline/distiller.js';
import { computeMerkleRoot, computeSimHash64, simHashHammingDistance } from '../src/pipeline/fingerprint.js';
import { redactText } from '../src/pipeline/redactor.js';
import { detectTopicClusters, synthesizeTopicHandbook } from '../src/pipeline/topic-synthesizer.js';
import { ExperienceVault } from '../src/storage/vault.js';
import { DistilledOutputSchema } from '../src/types/schema.js';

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

  // Regression guard: neither dry-run output nor verification signals may leak raw secrets
  const allOutputBlob = [
    bundle.experienceMarkdown,
    bundle.skillMarkdown,
    JSON.stringify(bundle.trajectory),
    JSON.stringify(prepared.verificationSignals),
  ].join('\n');
  for (const forbidden of ['sk-proj-1234567890', 'SuperSecret99', '192.168.1.50', 'C:\\Users\\Alice']) {
    assert.equal(allOutputBlob.includes(forbidden), false, `Leaked secret in distilled output: ${forbidden}`);
  }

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

test('Vault privacy flags, inline redaction, topic clustering/synthesis, and vault migration work end-to-end', async () => {
  const srcVaultDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mindpack-v22-src-'));
  const dstVaultDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mindpack-v22-dst-'));

  try {
    const vault = new ExperienceVault(srcVaultDir);
    const session = parseClaudeCodeFile(FIXTURE_PATH);
    assert.ok(session);
    const prepared = prepareSessionForDistillation(session);

    const b1 = dryRunDistillSession(prepared);
    b1.metadata.unit_id = 'exp_20261216_adp001';
    b1.metadata.title = 'Tencent Cloud ADP Nginx SSE proxy fix';
    b1.metadata.public_preview.tags = ['tencent-adp', 'nginx', 'sse'];
    b1.experienceMarkdown = '# ADP Fix\nEndpoint https://test-adp.corp-demo.io via proxy 112.48.155.27 for AcmeClient.';
    vault.saveUnit(b1);

    const b2 = dryRunDistillSession(prepared);
    b2.metadata.unit_id = 'exp_20261216_adp002';
    b2.metadata.title = 'Tencent Cloud ADP production deploy script';
    b2.metadata.public_preview.tags = ['tencent-adp', 'nginx', 'deploy'];
    b2.experienceMarkdown = '# ADP Deploy\nCheck CRLF and default password before launch.';
    vault.saveUnit(b2);

    // 1. Privacy flag inspection & inline redaction
    const flags = vault.inspectPrivacyFlags(b1, ['AcmeClient']);
    assert.ok(flags.some((f) => f.raw === '112.48.155.27'));
    assert.ok(flags.some((f) => f.raw === 'test-adp.corp-demo.io'));
    assert.ok(flags.some((f) => f.raw === 'AcmeClient'));

    const updated = vault.applyInlineRedaction(b1.metadata.unit_id, 'test-adp.corp-demo.io', '<BUSINESS_DOMAIN_1>');
    assert.ok(updated);
    assert.equal(updated.experienceMarkdown.includes('test-adp.corp-demo.io'), false);
    assert.ok(updated.experienceMarkdown.includes('<BUSINESS_DOMAIN_1>'));

    // 2. Topic clustering & offline handbook synthesis
    const clusters = detectTopicClusters(vault.listUnits());
    assert.equal(clusters.length, 1);
    assert.equal(clusters[0].unitIds.length, 2);

    const handbook = await synthesizeTopicHandbook([updated, b2], clusters[0].suggestedTitle);
    vault.saveTopicHandbook(handbook);
    assert.equal(vault.listTopicHandbooks().length, 1);
    assert.ok(handbook.handbook_markdown.includes('ADP'));

    // 3. Vault directory migration
    const mig = vault.migrateVaultTo(dstVaultDir);
    assert.equal(mig.movedUnits, 2);
    assert.equal(mig.movedTopics, 1);
    const dstVault = new ExperienceVault(dstVaultDir);
    assert.equal(dstVault.listUnits().length, 2);
    assert.equal(dstVault.listTopicHandbooks().length, 1);
  } finally {
    fs.rmSync(srcVaultDir, { recursive: true, force: true });
    fs.rmSync(dstVaultDir, { recursive: true, force: true });
  }
});

test('MCP auto-installer safely merges and removes mindpack in JSON & TOML configs with backup', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mindpack-mcp-cfg-'));
  try {
    const jsonCfg = path.join(tmpDir, 'mcp.json');
    fs.writeFileSync(jsonCfg, JSON.stringify({ mcpServers: { existing: { command: 'echo' } } }, null, 2), 'utf8');
    const enableRes = toggleMcpForTool('cursor', true, 'E:/Antigravity_Project/mindpack/dist/cli.js', jsonCfg);
    assert.equal(enableRes.enabled, true);
    assert.ok(enableRes.backupPath && fs.existsSync(enableRes.backupPath));
    const afterEnable = JSON.parse(fs.readFileSync(jsonCfg, 'utf8')) as { mcpServers: Record<string, unknown> };
    assert.ok('existing' in afterEnable.mcpServers);
    assert.ok('mindpack' in afterEnable.mcpServers);

    toggleMcpForTool('cursor', false, 'E:/Antigravity_Project/mindpack/dist/cli.js', jsonCfg);
    const afterDisable = JSON.parse(fs.readFileSync(jsonCfg, 'utf8')) as { mcpServers: Record<string, unknown> };
    assert.ok('existing' in afterDisable.mcpServers);
    assert.equal('mindpack' in afterDisable.mcpServers, false);

    const tomlCfg = path.join(tmpDir, 'config.toml');
    fs.writeFileSync(tomlCfg, 'model = "gpt-5"\n', 'utf8');
    toggleMcpForTool('codex', true, 'E:/Antigravity_Project/mindpack/dist/cli.js', tomlCfg);
    assert.match(fs.readFileSync(tomlCfg, 'utf8'), /\[mcp_servers\.mindpack\]/);
    toggleMcpForTool('codex', false, 'E:/Antigravity_Project/mindpack/dist/cli.js', tomlCfg);
    assert.doesNotMatch(fs.readFileSync(tomlCfg, 'utf8'), /\[mcp_servers\.mindpack\]/);
    assert.match(fs.readFileSync(tomlCfg, 'utf8'), /model = "gpt-5"/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
