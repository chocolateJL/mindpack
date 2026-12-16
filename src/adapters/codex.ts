import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { RawMessage, RawSession, ToolCallEvent } from '../types/schema.js';

export function getDefaultCodexDirs(): string[] {
  const dirs = [path.join(os.homedir(), '.codex', 'sessions')];
  return dirs.filter((d) => fs.existsSync(d));
}

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export function parseCodexFile(filePath: string): RawSession | null {
  const raw = fs.readFileSync(filePath, 'utf8');
  if (!raw.trim()) return null;

  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const messages: RawMessage[] = [];
  let startedAt: string | undefined;
  let endedAt: string | undefined;
  let projectPath: string | undefined;
  let title: string | undefined;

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

    if (entry.type === 'session_meta' && entry.payload && typeof entry.payload === 'object') {
      const payload = entry.payload as Record<string, unknown>;
      if (typeof payload.cwd === 'string') projectPath = payload.cwd;
      continue;
    }

    const payload =
      entry.payload && typeof entry.payload === 'object'
        ? (entry.payload as Record<string, unknown>)
        : entry;

    const itemType = String(payload.type ?? entry.type ?? '');
    if (itemType === 'function_call') {
      const tc: ToolCallEvent = {
        name: String(payload.name ?? 'function_call'),
        inputSummary: String(payload.arguments ?? '').slice(0, 260),
      };
      messages.push({
        index: messages.length,
        role: 'assistant',
        content: `[Tool Call: ${tc.name}] ${tc.inputSummary}`,
        timestamp: ts,
        toolCalls: [tc],
      });
      continue;
    }

    if (itemType === 'function_call_output') {
      const out = String(payload.output ?? '');
      messages.push({
        index: messages.length,
        role: 'tool',
        content: `[Tool Output] ${out.slice(0, 1200)}`,
        timestamp: ts,
        toolCalls: [
          {
            name: 'function_call_output',
            inputSummary: '',
            outputSummary: out.slice(0, 600),
            isError: /error:|exception|exit code [1-9]/i.test(out.slice(0, 300)),
          },
        ],
      });
      continue;
    }

    const role = String(payload.role ?? '').toLowerCase();
    if (role !== 'user' && role !== 'assistant' && role !== 'system') continue;

    let text = '';
    if (typeof payload.content === 'string') {
      text = payload.content;
    } else if (Array.isArray(payload.content)) {
      text = payload.content
        .map((c: Record<string, unknown>) => String(c.text ?? c.input_text ?? c.output_text ?? ''))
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
  const baseId = path.basename(filePath, '.jsonl').replace(/[^a-zA-Z0-9_-]/g, '_');
  return {
    id: `codex_${baseId}`,
    tool: 'codex',
    sourcePath: filePath,
    projectPath,
    title: title || path.basename(filePath),
    startedAt,
    endedAt,
    fileSizeBytes: stat.size,
    sourceFileHash: sha256(raw),
    messages,
  };
}

export function scanCodexDir(rootDir: string): RawSession[] {
  if (!fs.existsSync(rootDir)) return [];
  const sessions: RawSession[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
        try {
          const parsed = parseCodexFile(full);
          if (parsed) sessions.push(parsed);
        } catch {
          // ignore malformed file
        }
      }
    }
  };
  walk(rootDir);
  return sessions;
}
