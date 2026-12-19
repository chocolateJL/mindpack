import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverLocalSources, scanPathForSessions } from '../adapters/index.js';
import { matchGitCommitsForSession, readRecentGitCommits } from '../adapters/git-correlator.js';
import {
  PROVIDER_PRESETS,
  loadConfig,
  maskApiKey,
  resolveApiKey,
  saveConfig,
  saveProviderApiKey,
} from '../config/providers.js';
import { LlmClient } from '../llm/client.js';
import {
  detectMcpTools,
  readRecentMcpUsage,
  toggleMcpForTool,
  type McpToolStatus,
} from '../mcp/installer.js';
import { buildCostEstimateItem, prepareSessionForDistillation } from '../pipeline/cleaner.js';
import { distillSessionWithLlm, dryRunDistillSession } from '../pipeline/distiller.js';
import { detectTopicClusters, synthesizeTopicHandbook } from '../pipeline/topic-synthesizer.js';
import { ExperienceVault } from '../storage/vault.js';
import type {
  PrivacyLevel,
  ProviderId,
  RawSession,
  ReviewStatus,
  UserLlmConfig,
} from '../types/schema.js';
import { renderWebUiHtml } from './ui.js';

interface DistillJob {
  id: string;
  status: 'running' | 'completed' | 'cancelled' | 'failed';
  total: number;
  processed: number;
  created: string[];
  skipped: Array<{ sessionId: string; reason: string }>;
  failed: Array<{ sessionId: string; error: string }>;
  totalCostUsd: number;
  logs: string[];
  cancelRequested: boolean;
  startedAt: string;
  finishedAt?: string;
}

