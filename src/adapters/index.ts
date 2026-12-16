import fs from 'node:fs';
import path from 'node:path';
import type { RawSession, SourceTool } from '../types/schema.js';
import { getDefaultAntigravityDirs, parseGenericOrAntigravityJsonl, scanAntigravityDir } from './antigravity.js';
import { getDefaultClaudeCodeDirs, parseClaudeCodeFile, scanClaudeCodeDir } from './claude-code.js';
import { getDefaultCodexDirs, parseCodexFile, scanCodexDir } from './codex.js';
import { getDefaultCursorDbPaths, parseCursorVscdb } from './cursor.js';

export interface DiscoveredSource {
  tool: SourceTool;
  path: string;
  exists: boolean;
}

export function discoverLocalSources(): DiscoveredSource[] {
  const discovered: DiscoveredSource[] = [];
  for (const d of getDefaultClaudeCodeDirs()) {
    discovered.push({ tool: 'claude_code', path: d, exists: true });
  }
  for (const d of getDefaultCodexDirs()) {
    discovered.push({ tool: 'codex', path: d, exists: true });
  }
  for (const p of getDefaultCursorDbPaths()) {
    discovered.push({ tool: 'cursor', path: p, exists: true });
  }
  for (const d of getDefaultAntigravityDirs()) {
    discovered.push({ tool: 'antigravity', path: d, exists: true });
  }
  return discovered;
}

export function scanPathForSessions(targetPath: string, toolHint?: SourceTool): RawSession[] {
  if (!fs.existsSync(targetPath)) {
    throw new Error(`Path does not exist: ${targetPath}`);
  }
  const stat = fs.statSync(targetPath);

  if (stat.isFile()) {
    if (targetPath.endsWith('.vscdb')) {
      return parseCursorVscdb(targetPath);
    }
    if (targetPath.endsWith('.jsonl')) {
      if (toolHint === 'codex') {
        const s = parseCodexFile(targetPath);
        return s ? [s] : [];
      }
      if (toolHint === 'antigravity') {
        const s = parseGenericOrAntigravityJsonl(targetPath, 'antigravity');
        return s ? [s] : [];
      }
      const cc = parseClaudeCodeFile(targetPath);
      if (cc) return [cc];
      const gen = parseGenericOrAntigravityJsonl(targetPath, 'generic_jsonl');
      return gen ? [gen] : [];
    }
    return [];
  }

  // Directory scan
  if (toolHint === 'claude_code') return scanClaudeCodeDir(targetPath);
  if (toolHint === 'codex') return scanCodexDir(targetPath);
  if (toolHint === 'antigravity') return scanAntigravityDir(targetPath);

  // Auto-detect by path naming or fallback generic recursive .jsonl scan
  const lower = targetPath.toLowerCase();
  if (lower.includes('.claude')) return scanClaudeCodeDir(targetPath);
  if (lower.includes('.codex')) return scanCodexDir(targetPath);
  if (lower.includes('antigravity')) return scanAntigravityDir(targetPath);

  const results: RawSession[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === '.git') continue;
        walk(full);
      } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
        const s = parseClaudeCodeFile(full) ?? parseGenericOrAntigravityJsonl(full, 'generic_jsonl');
        if (s) results.push(s);
      } else if (entry.isFile() && entry.name === 'state.vscdb') {
        results.push(...parseCursorVscdb(full));
      }
    }
  };
  walk(targetPath);
  return results;
}
