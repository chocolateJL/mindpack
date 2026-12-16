import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { RawMessage, RawSession, ToolCallEvent } from '../types/schema.js';

export function getDefaultClaudeCodeDirs(): string[] {
  const dirs: string[] = [];
  if (process.env.CLAUDE_CONFIG_DIR) {
    dirs.push(path.join(process.env.CLAUDE_CONFIG_DIR, 'projects'));
  }
  dirs.push(path.join(os.homedir(), '.claude', 'projects'));
  return dirs.filter((d, i, arr) => arr.indexOf(d) === i && fs.existsSync(d));
}

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function summarizeInput(input: unknown): string {
  if (typeof input === 'string') return input.slice(0, 260);
  if (!input || typeof input !== 'object') return '';
  const obj = input as Record<string, unknown>;
  const cmd = obj.command ?? obj.cmd ?? obj.file_path ?? obj.path ?? obj.pattern ?? obj.query;
  if (typeof cmd === 'string') return cmd.slice(0, 260);
  try {
    return JSON.stringify(obj).slice(0, 260);
  } catch {
    return '';
  }
}

function extractTextFromContent(content: unknown): {
  text: string;
  toolCalls: ToolCallEvent[];
  hasHumanText: boolean;
  hasOnlyToolResults: boolean;
} {
  if (typeof content === 'string') {
    const trimmed = content.trim();
    return {
      text: content,
      toolCalls: [],
      hasHumanText: trimmed.length > 0,
      hasOnlyToolResults: false,
    };
  }
  if (!Array.isArray(content)) {
    return { text: '', toolCalls: [], hasHumanText: false, hasOnlyToolResults: false };
  }

  const textParts: string[] = [];
  const toolCalls: ToolCallEvent[] = [];
  let hasHumanText = false;
  let toolResultCount = 0;

  for (const block of content) {
    if (!block || typeof block !== 'object') continue;
    const b = block as Record<string, unknown>;
    if (b.type === 'text' && typeof b.text === 'string') {
      if (b.text.trim()) hasHumanText = true;
      textParts.push(b.text);
    } else if (b.type === 'tool_use') {
      toolCalls.push({
        name: String(b.name ?? 'tool'),
        inputSummary: summarizeInput(b.input),
      });
    } else if (b.type === 'tool_result') {
      toolResultCount += 1;
      const resultText =
        typeof b.content === 'string'
          ? b.content
          : Array.isArray(b.content)
            ? b.content
                .map((c: Record<string, unknown>) => (typeof c?.text === 'string' ? c.text : ''))
                .join('\n')
            : '';
      const isError = Boolean(b.is_error) || /error:|exception|traceback|exit code [1-9]/i.test(resultText.slice(0, 300));
      toolCalls.push({
        name: 'tool_result',
        inputSummary: '',
        outputSummary: resultText.slice(0, 600),
        isError,
      });
      if (resultText.trim()) {
        textParts.push(`[Tool Output] ${resultText.slice(0, 1200)}`);
      }
    }
  }

  return {
    text: textParts.join('\n').trim(),
    toolCalls,
    hasHumanText,
    hasOnlyToolResults: toolResultCount > 0 && !hasHumanText,
  };
}

export function parseClaudeCodeFile(filePath: string): RawSession | null {
  const raw = fs.readFileSync(filePath, 'utf8');
  if (!raw.trim()) return null;

  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const messages: RawMessage[] = [];
  let sessionId = path.basename(filePath, path.extname(filePath));
  let projectPath: string | undefined;
  let startedAt: string | undefined;
  let endedAt: string | undefined;
  let title: string | undefined;

  for (const line of lines) {
    let entry: Record<string, unknown>;
    try {
      entry = JSON.parse(line) as Record<string, unknown>;
    } catch {
      continue;
    }

    if (typeof entry.sessionId === 'string' && entry.sessionId) {
      sessionId = entry.sessionId;
    }
    if (typeof entry.cwd === 'string' && entry.cwd && !projectPath) {
      projectPath = entry.cwd;
    }
    const ts = typeof entry.timestamp === 'string' ? entry.timestamp : undefined;
    if (ts) {
      if (!startedAt) startedAt = ts;
      endedAt = ts;
    }

    // Claude Code JSONL rows typically have type="user"|"assistant" with entry.message.{role,content}
    // or flat {role, content}
    const entryType = typeof entry.type === 'string' ? entry.type : '';
    if (entryType === 'summary' && typeof entry.summary === 'string' && !title) {
      title = entry.summary.slice(0, 120);
      continue;
    }

    const msgObj =
      entry.message && typeof entry.message === 'object'
        ? (entry.message as Record<string, unknown>)
        : entry;

    const rawRole = String(msgObj.role ?? entryType).toLowerCase();
    if (rawRole !== 'user' && rawRole !== 'assistant' && rawRole !== 'tool' && rawRole !== 'system') {
      continue;
    }

    const { text, toolCalls, hasHumanText, hasOnlyToolResults } = extractTextFromContent(
      msgObj.content ?? entry.content,
    );
    if (!text && toolCalls.length === 0) continue;

    // Claude Code logs tool_result blocks inside type="user" rows; reclassify pure tool_result rows as "tool"
    // so downstream human-correction & confirmation detectors never confuse machine tool errors with human input.
    const effectiveRole: RawMessage['role'] =
      rawRole === 'user' && (hasOnlyToolResults || Boolean(entry.isMeta))
        ? 'tool'
        : rawRole;

    if (effectiveRole === 'user' && hasHumanText && !title && text.trim()) {
      title = text.trim().replace(/\s+/g, ' ').slice(0, 100);
    }

    messages.push({
      index: messages.length,
      role: effectiveRole,
      content: text,
      timestamp: ts,
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
    });
  }

  if (messages.length === 0) return null;

  const stat = fs.statSync(filePath);
  return {
    id: `cc_${sessionId}`,
    tool: 'claude_code',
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

export function scanClaudeCodeDir(rootDir: string): RawSession[] {
  if (!fs.existsSync(rootDir)) return [];
  const sessions: RawSession[] = [];

  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
        try {
          const parsed = parseClaudeCodeFile(full);
          if (parsed) sessions.push(parsed);
        } catch {
          // Ignore malformed individual files
        }
      }
    }
  };

  walk(rootDir);
  return sessions;
}
