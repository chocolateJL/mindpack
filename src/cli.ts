#!/usr/bin/env node
import path from 'node:path';
import { discoverLocalSources, scanPathForSessions } from './adapters/index.js';
import { matchGitCommitsForSession, readRecentGitCommits } from './adapters/git-correlator.js';
import {
  PROVIDER_PRESETS,
  loadConfig,
  maskApiKey,
  resolveApiKey,
  saveConfig,
  saveProviderApiKey,
} from './config/providers.js';
import { LlmClient } from './llm/client.js';
import { startMcpServer } from './mcp/server.js';
import { buildCostEstimateItem, prepareSessionForDistillation } from './pipeline/cleaner.js';
import { distillSessionWithLlm, dryRunDistillSession } from './pipeline/distiller.js';
import { ExperienceVault } from './storage/vault.js';
import type { ProviderId, SourceTool } from './types/schema.js';
import { startWebServer } from './web/server.js';

function parseArgs(argv: string[]): { command: string; positional: string[]; flags: Record<string, string | boolean> } {
  const [command = 'help', ...rest] = argv;
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < rest.length; i++) {
    const token = rest[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = rest[i + 1];
      if (next && !next.startsWith('--')) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(token);
    }
  }
  return { command, positional, flags };
}

function printHelp(): void {
  console.log(`
MindPack v0.1 — Local-First AI Experience Asset Engine

Usage:
  mindpack serve [--port 4789]
      Launch the local Web UI (http://127.0.0.1:4789) for API Key setup, cost preview, review & export.

  mindpack config [--provider zhipu|deepseek|openai|anthropic|gemini|openrouter|ollama|custom]
                  [--api-key <KEY>] [--base-url <URL>] [--fast-model <ID>] [--smart-model <ID>]
                  [--vault <DIR>] [--test]
      Configure BYOK LLM provider and optionally test connectivity.

  mindpack discover
      Auto-discover local AI coding history paths (Claude Code, Codex, Cursor, Antigravity).

  mindpack scan <path> [--tool claude_code|codex|cursor|antigravity] [--git-repo <dir>]
      Scan local logs, run local redaction preview, and estimate LLM tokens & cost.

  mindpack distill <path> [--dry-run] [--limit <N>] [--out <vaultDir>] [--git-repo <dir>] [--skip-fast]
      Run local Privacy Gate + dual-track distillation (Track A Experience/Skill + Track B Trajectory/Correction Pairs).

  mindpack search <query> [--vault <dir>]
      Search your local experience vault.

  mindpack export --out <dir> [--passphrase <pwd>] [--skills-only] [--approved-only] [--vault <dir>]
      Export a standard Experience Asset Pack (v0.1) or Agent SKILL.md collection.

  mindpack mcp [--vault <dir>]
      Start the local MCP Server over stdio for Cursor / Claude Code / Antigravity / Codex.
`);
}

