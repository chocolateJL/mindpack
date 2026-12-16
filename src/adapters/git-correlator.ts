import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { GitCommitEvidence, RawSession } from '../types/schema.js';

export function readRecentGitCommits(repoDir: string, maxCount = 200): GitCommitEvidence[] {
  if (!repoDir || !fs.existsSync(path.join(repoDir, '.git'))) {
    return [];
  }
  try {
    const out = execFileSync(
      'git',
      [
        '-C',
        repoDir,
        'log',
        `-n`,
        String(maxCount),
        '--date=iso-strict',
        '--name-only',
        '--pretty=format:===COMMIT===%n%H%n%aI%n%s',
      ],
      { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
    );

    const blocks = out.split('===COMMIT===').filter((b) => b.trim().length > 0);
    const commits: GitCommitEvidence[] = [];
    for (const block of blocks) {
      const lines = block
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 3) continue;
      commits.push({
        hash: lines[0],
        timestamp: lines[1],
        subject: lines[2],
        files: lines.slice(3),
      });
    }
    return commits;
  } catch {
    return [];
  }
}

export function matchGitCommitsForSession(
  session: RawSession,
  commits: GitCommitEvidence[],
  windowAfterMs = 2 * 60 * 60 * 1000,
): GitCommitEvidence[] {
  if (commits.length === 0 || (!session.startedAt && !session.endedAt)) {
    return [];
  }
  const startMs = Date.parse(session.startedAt ?? session.endedAt ?? '');
  const endMs = Date.parse(session.endedAt ?? session.startedAt ?? '') + windowAfterMs;
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return [];

  return commits.filter((c) => {
    const t = Date.parse(c.timestamp);
    return !Number.isNaN(t) && t >= startMs && t <= endMs;
  });
}
