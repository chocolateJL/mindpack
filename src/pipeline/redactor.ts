import os from 'node:os';
import type { RedactionReport, RedactionRuleHit } from '../types/schema.js';

interface PatternRule {
  ruleId: string;
  category: string;
  placeholderPrefix: string;
  action: 'masked' | 'generalized';
  regex: RegExp;
}

const BUILTIN_RULES: PatternRule[] = [
  {
    ruleId: 'SECRET_PRIVATE_KEY_BLOCK',
    category: 'private_key',
    placeholderPrefix: 'REDACTED_PRIVATE_KEY',
    action: 'masked',
    regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  },
  {
    ruleId: 'SECRET_OPENAI_OR_SK_KEY',
    category: 'api_key',
    placeholderPrefix: 'REDACTED_API_KEY',
    action: 'masked',
    regex: /\bsk-(?:proj-|ant-|or-v1-)?[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    ruleId: 'SECRET_ZHIPU_KEY',
    category: 'api_key',
    placeholderPrefix: 'REDACTED_API_KEY',
    action: 'masked',
    regex: /\b[a-f0-9]{32}\.[A-Za-z0-9]{16,}\b/g,
  },
  {
    ruleId: 'SECRET_GITHUB_TOKEN',
    category: 'api_key',
    placeholderPrefix: 'REDACTED_GH_TOKEN',
    action: 'masked',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  },
  {
    ruleId: 'SECRET_AWS_ACCESS_KEY',
    category: 'api_key',
    placeholderPrefix: 'REDACTED_AWS_KEY',
    action: 'masked',
    regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  },
  {
    ruleId: 'SECRET_BEARER_OR_JWT',
    category: 'auth_token',
    placeholderPrefix: 'REDACTED_TOKEN',
    action: 'masked',
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  },
  {
    ruleId: 'SECRET_DB_CONN_URI',
    category: 'database_credential',
    placeholderPrefix: 'REDACTED_DB_URI',
    action: 'masked',
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^:\s/]+:[^@\s/]+@[^\s'"]+/gi,
  },
  {
    ruleId: 'SECRET_KV_ASSIGNMENT',
    category: 'secret_assignment',
    placeholderPrefix: 'REDACTED_SECRET',
    action: 'masked',
    regex: /(\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|password|passwd|private[_-]?key)\s*[:=]\s*['"]?)([A-Za-z0-9_./+=-]{12,})(['"]?)/gi,
  },
  {
    ruleId: 'NET_PRIVATE_IP',
    category: 'internal_host',
    placeholderPrefix: 'INTERNAL_IP',
    action: 'masked',
    regex: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})\b/g,
  },
  {
    ruleId: 'PII_EMAIL',
    category: 'email',
    placeholderPrefix: 'REDACTED_EMAIL',
    action: 'masked',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    ruleId: 'PII_CN_MOBILE',
    category: 'phone',
    placeholderPrefix: 'REDACTED_PHONE',
    action: 'masked',
    regex: /(?<!\d)1[3-9]\d{9}(?!\d)/g,
  },
  {
    ruleId: 'PATH_USER_HOME_WIN',
    category: 'local_abs_path',
    placeholderPrefix: 'USER_HOME',
    action: 'generalized',
    regex: /[A-Za-z]:\\Users\\[^\\\s'"`]+/g,
  },
  {
    ruleId: 'PATH_USER_HOME_POSIX',
    category: 'local_abs_path',
    placeholderPrefix: 'USER_HOME',
    action: 'generalized',
    regex: /(?:\/Users\/[^/\s'"`]+|\/home\/[^/\s'"`]+)/g,
  },
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface RedactOptions {
  unitId?: string;
  customTerms?: string[];
  workspacePath?: string;
  /**
   * When true (recommended for external sharing / marketplace export),
   * also generalizes public IPv4 addresses and non-public/business domains.
   */
  generalizeForSharing?: boolean;
}

const PUBLIC_SAFE_DOMAIN_SUFFIXES = [
  'github.com',
  'githubusercontent.com',
  'gitlab.com',
  'npmjs.org',
  'npmjs.com',
  'pypi.org',
  'docs.rs',
  'crates.io',
  'nodejs.org',
  'python.org',
  'microsoft.com',
  'learn.microsoft.com',
  'apple.com',
  'google.com',
  'googleapis.com',
  'openai.com',
  'anthropic.com',
  'claude.com',
  'deepseek.com',
  'bigmodel.cn',
  'z.ai',
  'openrouter.ai',
  'cloudflare.com',
  'amazonaws.com',
  'docker.com',
  'docker.io',
  'nist.gov',
  'ietf.org',
  'w3.org',
  'mozilla.org',
  'stackoverflow.com',
  'arxiv.org',
  'openreview.net',
  'huggingface.co',
  'tencent.com',
  'cloud.tencent.com',
  'aliyun.com',
  'example.com',
  'example.org',
  'localhost',
];

function isPublicSafeDomain(host: string): boolean {
  const lower = host.toLowerCase();
  return PUBLIC_SAFE_DOMAIN_SUFFIXES.some((s) => lower === s || lower.endsWith(`.${s}`));
}

export interface RedactResult {
  redactedText: string;
  report: RedactionReport;
}

export function redactText(input: string, options?: RedactOptions): RedactResult {
  let text = input;
  const hitMap = new Map<string, RedactionRuleHit>();
  const valueToPlaceholder = new Map<string, string>();
  const categoryCounters = new Map<string, number>();

  const recordHit = (
    ruleId: string,
    category: string,
    placeholderPrefix: string,
    action: 'masked' | 'generalized',
    matchedValue: string,
    fixedPlaceholder?: string,
  ): string => {
    let placeholder = fixedPlaceholder;
    if (!placeholder) {
      const existing = valueToPlaceholder.get(`${category}:${matchedValue}`);
      if (existing) {
        placeholder = existing;
      } else {
        const nextNum = (categoryCounters.get(category) ?? 0) + 1;
        categoryCounters.set(category, nextNum);
        placeholder = `<${placeholderPrefix}_${nextNum}>`;
        valueToPlaceholder.set(`${category}:${matchedValue}`, placeholder);
      }
    }

    const key = `${ruleId}:${placeholder}`;
    const prev = hitMap.get(key);
    if (prev) {
      prev.count += 1;
    } else {
      hitMap.set(key, {
        rule_id: ruleId,
        category,
        placeholder,
        count: 1,
        action,
      });
    }
    return placeholder;
  };

  // 1. Generalize workspace path first if provided
  if (options?.workspacePath && options.workspacePath.length > 3) {
    const wsVariants = [
      options.workspacePath,
      options.workspacePath.replace(/\\/g, '/'),
      options.workspacePath.replace(/\//g, '\\'),
    ];
    for (const variant of [...new Set(wsVariants)]) {
      const re = new RegExp(escapeRegex(variant), 'gi');
      text = text.replace(re, (m) =>
        recordHit('PATH_WORKSPACE', 'local_abs_path', 'WORKSPACE_ROOT', 'generalized', m, '<WORKSPACE_ROOT>'),
      );
    }
  }

  // 2. Generalize current OS home directory
  const home = os.homedir();
  if (home && home.length > 3) {
    const homeVariants = [home, home.replace(/\\/g, '/')];
    for (const variant of [...new Set(homeVariants)]) {
      const re = new RegExp(escapeRegex(variant), 'gi');
      text = text.replace(re, (m) =>
        recordHit('PATH_CURRENT_HOME', 'local_abs_path', 'USER_HOME', 'generalized', m, '<USER_HOME>'),
      );
    }
  }

  // 3. Apply custom user-configured sensitive terms (company name, client name, codenames)
  for (const term of options?.customTerms ?? []) {
    const clean = term.trim();
    if (clean.length < 2) continue;
    const re = new RegExp(escapeRegex(clean), 'gi');
    text = text.replace(re, (m) =>
      recordHit('CUSTOM_TERM', 'custom_sensitive', 'REDACTED_CUSTOM', 'masked', m.toLowerCase()),
    );
  }

  // 4. Built-in regex rules
  for (const rule of BUILTIN_RULES) {
    if (rule.ruleId === 'SECRET_KV_ASSIGNMENT') {
      text = text.replace(rule.regex, (_full, p1: string, secretVal: string, p3: string) => {
        if (secretVal.startsWith('<REDACTED_') || secretVal.startsWith('<USER_')) {
          return `${p1}${secretVal}${p3}`;
        }
        const ph = recordHit(rule.ruleId, rule.category, rule.placeholderPrefix, rule.action, secretVal);
        return `${p1}${ph}${p3}`;
      });
      continue;
    }

    text = text.replace(rule.regex, (matched) => {
      if (matched.startsWith('<REDACTED_') || matched.startsWith('<USER_') || matched.startsWith('<WORKSPACE_')) {
        return matched;
      }
      const fixed = rule.action === 'generalized' ? `<${rule.placeholderPrefix}>` : undefined;
      return recordHit(rule.ruleId, rule.category, rule.placeholderPrefix, rule.action, matched, fixed);
    });
  }

  // 5. Optional Share-Mode Generalization: strip public IPv4 addresses & private/business domains
  if (options?.generalizeForSharing) {
    // Public IPv4 (skip loopback 127.x, unspecified 0.0.0.0, and version-like strings preceded by v)
    text = text.replace(
      /(?<![vV\d.])\b((?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})\b(?![\d.])/g,
      (matched) => {
        if (
          matched.startsWith('127.') ||
          matched.startsWith('169.254.') ||
          matched === '0.0.0.0' ||
          matched === '255.255.255.255'
        ) {
          return matched;
        }
        return recordHit('NET_PUBLIC_IP', 'public_ip', 'PROXY_OR_PUBLIC_IP', 'generalized', matched);
      },
    );

    // Non-public / business URLs & domains (keep well-known public/OSS domains intact)
    text = text.replace(
      /\b(https?:\/\/)([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+)(:\d+)?/g,
      (full, scheme: string, host: string, port: string | undefined) => {
        if (isPublicSafeDomain(host) || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
          return full;
        }
        const ph = recordHit('NET_BUSINESS_DOMAIN', 'business_domain', 'BUSINESS_DOMAIN', 'generalized', host.toLowerCase());
        return `${scheme}${ph}${port ?? ''}`;
      },
    );
  }

  const hits = Array.from(hitMap.values());
  const byCategory: Record<string, number> = {};
  let total = 0;
  for (const h of hits) {
    total += h.count;
    byCategory[h.category] = (byCategory[h.category] ?? 0) + h.count;
  }

  return {
    redactedText: text,
    report: {
      schema_version: '0.1',
      unit_id: options?.unitId ?? 'preview',
      privacy_gate_passed: true,
      user_reviewed: false,
      summary: {
        total_redactions: total,
        by_category: byCategory,
      },
      rules_triggered: hits,
    },
  };
}
