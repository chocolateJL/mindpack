import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface McpToolStatus {
  id: 'claude_code' | 'cursor' | 'antigravity' | 'codex';
  name: string;
  configPath: string;
  detected: boolean;
  enabled: boolean;
  format: 'json' | 'toml';
  hits7d: number;
}

export interface McpUsageEvent {
  timestamp: string;
  tool: string;
  query: string;
  matchedCount: number;
  topTitle?: string;
}

function getUsageLogPath(): string {
  const dir = process.env.MINDPACK_HOME || path.join(os.homedir(), '.mindpack');
  return path.join(dir, 'mcp-usage.jsonl');
}

export function recordMcpUsage(event: Omit<McpUsageEvent, 'timestamp'>): void {
  try {
    const file = getUsageLogPath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const row: McpUsageEvent = {
      timestamp: new Date().toISOString(),
      ...event,
    };
    fs.appendFileSync(file, `${JSON.stringify(row)}\n`, 'utf8');
  } catch {
    // Non-fatal telemetry log
  }
}

export function readRecentMcpUsage(days = 7, limit = 30): McpUsageEvent[] {
  const file = getUsageLogPath();
  if (!fs.existsSync(file)) return [];
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const rows: McpUsageEvent[] = [];
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const parsed = JSON.parse(line) as McpUsageEvent;
      if (Date.parse(parsed.timestamp) >= cutoff) rows.push(parsed);
    } catch {
      // skip malformed line
    }
  }
  return rows.reverse().slice(0, limit);
}

function getToolConfigTargets(): Array<{
  id: McpToolStatus['id'];
  name: string;
  configPath: string;
  detectDir: string;
  format: 'json' | 'toml';
}> {
  const home = os.homedir();
  return [
    {
      id: 'cursor',
      name: 'Cursor',
      configPath: path.join(home, '.cursor', 'mcp.json'),
      detectDir: path.join(home, '.cursor'),
      format: 'json',
    },
    {
      id: 'antigravity',
      name: 'Antigravity',
      configPath: path.join(home, '.gemini', 'antigravity', 'mcp_config.json'),
      detectDir: path.join(home, '.gemini', 'antigravity'),
      format: 'json',
    },
    {
      id: 'claude_code',
      name: 'Claude Code',
      configPath: path.join(home, '.claude.json'),
      detectDir: path.join(home, '.claude'),
      format: 'json',
    },
    {
      id: 'codex',
      name: 'Codex CLI',
      configPath: path.join(home, '.codex', 'config.toml'),
      detectDir: path.join(home, '.codex'),
      format: 'toml',
    },
  ];
}

function isEnabledInJson(configPath: string): boolean {
  if (!fs.existsSync(configPath)) return false;
  try {
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
      mcpServers?: Record<string, unknown>;
    };
    return Boolean(parsed?.mcpServers && 'mindpack' in parsed.mcpServers);
  } catch {
    return false;
  }
}

function isEnabledInToml(configPath: string): boolean {
  if (!fs.existsSync(configPath)) return false;
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    return /\[mcp_servers\.mindpack\]/.test(raw);
  } catch {
    return false;
  }
}

export function detectMcpTools(): McpToolStatus[] {
  const usage = readRecentMcpUsage(7, 200);
  const totalHits = usage.length;

  return getToolConfigTargets().map((t) => {
    const detected = fs.existsSync(t.detectDir) || fs.existsSync(t.configPath);
    const enabled = t.format === 'json' ? isEnabledInJson(t.configPath) : isEnabledInToml(t.configPath);
    return {
      id: t.id,
      name: t.name,
      configPath: t.configPath,
      detected,
      enabled,
      format: t.format,
      hits7d: enabled ? totalHits : 0,
    };
  });
}

function backupIfExists(filePath: string): string | undefined {
  if (!fs.existsSync(filePath)) return undefined;
  const bak = `${filePath}.mindpack.bak.${Date.now()}`;
  fs.copyFileSync(filePath, bak);
  return bak;
}

export function toggleMcpForTool(
  toolId: McpToolStatus['id'],
  enable: boolean,
  cliEntryPath: string,
  overrideConfigPath?: string,
): { ok: boolean; configPath: string; backupPath?: string; enabled: boolean } {
  const target = getToolConfigTargets().find((t) => t.id === toolId);
  if (!target) {
    throw new Error(`Unsupported MCP tool: ${toolId}`);
  }
  const configPath = overrideConfigPath || target.configPath;
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  const backupPath = backupIfExists(configPath);
  const normalizedEntry = cliEntryPath.replace(/\\/g, '/');

  if (target.format === 'json') {
    let data: Record<string, unknown> = {};
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf8').trim();
      if (raw) {
        data = JSON.parse(raw) as Record<string, unknown>;
      }
    }
    const servers =
      data.mcpServers && typeof data.mcpServers === 'object' && !Array.isArray(data.mcpServers)
        ? { ...(data.mcpServers as Record<string, unknown>) }
        : {};

    if (enable) {
      servers.mindpack = {
        command: 'node',
        args: [normalizedEntry, 'mcp'],
      };
    } else {
      delete servers.mindpack;
    }

    data.mcpServers = servers;
    fs.writeFileSync(configPath, JSON.stringify(data, null, 2), 'utf8');
    return { ok: true, configPath, backupPath, enabled: enable };
  }

  // TOML format (Codex CLI)
  let raw = fs.existsSync(configPath) ? fs.readFileSync(configPath, 'utf8') : '';
  const blockRegex = /\r?\n?\[mcp_servers\.mindpack\][\s\S]*?(?=\r?\n\[|\s*$)/g;
  raw = raw.replace(blockRegex, '').trimEnd();

  if (enable) {
    const block = `\n\n[mcp_servers.mindpack]\ncommand = "node"\nargs = ["${normalizedEntry}", "mcp"]\n`;
    raw = `${raw}${block}`;
  } else if (raw) {
    raw = `${raw}\n`;
  }
  fs.writeFileSync(configPath, raw, 'utf8');
  return { ok: true, configPath, backupPath, enabled: enable };
}
