import crypto from 'node:crypto';
import http from 'node:http';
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
import { buildCostEstimateItem, prepareSessionForDistillation } from '../pipeline/cleaner.js';
import { distillSessionWithLlm, dryRunDistillSession } from '../pipeline/distiller.js';
import { ExperienceVault } from '../storage/vault.js';
import type { PrivacyLevel, ProviderId, ReviewStatus, UserLlmConfig } from '../types/schema.js';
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

      if (method === 'GET' && url.pathname === '/api/config') {
        const config = loadConfig();
        const key = resolveApiKey(config.provider);
        return sendJson(res, 200, {
          config,
          maskedKey: maskApiKey(key),
          presets: PROVIDER_PRESETS,
          mcpEntryPath,
        });
      }

      if (method === 'POST' && url.pathname === '/api/config') {
        const body = await readJsonBody(req);
        const current = loadConfig();
        const provider = String(body.provider ?? current.provider) as ProviderId;
        const nextConfig: UserLlmConfig = {
          provider,
          protocol: PROVIDER_PRESETS[provider]?.protocol ?? current.protocol,
          baseUrl: String(body.baseUrl ?? current.baseUrl),
          fastModel: String(body.fastModel ?? current.fastModel),
          smartModel: String(body.smartModel ?? current.smartModel),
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

      // Async distillation job with live progress, incremental skip, cancellation & controlled concurrency
      if (method === 'POST' && url.pathname === '/api/distill/start') {
        const body = await readJsonBody(req);
        const targetPath = String(body.targetPath ?? '').trim();
        if (!targetPath) return sendJson(res, 400, { error: 'targetPath is required' });
        const gitRepo = typeof body.gitRepo === 'string' && body.gitRepo.trim() ? body.gitRepo.trim() : undefined;
        const selectedIds = new Set(Array.isArray(body.sessionIds) ? body.sessionIds.map(String) : []);
        const dryRun = Boolean(body.dryRun);
        const skipExisting = body.skipExisting !== false;
        const concurrency = Math.max(1, Math.min(5, Number(body.concurrency ?? 3) || 3));

        const config = loadConfig();
        const apiKey = resolveApiKey(config.provider);
        const vault = new ExperienceVault(config.vaultDir);
        const commits = gitRepo ? readRecentGitCommits(gitRepo) : [];
        const sessions = scanPathForSessions(targetPath).filter(
          (s) => selectedIds.size === 0 || selectedIds.has(s.id),
        );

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

        // Run worker pool in background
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
                    `✅ 入库 ${out.bundle.metadata.unit_id}（纠偏对 ${out.bundle.trajectory.correction_pairs.length} 条，$${out.costUsd.toFixed(4)}）— ${out.bundle.metadata.title}`,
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

      // Synchronous compatibility endpoint
      if (method === 'POST' && url.pathname === '/api/distill') {
        const body = await readJsonBody(req);
        const targetPath = String(body.targetPath ?? '').trim();
        const gitRepo = typeof body.gitRepo === 'string' && body.gitRepo.trim() ? body.gitRepo.trim() : undefined;
        const selectedIds = new Set(Array.isArray(body.sessionIds) ? body.sessionIds.map(String) : []);
        const dryRun = Boolean(body.dryRun);

        const config = loadConfig();
        const apiKey = resolveApiKey(config.provider);
        const vault = new ExperienceVault(config.vaultDir);
        const commits = gitRepo ? readRecentGitCommits(gitRepo) : [];
        const sessions = scanPathForSessions(targetPath).filter(
          (s) => selectedIds.size === 0 || selectedIds.has(s.id),
        );

        const created: string[] = [];
        const skipped: Array<{ sessionId: string; reason: string }> = [];
        let totalCostUsd = 0;

        for (const s of sessions) {
          if (!dryRun && totalCostUsd >= config.maxBudgetUsd) {
            skipped.push({ sessionId: s.id, reason: `Reached max budget ($${config.maxBudgetUsd})` });
            continue;
          }
          const matched = matchGitCommitsForSession(s, commits);
          const prepared = prepareSessionForDistillation(s, {
            customRedactTerms: config.customRedactTerms,
            gitCommits: matched,
          });

          if (dryRun) {
            const bundle = dryRunDistillSession(prepared);
            vault.saveUnit(bundle);
            created.push(bundle.metadata.unit_id);
          } else {
            const out = await distillSessionWithLlm(prepared, config, apiKey);
            totalCostUsd += out.costUsd;
            if (out.skipped || !out.bundle) {
              skipped.push({ sessionId: s.id, reason: out.skipReason || 'Skipped' });
            } else {
              vault.saveUnit(out.bundle);
              created.push(out.bundle.metadata.unit_id);
            }
          }
        }

        return sendJson(res, 200, { created, skipped, totalCostUsd });
      }

      if (method === 'GET' && url.pathname === '/api/vault') {
        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);
        const q = url.searchParams.get('q')?.trim() ?? '';
        const units = q ? vault.search(q, { limit: 100 }).map((r) => r.unit) : vault.listUnits();
        const manifest = vault.rebuildManifest();
        return sendJson(res, 200, { units, manifest });
      }

      if (url.pathname.startsWith('/api/vault/')) {
        const unitId = decodeURIComponent(url.pathname.replace('/api/vault/', ''));
        const config = loadConfig();
        const vault = new ExperienceVault(config.vaultDir);

        if (method === 'GET') {
          const bundle = vault.getUnitBundle(unitId);
          if (!bundle) return sendJson(res, 404, { error: 'Unit not found' });
          return sendJson(res, 200, bundle);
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
