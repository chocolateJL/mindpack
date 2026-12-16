import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import type { RawMessage, RawSession } from '../types/schema.js';

const require = createRequire(import.meta.url);

export function getDefaultCursorDbPaths(): string[] {
  const candidates: string[] = [];
  const home = os.homedir();
  if (process.platform === 'win32' && process.env.APPDATA) {
    candidates.push(path.join(process.env.APPDATA, 'Cursor', 'User', 'globalStorage', 'state.vscdb'));
  } else if (process.platform === 'darwin') {
    candidates.push(
      path.join(home, 'Library', 'Application Support', 'Cursor', 'User', 'globalStorage', 'state.vscdb'),
    );
  } else {
    candidates.push(path.join(home, '.config', 'Cursor', 'User', 'globalStorage', 'state.vscdb'));
  }
  return candidates.filter((p) => fs.existsSync(p));
}

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export function parseCursorVscdb(dbPath: string, limit = 50): RawSession[] {
  if (!fs.existsSync(dbPath)) return [];
  const sessions: RawSession[] = [];

  let db: { prepare: (sql: string) => { all: (...args: unknown[]) => unknown[] }; close: () => void } | undefined;
  try {
    const sqlite = require('node:sqlite') as {
      DatabaseSync: new (file: string, opts?: { readOnly?: boolean }) => {
        prepare: (sql: string) => { all: (...args: unknown[]) => unknown[] };
        close: () => void;
      };
    };
    db = new sqlite.DatabaseSync(dbPath, { readOnly: true });
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all() as Array<{ name: string }>;
    const tableNames = new Set(tables.map((t) => t.name));

    if (tableNames.has('cursorDiskKV')) {
      const rows = db
        .prepare("SELECT key, value FROM cursorDiskKV WHERE key LIKE 'composerData:%' LIMIT ?")
        .all(limit) as Array<{ key: string; value: string | Buffer }>;

      for (const row of rows) {
        const valStr = typeof row.value === 'string' ? row.value : Buffer.from(row.value).toString('utf8');
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(valStr) as Record<string, unknown>;
        } catch {
          continue;
        }
        const conversation = Array.isArray(parsed.conversation)
          ? (parsed.conversation as Array<Record<string, unknown>>)
          : [];
        const messages: RawMessage[] = [];
        for (const item of conversation) {
          const text = String(item.text ?? item.richText ?? '').trim();
          if (!text) continue;
          const role = item.type === 1 || item.role === 'user' ? 'user' : 'assistant';
          messages.push({
            index: messages.length,
            role,
            content: text,
            timestamp: typeof item.createdAt === 'string' ? item.createdAt : undefined,
          });
        }
        if (messages.length < 2) continue;

        const composerId = row.key.replace(/^composerData:/, '');
        sessions.push({
          id: `cursor_${composerId}`,
          tool: 'cursor',
          sourcePath: dbPath,
          title:
            (typeof parsed.name === 'string' && parsed.name) ||
            messages[0]?.content.slice(0, 100) ||
            composerId,
          startedAt: typeof parsed.createdAt === 'number' ? new Date(parsed.createdAt).toISOString() : undefined,
          fileSizeBytes: Buffer.byteLength(valStr, 'utf8'),
          sourceFileHash: sha256(valStr),
          messages,
        });
      }
    }
  } catch {
    // Cursor DB might be locked or schema differs across versions
  } finally {
    db?.close();
  }

  return sessions;
}