async function main(): Promise<void> {
  const { command, positional, flags } = parseArgs(process.argv.slice(2));

  if (command === 'help' || command === '--help' || command === '-h') {
    printHelp();
    return;
  }

  if (command === 'serve') {
    const port = Number(flags.port ?? 4789);
    startWebServer(port);
    return;
  }

  if (command === 'mcp') {
    const vaultDir = typeof flags.vault === 'string' ? flags.vault : undefined;
    await startMcpServer(vaultDir);
    return;
  }

  if (command === 'discover') {
    const sources = discoverLocalSources();
    if (sources.length === 0) {
      console.log('No default AI coding tool directories found on this machine.');
    } else {
      console.log('Discovered local sources:');
      for (const s of sources) {
        console.log(`  - [${s.tool}] ${s.path}`);
      }
    }
    return;
  }

  if (command === 'config') {
    const config = loadConfig();
    if (typeof flags.provider === 'string') {
      const p = flags.provider as ProviderId;
      if (!PROVIDER_PRESETS[p]) {
        throw new Error(`Unknown provider "${p}". Valid: ${Object.keys(PROVIDER_PRESETS).join(', ')}`);
      }
      const preset = PROVIDER_PRESETS[p];
      config.provider = preset.id;
      config.protocol = preset.protocol;
      config.baseUrl = preset.baseUrl;
      config.fastModel = preset.defaultFastModel;
      config.smartModel = preset.defaultSmartModel;
    }
    if (typeof flags['base-url'] === 'string') config.baseUrl = flags['base-url'];
    if (typeof flags['fast-model'] === 'string') config.fastModel = flags['fast-model'];
    if (typeof flags['smart-model'] === 'string') config.smartModel = flags['smart-model'];
    if (typeof flags.vault === 'string') config.vaultDir = path.resolve(flags.vault);
    if (typeof flags.budget === 'string') config.maxBudgetUsd = Number(flags.budget) || config.maxBudgetUsd;

    saveConfig(config);
    if (typeof flags['api-key'] === 'string') {
      saveProviderApiKey(config.provider, flags['api-key']);
    }

    const key = resolveApiKey(config.provider);
    console.log('Current MindPack Config:');
    console.log(
      JSON.stringify(
        {
          ...config,
          apiKey: maskApiKey(key) || '(not set)',
        },
        null,
        2,
      ),
    );

    if (flags.test) {
      const client = LlmClient.fromConfig(config, key);
      const res = await client.testConnection(config.smartModel);
      console.log('Connection test:', res);
      if (!res.ok) process.exitCode = 1;
    }
    return;
  }

  if (command === 'scan') {
    const target = positional[0];
    if (!target) throw new Error('Please provide a path: mindpack scan <path>');
    const config = loadConfig();
    const toolHint = typeof flags.tool === 'string' ? (flags.tool as SourceTool) : undefined;
    const commits = typeof flags['git-repo'] === 'string' ? readRecentGitCommits(flags['git-repo']) : [];

    const sessions = scanPathForSessions(path.resolve(target), toolHint);
    let totalUsd = 0;
    console.log(`Scanned ${sessions.length} session(s) using estimate model ${config.provider}/${config.smartModel}:\n`);
    for (const s of sessions) {
      const prepared = prepareSessionForDistillation(s, {
        customRedactTerms: config.customRedactTerms,
        gitCommits: matchGitCommitsForSession(s, commits),
      });
      const est = buildCostEstimateItem(prepared, config.provider, config.smartModel);
      totalUsd += est.estimatedCostUsd;
      console.log(
        `  - ${est.sessionId} [${est.tool}] turns=${est.originalTurns} redactions=${est.redactionsPreviewCount} corrections=${est.hasPotentialCorrections ? 'YES' : 'no'} verified=${est.hasVerificationEvidence ? 'YES' : 'no'} estTokens=~${est.estimatedInputTokens} estCost=$${est.estimatedCostUsd.toFixed(5)}`,
      );
      console.log(`    Title: ${est.title}`);
    }
    console.log(`\nTotal estimated cost: $${totalUsd.toFixed(5)} USD`);
    return;
  }

  if (command === 'distill') {
    const target = positional[0];
    if (!target) throw new Error('Please provide a path: mindpack distill <path>');
    const config = loadConfig();
    const vaultDir = typeof flags.out === 'string' ? path.resolve(flags.out) : config.vaultDir;
    const vault = new ExperienceVault(vaultDir);
    const toolHint = typeof flags.tool === 'string' ? (flags.tool as SourceTool) : undefined;
    const dryRun = Boolean(flags['dry-run']);
    const limit = typeof flags.limit === 'string' ? Number(flags.limit) : Infinity;
    const commits = typeof flags['git-repo'] === 'string' ? readRecentGitCommits(flags['git-repo']) : [];
    const apiKey = resolveApiKey(config.provider);

    const sessions = scanPathForSessions(path.resolve(target), toolHint).slice(0, limit);
    let totalCost = 0;
    let saved = 0;

    for (const s of sessions) {
      const prepared = prepareSessionForDistillation(s, {
        customRedactTerms: config.customRedactTerms,
        gitCommits: matchGitCommitsForSession(s, commits),
      });
      if (dryRun) {
        const bundle = dryRunDistillSession(prepared);
        const { unitDir, duplicate } = vault.saveUnit(bundle);
        saved += 1;
        console.log(`[DryRun] Saved ${bundle.metadata.unit_id} -> ${unitDir}`);
        if (duplicate) console.log(`  ⚠ Similar existing unit detected: ${duplicate.existingUnitId} (${duplicate.matchType})`);
      } else {
        if (totalCost >= config.maxBudgetUsd) {
          console.log(`Budget limit reached ($${config.maxBudgetUsd}). Stopping remaining sessions.`);
          break;
        }
        const out = await distillSessionWithLlm(prepared, config, apiKey, {
          useFastScreening: !Boolean(flags['skip-fast']),
        });
        totalCost += out.costUsd;
        if (out.skipped || !out.bundle) {
          console.log(`[Skipped] ${s.id}: ${out.skipReason}`);
        } else {
          const { unitDir, duplicate } = vault.saveUnit(out.bundle);
          saved += 1;
          console.log(
            `[Distilled] ${out.bundle.metadata.unit_id} (${out.bundle.trajectory.correction_pairs.length} correction pairs, $${out.costUsd.toFixed(5)}) -> ${unitDir}`,
          );
          if (duplicate) console.log(`  ⚠ Similar existing unit detected: ${duplicate.existingUnitId} (${duplicate.matchType})`);
        }
      }
    }

    const manifest = vault.rebuildManifest();
    console.log(`\nDone! Saved ${saved} unit(s) to ${vaultDir}.`);
    console.log(`Pack Merkle Root: ${manifest.integrity.pack_merkle_root}`);
    if (!dryRun) console.log(`Total estimated API cost: $${totalCost.toFixed(5)} USD`);
    return;
  }

  if (command === 'search') {
    const query = positional.join(' ');
    const config = loadConfig();
    const vault = new ExperienceVault(typeof flags.vault === 'string' ? path.resolve(flags.vault) : config.vaultDir);
    const hits = vault.search(query);
    if (hits.length === 0) {
      console.log('No matching experiences found.');
      return;
    }
    for (const h of hits) {
      console.log(`[${h.score}] ${h.unit.unit_id} (${h.unit.type}) — ${h.unit.title}`);
      console.log(`    ${h.snippet}`);
    }
    return;
  }

  if (command === 'export') {
    const outDir = typeof flags.out === 'string' ? path.resolve(flags.out) : '';
    if (!outDir) throw new Error('Please specify --out <dir>');
    const config = loadConfig();
    const vault = new ExperienceVault(typeof flags.vault === 'string' ? path.resolve(flags.vault) : config.vaultDir);
    const onlyApproved = Boolean(flags['approved-only']);

    if (flags['skills-only']) {
      const files = vault.exportSkillsDirectory(outDir, onlyApproved);
      console.log(`Exported ${files.length} SKILL.md file(s) to ${outDir}`);
      return;
    }

    const res = vault.exportShareablePack(outDir, {
      passphrase: typeof flags.passphrase === 'string' ? flags.passphrase : undefined,
      onlyApproved,
    });
    console.log(
      `Exported ${res.exportedUnits} unit(s) to ${outDir} (encrypted=${res.encrypted}). Merkle Root: ${res.manifest.integrity.pack_merkle_root}`,
    );
    return;
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  process.exitCode = 1;
}

main().catch((err) => {
  console.error('Error:', err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