const jobs = new Map<string, DistillJob>();
const sessionCache = new Map<string, RawSession>();

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) return resolve({});
      try {
        resolve(JSON.parse(text) as Record<string, unknown>);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function appendJobLog(job: DistillJob, line: string): void {
  const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
  job.logs.push(`[${ts}] ${line}`);
  if (job.logs.length > 200) job.logs.shift();
}

function openDirectoryInOs(dirPath: string): void {
  const resolved = path.resolve(dirPath);
  if (!fs.existsSync(resolved)) {
    fs.mkdirSync(resolved, { recursive: true });
  }
  if (process.platform === 'win32') {
    spawn('explorer.exe', [resolved], { detached: true, stdio: 'ignore' }).unref();
  } else if (process.platform === 'darwin') {
    spawn('open', [resolved], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [resolved], { detached: true, stdio: 'ignore' }).unref();
  }
}

function listAvailableDrivesOrDirs(targetDir?: string): {
  currentPath: string;
  parentPath: string | null;
  entries: Array<{ name: string; fullPath: string }>;
} {
  if (!targetDir) {
    if (process.platform === 'win32') {
      const drives: Array<{ name: string; fullPath: string }> = [];
      for (const letter of 'CDEFGHIJKLMNOPQRSTUVWXYZ') {
        const p = `${letter}:\\`;
        if (fs.existsSync(p)) drives.push({ name: p, fullPath: p });
      }
      return { currentPath: '', parentPath: null, entries: drives };
    }
    targetDir = os.homedir();
  }

  const resolved = path.resolve(targetDir);
  const parent = path.dirname(resolved);
  const parentPath = parent === resolved ? (process.platform === 'win32' ? '' : null) : parent;
  const entries: Array<{ name: string; fullPath: string }> = [];

  if (fs.existsSync(resolved)) {
    try {
      for (const d of fs.readdirSync(resolved, { withFileTypes: true })) {
        if (!d.isDirectory()) continue;
        if (d.name.startsWith('$') || d.name === 'System Volume Information') continue;
        entries.push({ name: d.name, fullPath: path.join(resolved, d.name) });
      }
    } catch {
      // Permission denied on system directory
    }
  }

  entries.sort((a, b) => a.name.localeCompare(b.name));
  return { currentPath: resolved, parentPath, entries: entries.slice(0, 120) };
}

function cacheSessions(sessions: RawSession[]): void {
  for (const s of sessions) {
    sessionCache.set(s.id, s);
  }
}

function buildRawTranscriptForPreview(session: RawSession): string {
  return session.messages
    .filter((m) => m.role !== 'system')
    .slice(0, 60)
    .map((m) => `[Turn ${m.index} · ${m.role}]\n${m.content.slice(0, 1200)}`)
    .join('\n\n');
}

export function startWebServer(port = 4789): http.Server {
  const thisDir = path.dirname(fileURLToPath(import.meta.url));
  const mcpEntryPath = path.resolve(thisDir, '..', 'cli.js');

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);
    const method = req.method ?? 'GET';

    try {
      if (method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderWebUiHtml());
        return;
      }

      if (method === 'GET' && url.pathname === '/favicon.ico') {
        const icoPath = path.resolve(thisDir, '..', '..', 'public', 'favicon.ico');
        if (fs.existsSync(icoPath)) {
          res.writeHead(200, { 'Content-Type': 'image/x-icon', 'Cache-Control': 'public, max-age=86400' });
          res.end(fs.readFileSync(icoPath));
        } else {
          res.writeHead(204);
          res.end();
        }
        return;
      }

      // ===== CONFIG & LLM KEY =====
      if (method === 'GET' && url.pathname === '/api/config') {
        const config = loadConfig();
        const key = resolveApiKey(config.provider);
        const vault = new ExperienceVault(config.vaultDir);
        const units = vault.listUnits();
        return sendJson(res, 200, {
          config,
          maskedKey: maskApiKey(key),
          hasApiKey: Boolean(key) || config.provider === 'ollama',
          vaultUnitsCount: units.length,
          presets: PROVIDER_PRESETS,
          mcpEntryPath,
        });
      }

      if (method === 'POST' && url.pathname === '/api/config') {
        const body = await readJsonBody(req);
        const current = loadConfig();
        const provider = String(body.provider ?? current.provider) as ProviderId;
        const switchedProvider = provider !== current.provider;
        const preset = PROVIDER_PRESETS[provider];
        const nextConfig: UserLlmConfig = {
          provider,
          protocol: preset?.protocol ?? current.protocol,
          baseUrl: String(body.baseUrl ?? (switchedProvider && preset ? preset.baseUrl : current.baseUrl)),
          fastModel: String(body.fastModel ?? (switchedProvider && preset ? preset.defaultFastModel : current.fastModel)),
          smartModel: String(body.smartModel ?? (switchedProvider && preset ? preset.defaultSmartModel : current.smartModel)),
          maxBudgetUsd: Number(body.maxBudgetUsd ?? current.maxBudgetUsd) || 2.0,
          customRedactTerms: Array.isArray(body.customRedactTerms)
            ? body.customRedactTerms.map(String)
            : current.customRedactTerms,
          vaultDir: String(body.vaultDir ?? current.vaultDir),
        };
        saveConfig(nextConfig);
        if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
          saveProviderApiKey(provider, body.apiKey.trim());
        }
        return sendJson(res, 200, {
          ok: true,
          config: nextConfig,
          maskedKey: maskApiKey(resolveApiKey(provider)),
          hasApiKey: Boolean(resolveApiKey(provider)) || provider === 'ollama',
        });
      }

      if (method === 'POST' && url.pathname === '/api/test-connection') {
        const body = await readJsonBody(req);
        const config = loadConfig();
        const provider = String(body.provider ?? config.provider) as ProviderId;
        const apiKey =
          typeof body.apiKey === 'string' && body.apiKey.trim()
            ? body.apiKey.trim()
            : resolveApiKey(provider);
        const client = new LlmClient({
          provider,
          protocol: PROVIDER_PRESETS[provider]?.protocol ?? 'openai_compatible',
          baseUrl: String(body.baseUrl ?? config.baseUrl),
          apiKey,
        });
        const result = await client.testConnection(String(body.model ?? config.smartModel));
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && url.pathname === '/api/models') {
        const body = await readJsonBody(req);
        const config = loadConfig();
        const provider = String(body.provider ?? config.provider) as ProviderId;
        const apiKey =
          typeof body.apiKey === 'string' && body.apiKey.trim()
            ? body.apiKey.trim()
            : resolveApiKey(provider);
        const client = new LlmClient({
          provider,
          protocol: PROVIDER_PRESETS[provider]?.protocol ?? 'openai_compatible',
          baseUrl: String(body.baseUrl ?? config.baseUrl),
          apiKey,
        });
        const models = await client.listModels();
        return sendJson(res, 200, { models });
      }

      // ===== ZERO-KEY ONBOARDING CHECKUP & RAW/REDACTED PREVIEW =====
      if (method === 'GET' && url.pathname === '/api/onboarding/checkup') {
        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);
        const discovered = discoverLocalSources();

        const byTool: Record<string, number> = {};
        let totalSessions = 0;
        let undistilledSessions = 0;
        let totalCorrectionSignals = 0;
        let totalRedactions = 0;
        const candidates: Array<{
          sessionId: string;
          tool: string;
          sourcePath: string;
          title: string;
          originalTurns: number;
          correctionSignals: number;
          redactionsCount: number;
          estimatedCostUsd: number;
          alreadyDistilled: boolean;
          score: number;
        }> = [];

        for (const src of discovered) {
          let sessions: RawSession[] = [];
          try {
            sessions = scanPathForSessions(src.path, src.tool);
          } catch {
            continue;
          }
          cacheSessions(sessions);
          byTool[src.tool] = (byTool[src.tool] ?? 0) + sessions.length;
          totalSessions += sessions.length;

          for (const s of sessions) {
            const prepared = prepareSessionForDistillation(s, {
              customRedactTerms: config.customRedactTerms,
            });
            const est = buildCostEstimateItem(prepared, config.provider, config.smartModel);
            const already = vault.hasProcessedSourceFileHash(s.sourceFileHash);
            if (!already && est.recommendedToDistill) undistilledSessions += 1;
            totalCorrectionSignals += prepared.potentialCorrectionTurns.length;
            totalRedactions += prepared.redactionReport.summary.total_redactions;

            const valueScore =
              prepared.potentialCorrectionTurns.length * 4 +
              prepared.verificationSignals.length * 3 +
              Math.min(5, Math.floor(s.messages.length / 10));

            candidates.push({
              sessionId: s.id,
              tool: s.tool,
              sourcePath: s.sourcePath,
              title: est.title,
              originalTurns: s.messages.length,
              correctionSignals: prepared.potentialCorrectionTurns.length,
              redactionsCount: prepared.redactionReport.summary.total_redactions,
              estimatedCostUsd: est.estimatedCostUsd,
              alreadyDistilled: already,
              score: valueScore,
            });
          }
        }

        const topRecommended = candidates
          .filter((c) => !c.alreadyDistilled)
          .sort((a, b) => b.score - a.score)
          .slice(0, 6);

        return sendJson(res, 200, {
          discoveredSources: discovered,
          totalSessions,
          undistilledSessions,
          byTool,
          totalCorrectionSignals,
          totalRedactions,
          topRecommended,
          allSamples: candidates.slice(0, 30),
        });
      }

      if (method === 'POST' && url.pathname === '/api/preview-raw') {
        const body = await readJsonBody(req);
        const sessionId = typeof body.sessionId === 'string' ? body.sessionId : '';
        const targetPath = typeof body.targetPath === 'string' ? body.targetPath.trim() : '';

        let session = sessionId ? sessionCache.get(sessionId) : undefined;
        if (!session && targetPath) {
          const scanned = scanPathForSessions(targetPath);
          cacheSessions(scanned);
          session = sessionId ? scanned.find((s) => s.id === sessionId) : scanned[0];
        }
        if (!session) {
          return sendJson(res, 404, { error: 'Session not found. Please scan first.' });
        }

        const config = loadConfig();
        const prepared = prepareSessionForDistillation(session, {
          customRedactTerms: config.customRedactTerms,
        });
        const est = buildCostEstimateItem(prepared, config.provider, config.smartModel);

        return sendJson(res, 200, {
          sessionId: session.id,
          tool: session.tool,
          sourcePath: session.sourcePath,
          title: prepared.session.title,
          originalTurns: session.messages.length,
          cleanedTurns: prepared.cleanedTurns.length,
          potentialCorrections: prepared.potentialCorrectionTurns.length,
          verificationSignals: prepared.verificationSignals,
          estimatedInputTokens: est.estimatedInputTokens,
          estimatedCostUsd: est.estimatedCostUsd,
          rawTranscript: buildRawTranscriptForPreview(session),
          redactedTranscript: prepared.redactedTranscript,
          redactionReport: prepared.redactionReport,
        });
      }

      // ===== DISCOVER & SCAN =====
      if (method === 'GET' && url.pathname === '/api/discover') {
        return sendJson(res, 200, { sources: discoverLocalSources() });
      }

      if (method === 'POST' && url.pathname === '/api/scan') {
        const body = await readJsonBody(req);
        const targetPath = String(body.targetPath ?? '').trim();
        if (!targetPath) return sendJson(res, 400, { error: 'targetPath is required' });
        const gitRepo = typeof body.gitRepo === 'string' && body.gitRepo.trim() ? body.gitRepo.trim() : undefined;

        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);
        const commits = gitRepo ? readRecentGitCommits(gitRepo) : [];
        const sessions = scanPathForSessions(targetPath);
        cacheSessions(sessions);

        const items = sessions.map((s) => {
          const matched = matchGitCommitsForSession(s, commits);
          const prepared = prepareSessionForDistillation(s, {
            customRedactTerms: config.customRedactTerms,
            gitCommits: matched,
          });
          const item = buildCostEstimateItem(prepared, config.provider, config.smartModel);
          item.alreadyDistilled = vault.hasProcessedSourceFileHash(s.sourceFileHash);
          return item;
        });
        return sendJson(res, 200, { items });
      }

      // ===== ASYNC CONCURRENT DISTILLATION JOBS =====
      if (method === 'POST' && url.pathname === '/api/distill/start') {
        const body = await readJsonBody(req);
        const targetPath = typeof body.targetPath === 'string' ? body.targetPath.trim() : '';
        const gitRepo = typeof body.gitRepo === 'string' && body.gitRepo.trim() ? body.gitRepo.trim() : undefined;
        const selectedIds = Array.isArray(body.sessionIds) ? body.sessionIds.map(String) : [];
        const selectedSet = new Set(selectedIds);
        const dryRun = Boolean(body.dryRun);
        const skipExisting = body.skipExisting !== false;
        const concurrency = Math.max(1, Math.min(5, Number(body.concurrency ?? 3) || 3));

        const config = loadConfig();
        const apiKey = resolveApiKey(config.provider);
        const vault = new ExperienceVault(config.vaultDir);
        const commits = gitRepo ? readRecentGitCommits(gitRepo) : [];

        let sessions: RawSession[] = [];
        if (targetPath) {
          const scanned = scanPathForSessions(targetPath);
          cacheSessions(scanned);
          sessions = scanned.filter((s) => selectedSet.size === 0 || selectedSet.has(s.id));
        } else if (selectedIds.length > 0) {
          sessions = selectedIds
            .map((id) => sessionCache.get(id))
            .filter((s): s is RawSession => Boolean(s));
        } else {
          return sendJson(res, 400, { error: 'Either targetPath or sessionIds is required' });
        }

        const jobId = `job_${crypto.randomBytes(6).toString('hex')}`;
        const job: DistillJob = {
          id: jobId,
          status: 'running',
          total: sessions.length,
          processed: 0,
          created: [],
          skipped: [],
          failed: [],
          totalCostUsd: 0,
          logs: [],
          cancelRequested: false,
          startedAt: new Date().toISOString(),
        };
        jobs.set(jobId, job);
        appendJobLog(
          job,
          `启动任务：共 ${sessions.length} 个会话，模式=${dryRun ? 'Dry-Run' : `${config.provider}/${config.smartModel}`}，并发=${concurrency}`,
        );

        let cursor = 0;
        const runWorker = async () => {
          while (cursor < sessions.length) {
            if (job.cancelRequested) return;
            const idx = cursor++;
            const s = sessions[idx];
            if (!s) return;

            if (skipExisting && vault.hasProcessedSourceFileHash(s.sourceFileHash)) {
              job.skipped.push({ sessionId: s.id, reason: '已提炼（增量跳过）' });
              job.processed += 1;
              appendJobLog(job, `↷ 跳过已提炼：${s.title || s.id}`);
              continue;
            }

            if (!dryRun && job.totalCostUsd >= config.maxBudgetUsd) {
              job.skipped.push({ sessionId: s.id, reason: `已达预算上限 ($${config.maxBudgetUsd})` });
              job.processed += 1;
              appendJobLog(job, `⛔ 达到预算上限，跳过：${s.title || s.id}`);
              continue;
            }

            const matched = matchGitCommitsForSession(s, commits);
            const prepared = prepareSessionForDistillation(s, {
              customRedactTerms: config.customRedactTerms,
              gitCommits: matched,
            });

            try {
              if (dryRun) {
                const bundle = dryRunDistillSession(prepared);
                vault.saveUnit(bundle);
                job.created.push(bundle.metadata.unit_id);
                appendJobLog(job, `✅ [DryRun] 入库 ${bundle.metadata.unit_id} — ${bundle.metadata.title}`);
              } else {
                const out = await distillSessionWithLlm(prepared, config, apiKey);
                job.totalCostUsd += out.costUsd;
                if (out.skipped || !out.bundle) {
                  job.skipped.push({ sessionId: s.id, reason: out.skipReason || 'Skipped' });
                  appendJobLog(job, `↷ 过滤跳过 ${s.id}：${out.skipReason || '无有效经验'}`);
                } else {
                  vault.saveUnit(out.bundle);
                  job.created.push(out.bundle.metadata.unit_id);
                  appendJobLog(
                    job,
                    `✅ 入库 ${out.bundle.metadata.unit_id}（避坑红线 ${out.bundle.trajectory.correction_pairs.length} 条，$${out.costUsd.toFixed(4)}）— ${out.bundle.metadata.title}`,
                  );
                }
              }
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err);
              job.failed.push({ sessionId: s.id, error: msg });
              appendJobLog(job, `❌ 失败 ${s.id}：${msg.slice(0, 180)}`);
            } finally {
              job.processed += 1;
            }
          }
        };

        void Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, sessions.length)) }, () => runWorker()))
          .then(() => {
            job.status = job.cancelRequested ? 'cancelled' : 'completed';
            job.finishedAt = new Date().toISOString();
            appendJobLog(
              job,
              `🏁 任务结束（${job.status}）：入库 ${job.created.length}，跳过 ${job.skipped.length}，失败 ${job.failed.length}，总计估算 $${job.totalCostUsd.toFixed(5)}`,
            );
          })
          .catch((err) => {
            job.status = 'failed';
            job.finishedAt = new Date().toISOString();
            appendJobLog(job, `💥 任务异常终止：${err instanceof Error ? err.message : String(err)}`);
          });

        return sendJson(res, 200, { jobId, total: sessions.length });
      }

      if (method === 'GET' && url.pathname.startsWith('/api/distill/jobs/')) {
        const jobId = decodeURIComponent(url.pathname.replace('/api/distill/jobs/', ''));
        const job = jobs.get(jobId);
        if (!job) return sendJson(res, 404, { error: 'Job not found' });
        return sendJson(res, 200, job);
      }

      if (method === 'POST' && url.pathname.startsWith('/api/distill/jobs/') && url.pathname.endsWith('/cancel')) {
        const jobId = decodeURIComponent(
          url.pathname.replace('/api/distill/jobs/', '').replace(/\/cancel$/, ''),
        );
        const job = jobs.get(jobId);
        if (!job) return sendJson(res, 404, { error: 'Job not found' });
        job.cancelRequested = true;
        appendJobLog(job, '⏹ 已收到中止指令，正在安全结束当前并发槽位...');
        return sendJson(res, 200, { ok: true, status: job.status });
      }

      // ===== INBOX TRIAGE & INLINE REDACTION =====
      if (method === 'GET' && url.pathname === '/api/inbox') {
        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);
        const allUnits = vault.listUnits();
        const pendingUnits = allUnits.filter((u) => u.review_status === 'pending');

        const safePending: Array<{ unit: (typeof allUnits)[number] }> = [];
        const flaggedPending: Array<{
          unit: (typeof allUnits)[number];
          flags: ReturnType<ExperienceVault['inspectPrivacyFlags']>;
          bundle: NonNullable<ReturnType<ExperienceVault['getUnitBundle']>>;
        }> = [];

        for (const u of pendingUnits) {
          const bundle = vault.getUnitBundle(u.unit_id);
          if (!bundle) continue;
          const flags = vault.inspectPrivacyFlags(bundle, config.customRedactTerms);
          if (flags.length > 0) {
            flaggedPending.push({ unit: u, flags, bundle });
          } else {
            safePending.push({ unit: u });
          }
        }

        const existingTopics = vault.listTopicHandbooks();
        const topicSuggestions = detectTopicClusters(allUnits);

        return sendJson(res, 200, {
          totalUnits: allUnits.length,
          pendingCount: pendingUnits.length,
          safePending,
          flaggedPending,
          topicSuggestions,
          existingTopicsCount: existingTopics.length,
        });
      }

      if (method === 'POST' && url.pathname === '/api/inbox/batch-approve') {
        const body = await readJsonBody(req);
        const unitIds = Array.isArray(body.unitIds) ? body.unitIds.map(String) : [];
        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);

        let approved = 0;
        const targets =
          unitIds.length > 0
            ? unitIds
            : vault
                .listUnits()
                .filter((u) => {
                  if (u.review_status !== 'pending') return false;
                  const b = vault.getUnitBundle(u.unit_id);
                  return b ? vault.inspectPrivacyFlags(b, config.customRedactTerms).length === 0 : false;
                })
                .map((u) => u.unit_id);

        for (const id of targets) {
          const resUp = vault.updateUnit(id, { review_status: 'approved', user_approved: true });
          if (resUp) approved += 1;
        }
        return sendJson(res, 200, { ok: true, approved });
      }

      if (method === 'POST' && url.pathname.startsWith('/api/inbox/') && url.pathname.endsWith('/redact-term')) {
        const unitId = decodeURIComponent(
          url.pathname.replace('/api/inbox/', '').replace(/\/redact-term$/, ''),
        );
        const body = await readJsonBody(req);
        const rawTerm = String(body.rawTerm ?? '').trim();
        const placeholder = String(body.placeholder ?? '<REDACTED_CUSTOM>').trim();
        const addToGlobalTerms = Boolean(body.addToGlobalTerms);
        if (!rawTerm) return sendJson(res, 400, { error: 'rawTerm is required' });

        const config = loadConfig();
        if (addToGlobalTerms && !config.customRedactTerms.includes(rawTerm)) {
          config.customRedactTerms = [...config.customRedactTerms, rawTerm];
          saveConfig(config);
        }

        const vault = new ExperienceVault(config.vaultDir);
        const updated = vault.applyInlineRedaction(unitId, rawTerm, placeholder);
        if (!updated) return sendJson(res, 404, { error: 'Unit not found' });
        const remainingFlags = vault.inspectPrivacyFlags(updated, config.customRedactTerms);
        return sendJson(res, 200, { ok: true, bundle: updated, remainingFlags });
      }

      // ===== TOPICS SYNTHESIS =====
      if (method === 'GET' && url.pathname === '/api/topics') {
        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);
        const units = vault.listUnits();
        return sendJson(res, 200, {
          handbooks: vault.listTopicHandbooks(),
          suggestions: detectTopicClusters(units),
        });
      }

      if (method === 'POST' && url.pathname === '/api/topics/synthesize') {
        const body = await readJsonBody(req);
        const unitIds = Array.isArray(body.unitIds) ? body.unitIds.map(String) : [];
        const title = String(body.title ?? '').trim() || '专题实战手册';
        const useLlm = body.useLlm !== false;

        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);
        const bundles = unitIds
          .map((id) => vault.getUnitBundle(id))
          .filter((b): b is NonNullable<typeof b> => Boolean(b));
        if (bundles.length === 0) {
          return sendJson(res, 400, { error: 'No valid units selected for topic synthesis' });
        }

        const apiKey = useLlm ? resolveApiKey(config.provider) : undefined;
        const handbook = await synthesizeTopicHandbook(
          bundles,
          title,
          useLlm ? config : undefined,
          apiKey,
        );
        const dir = vault.saveTopicHandbook(handbook);
        return sendJson(res, 200, { ok: true, handbook, dir });
      }

      // ===== VAULT & 5-FILE INSPECTOR & MIGRATION =====
      if (method === 'GET' && url.pathname === '/api/vault') {
        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);
        const q = url.searchParams.get('q')?.trim() ?? '';
        const units = q ? vault.search(q, { limit: 100 }).map((r) => r.unit) : vault.listUnits();
        const manifest = vault.rebuildManifest();
        return sendJson(res, 200, { units, manifest, vaultDir: config.vaultDir });
      }

      if (method === 'POST' && url.pathname === '/api/vault/migrate') {
        const body = await readJsonBody(req);
        const newVaultDir = String(body.newVaultDir ?? '').trim();
        const migrateExisting = body.migrateExisting !== false;
        if (!newVaultDir) return sendJson(res, 400, { error: 'newVaultDir is required' });

        const config = loadConfig();
        const oldVault = new ExperienceVault(config.vaultDir);
        let migration = { movedUnits: 0, movedTopics: 0, targetDir: path.resolve(newVaultDir) };
        if (migrateExisting) {
          migration = oldVault.migrateVaultTo(newVaultDir);
        } else {
          fs.mkdirSync(path.resolve(newVaultDir), { recursive: true });
        }
        config.vaultDir = path.resolve(newVaultDir);
        saveConfig(config);
        return sendJson(res, 200, { ok: true, config, migration });
      }

      if (method === 'GET' && url.pathname.startsWith('/api/vault/') && url.pathname.endsWith('/files')) {
        const unitId = decodeURIComponent(
          url.pathname.replace('/api/vault/', '').replace(/\/files$/, ''),
        );
        const config = loadConfig();
        const unitDir = path.join(config.vaultDir, 'units', unitId);
        if (!fs.existsSync(unitDir)) return sendJson(res, 404, { error: 'Unit directory not found' });

        const fileNames = ['experience.md', 'skill.md', 'trajectory.json', 'unit.json', 'redaction_report.json'];
        const files: Record<string, string> = {};
        for (const fn of fileNames) {
          const fp = path.join(unitDir, fn);
          if (fs.existsSync(fp)) files[fn] = fs.readFileSync(fp, 'utf8');
        }
        return sendJson(res, 200, { unitDir, files });
      }

      if (url.pathname.startsWith('/api/vault/')) {
        const unitId = decodeURIComponent(url.pathname.replace('/api/vault/', ''));
        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);

        if (method === 'GET') {
          const bundle = vault.getUnitBundle(unitId);
          if (!bundle) return sendJson(res, 404, { error: 'Unit not found' });
          const flags = vault.inspectPrivacyFlags(bundle, config.customRedactTerms);
          return sendJson(res, 200, { ...bundle, flags });
        }

        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const updated = vault.updateUnit(unitId, {
            review_status: body.review_status as ReviewStatus | undefined,
            privacy_level: body.privacy_level as PrivacyLevel | undefined,
            user_approved: typeof body.user_approved === 'boolean' ? body.user_approved : undefined,
            experienceMarkdown: typeof body.experienceMarkdown === 'string' ? body.experienceMarkdown : undefined,
            skillMarkdown: typeof body.skillMarkdown === 'string' ? body.skillMarkdown : undefined,
          });
          if (!updated) return sendJson(res, 404, { error: 'Unit not found' });
          return sendJson(res, 200, updated);
        }

        if (method === 'DELETE') {
          const ok = vault.deleteUnit(unitId);
          return sendJson(res, ok ? 200 : 404, { ok });
        }
      }

      // ===== MCP ONE-CLICK AUTO-INSTALLER & USAGE FEEDBACK =====
      if (method === 'GET' && url.pathname === '/api/mcp/tools') {
        return sendJson(res, 200, {
          tools: detectMcpTools(),
          usage: readRecentMcpUsage(7, 25),
          mcpEntryPath,
        });
      }

      if (method === 'POST' && url.pathname === '/api/mcp/toggle') {
        const body = await readJsonBody(req);
        const toolId = String(body.toolId ?? '') as McpToolStatus['id'];
        const enable = Boolean(body.enable);
        const result = toggleMcpForTool(toolId, enable, mcpEntryPath);
        return sendJson(res, 200, result);
      }

      // ===== LOCAL FILESYSTEM DIRECTORY BROWSER & OPEN EXPLORER =====
      if (method === 'GET' && url.pathname === '/api/fs/dirs') {
        const dirParam = url.searchParams.get('path') ?? undefined;
        return sendJson(res, 200, listAvailableDrivesOrDirs(dirParam || undefined));
      }

      if (method === 'POST' && url.pathname === '/api/fs/open') {
        const body = await readJsonBody(req);
        const dirPath = String(body.path ?? '').trim();
        if (!dirPath) return sendJson(res, 400, { error: 'path is required' });
        openDirectoryInOs(dirPath);
        return sendJson(res, 200, { ok: true, opened: path.resolve(dirPath) });
      }

      // ===== EXPORT =====
      if (method === 'POST' && url.pathname === '/api/export') {
        const body = await readJsonBody(req);
        const outDir = String(body.outDir ?? '').trim();
        if (!outDir) return sendJson(res, 400, { error: 'outDir is required' });
        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);
        const onlyApproved = Boolean(body.onlyApproved);
        const generalizeForSharing = body.generalizeForSharing !== false;

        if (body.skillsOnly) {
          const exportedFiles = vault.exportSkillsDirectory(outDir, onlyApproved);
          return sendJson(res, 200, { exportedFiles });
        }

        const resExport = vault.exportShareablePack(outDir, {
          passphrase: typeof body.passphrase === 'string' && body.passphrase ? body.passphrase : undefined,
          onlyApproved,
          generalizeForSharing,
          customTerms: config.customRedactTerms,
        });
        return sendJson(res, 200, {
          exportedUnits: resExport.exportedUnits,
          encrypted: resExport.encrypted,
          generalized: resExport.generalized,
          merkleRoot: resExport.manifest.integrity.pack_merkle_root,
        });
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
    }
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`\nMindPack Local Web UI running at http://127.0.0.1:${port}\n`);
  });

  return server;
}
