import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { RawMessage, RawSession } from '../types/schema.js';

export function getDefaultAntigravityDirs(): string[] {
  const dirs = [path.join(os.homedir(), '.gemini', 'antigravity', 'brain')];
  return dirs.filter((d) => fs.existsSync(d));
}

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export function parseGenericOrAntigravityJsonl(filePath: string, tool: 'antigravity' | 'generic_jsonl'): RawSession | null {
  const raw = fs.readFileSync(filePath, 'utf8');
  if (!raw.trim()) return null;

  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const messages: RawMessage[] = [];
  let title: string | undefined;
  let startedAt: string | undefined;
  let endedAt: string | undefined;

  for (const line of lines) {
    let entry: Record<string, unknown>;
    try {
      entry = JSON.parse(line) as Record<string, unknown>;
    } catch {
      continue;
    }

    const ts = typeof entry.timestamp === 'string' ? entry.timestamp : undefined;
    if (ts) {
      if (!startedAt) startedAt = ts;
      endedAt = ts;
    }

    const rawRole = String(entry.role ?? entry.sender ?? entry.type ?? '').toLowerCase();
    const role: RawMessage['role'] | null =
      rawRole === 'user' || rawRole === 'human'
        ? 'user'
        : rawRole === 'assistant' || rawRole === 'model' || rawRole === 'ai'
          ? 'assistant'
          : rawRole === 'tool'
            ? 'tool'
            : null;

    if (!role) continue;

    let text = '';
    if (typeof entry.content === 'string') {
      text = entry.content;
    } else if (typeof entry.text === 'string') {
      text = entry.text;
    } else if (typeof entry.message === 'string') {
      text = entry.message;
    } else if (Array.isArray(entry.parts)) {
      text = entry.parts
        .map((p: Record<string, unknown>) => (typeof p?.text === 'string' ? p.text : ''))
        .filter(Boolean)
        .join('\n');
    }

    if (!text.trim()) continue;
    if (role === 'user' && !title) {
      title = text.trim().replace(/\s+/g, ' ').slice(0, 100);
    }

    messages.push({
      index: messages.length,
      role,
      content: text.trim(),
      timestamp: ts,
    });
  }

  if (messages.length === 0) return null;

  const stat = fs.statSync(filePath);
  const baseName = path.basename(path.dirname(filePath)) + '_' + path.basename(filePath, '.jsonl');
  return {
    id: `${tool === 'antigravity' ? 'agy' : 'gen'}_${baseName.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
    tool,
    sourcePath: filePath,
    title: title || path.basename(filePath),
    startedAt,
    endedAt,
    fileSizeBytes: stat.size,
    sourceFileHash: sha256(raw),
    messages,
  };
}

export function scanAntigravityDir(rootDir: string, limit = 50): RawSession[] {
  if (!fs.existsSync(rootDir)) return [];
  const sessions: RawSession[] = [];

  for (const conv of fs.readdirSync(rootDir, { withFileTypes: true })) {
    if (!conv.isDirectory()) continue;
    const transcript = path.join(rootDir, conv.name, '.system_generated', 'logs', 'transcript.jsonl');
    if (fs.existsSync(transcript)) {
      try {
        const parsed = parseGenericOrAntigravityJsonl(transcript, 'antigravity');
        if (parsed) sessions.push(parsed);
      } catch {
        // skip
      }
      if (sessions.length >= limit) break;
    }
  }
  return sessions;
}
