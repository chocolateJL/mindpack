import fs from 'node:fs';
import path from 'node:path';
import type {
  ExperienceUnitBundle,
  PackManifest,
  PrivacyLevel,
  RedactionReport,
  ReviewStatus,
  SourceTool,
  TrajectoryAsset,
  UnitMetadata,
} from '../types/schema.js';
import {
  computeCanonicalHash,
  computeMerkleRoot,
  computeSimHash64,
  encryptBufferWithPassphrase,
  simHashHammingDistance,
  tokenizeCjkAndLatin,
} from '../pipeline/fingerprint.js';
import { redactText } from '../pipeline/redactor.js';
import type { TopicHandbook } from '../pipeline/topic-synthesizer.js';

export interface PrivacyFlagItem {
  raw: string;
  label: string;
  category: string;
  placeholder: string;
}

export interface DuplicateMatch {
  existingUnitId: string;
  existingTitle: string;
  matchType: 'exact_hash' | 'near_duplicate';
  hammingDistance: number;
}

export interface SearchResult {
  unit: UnitMetadata;
  score: number;
  snippet: string;
}

export class ExperienceVault {
  readonly rootDir: string;
  readonly unitsDir: string;
  readonly topicsDir: string;
  readonly manifestPath: string;

  constructor(rootDir: string) {
    this.rootDir = rootDir;
    this.unitsDir = path.join(rootDir, 'units');
    this.topicsDir = path.join(rootDir, 'topics');
    this.manifestPath = path.join(rootDir, 'manifest.json');
    fs.mkdirSync(this.unitsDir, { recursive: true });
    fs.mkdirSync(this.topicsDir, { recursive: true });
  }

  saveUnit(bundle: ExperienceUnitBundle): { unitDir: string; duplicate?: DuplicateMatch } {
    const duplicate = this.findDuplicate(bundle.metadata);
    const unitDir = path.join(this.unitsDir, bundle.metadata.unit_id);
    fs.mkdirSync(unitDir, { recursive: true });

    fs.writeFileSync(path.join(unitDir, 'unit.json'), JSON.stringify(bundle.metadata, null, 2), 'utf8');
    fs.writeFileSync(path.join(unitDir, 'experience.md'), bundle.experienceMarkdown, 'utf8');
    fs.writeFileSync(path.join(unitDir, 'skill.md'), bundle.skillMarkdown, 'utf8');
    fs.writeFileSync(path.join(unitDir, 'trajectory.json'), JSON.stringify(bundle.trajectory, null, 2), 'utf8');
    fs.writeFileSync(
      path.join(unitDir, 'redaction_report.json'),
      JSON.stringify(bundle.redactionReport, null, 2),
      'utf8',
    );

    this.rebuildManifest();
    return { unitDir, duplicate };
  }

  findDuplicate(candidate: UnitMetadata): DuplicateMatch | undefined {
    const existing = this.listUnits();
    for (const u of existing) {
      if (u.unit_id === candidate.unit_id) continue;
      if (u.fingerprints.canonical_content_hash === candidate.fingerprints.canonical_content_hash) {
        return {
          existingUnitId: u.unit_id,
          existingTitle: u.title,
          matchType: 'exact_hash',
          hammingDistance: 0,
        };
      }
      const dist = simHashHammingDistance(u.fingerprints.simhash64, candidate.fingerprints.simhash64);
      if (dist <= 6) {
        return {
          existingUnitId: u.unit_id,
          existingTitle: u.title,
          matchType: 'near_duplicate',
          hammingDistance: dist,
        };
      }
    }
    return undefined;
  }

  hasProcessedSourceFileHash(sourceFileHash: string): boolean {
    return this.listUnits().some((u) => u.source_ref.source_file_hash === sourceFileHash);
  }

  listUnits(): UnitMetadata[] {
    if (!fs.existsSync(this.unitsDir)) return [];
    const results: UnitMetadata[] = [];
    for (const entry of fs.readdirSync(this.unitsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const metaPath = path.join(this.unitsDir, entry.name, 'unit.json');
      if (!fs.existsSync(metaPath)) continue;
      try {
        results.push(JSON.parse(fs.readFileSync(metaPath, 'utf8')) as UnitMetadata);
      } catch {
        // skip corrupted unit
      }
    }
    return results.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  getUnitBundle(unitId: string): ExperienceUnitBundle | null {
    const unitDir = path.join(this.unitsDir, unitId);
    const metaPath = path.join(unitDir, 'unit.json');
    if (!fs.existsSync(metaPath)) return null;

    const metadata = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as UnitMetadata;
    const experienceMarkdown = fs.existsSync(path.join(unitDir, 'experience.md'))
      ? fs.readFileSync(path.join(unitDir, 'experience.md'), 'utf8')
      : '';
    const skillMarkdown = fs.existsSync(path.join(unitDir, 'skill.md'))
      ? fs.readFileSync(path.join(unitDir, 'skill.md'), 'utf8')
      : '';
    const trajectory = fs.existsSync(path.join(unitDir, 'trajectory.json'))
      ? (JSON.parse(fs.readFileSync(path.join(unitDir, 'trajectory.json'), 'utf8')) as TrajectoryAsset)
      : ({
          schema_version: '0.1',
          unit_id: unitId,
          source: { tool: metadata.source_ref.tool, original_turns: 0, pruned_turns: 0, compression_ratio: 0 },
          outcome: { resolved: false, verification_signals: [] },
          pruned_trajectory: [],
          correction_pairs: [],
        } satisfies TrajectoryAsset);
    const redactionReport = fs.existsSync(path.join(unitDir, 'redaction_report.json'))
      ? (JSON.parse(fs.readFileSync(path.join(unitDir, 'redaction_report.json'), 'utf8')) as RedactionReport)
      : ({
          schema_version: '0.1',
          unit_id: unitId,
          privacy_gate_passed: true,
          user_reviewed: false,
          summary: { total_redactions: 0, by_category: {} },
          rules_triggered: [],
        } satisfies RedactionReport);

    return { metadata, experienceMarkdown, skillMarkdown, trajectory, redactionReport };
  }

  updateUnit(
    unitId: string,
    patch: {
      review_status?: ReviewStatus;
      privacy_level?: PrivacyLevel;
      user_approved?: boolean;
      experienceMarkdown?: string;
      skillMarkdown?: string;
    },
  ): ExperienceUnitBundle | null {
    const bundle = this.getUnitBundle(unitId);
    if (!bundle) return null;

    if (patch.review_status) bundle.metadata.review_status = patch.review_status;
    if (patch.privacy_level) bundle.metadata.privacy.level = patch.privacy_level;
    if (typeof patch.user_approved === 'boolean') {
      bundle.metadata.privacy.user_approved = patch.user_approved;
      bundle.redactionReport.user_reviewed = patch.user_approved;
    }
    if (typeof patch.experienceMarkdown === 'string') {
      bundle.experienceMarkdown = patch.experienceMarkdown;
    }
    if (typeof patch.skillMarkdown === 'string') {
      bundle.skillMarkdown = patch.skillMarkdown;
    }
    bundle.metadata.updated_at = new Date().toISOString();

    this.saveUnit(bundle);
    return bundle;
  }

  deleteUnit(unitId: string): boolean {
    const unitDir = path.join(this.unitsDir, unitId);
    if (!fs.existsSync(unitDir)) return false;
    fs.rmSync(unitDir, { recursive: true, force: true });
    this.rebuildManifest();
    return true;
  }

  search(query: string, options?: { type?: string; onlyApproved?: boolean; limit?: number }): SearchResult[] {
    const qTokens = tokenizeCjkAndLatin(query);
    const units = this.listUnits().filter((u) => {
      if (options?.onlyApproved && u.review_status !== 'approved') return false;
      if (options?.type && u.type !== options.type) return false;
      return true;
    });

    if (qTokens.length === 0) {
      return units.slice(0, options?.limit ?? 20).map((u) => ({
        unit: u,
        score: 1,
        snippet: u.public_preview.summary,
      }));
    }

    const scored: SearchResult[] = [];
    for (const u of units) {
      const bundle = this.getUnitBundle(u.unit_id);
      if (!bundle) continue;
      const haystack = `${u.title}\n${u.public_preview.tags.join(' ')}\n${u.public_preview.summary}\n${bundle.experienceMarkdown}\n${bundle.skillMarkdown}`;
      const docTokens = tokenizeCjkAndLatin(haystack);
      const tf = new Map<string, number>();
      for (const tok of docTokens) {
        tf.set(tok, (tf.get(tok) ?? 0) + 1);
      }

      let score = 0;
      const titleLower = u.title.toLowerCase();
      const tagsLower = u.public_preview.tags.join(' ').toLowerCase();
      for (const qt of qTokens) {
        const count = tf.get(qt) ?? 0;
        if (count > 0) {
          score += 1 + Math.log1p(count);
        }
        if (titleLower.includes(qt)) score += 3;
        if (tagsLower.includes(qt)) score += 2;
      }

      if (score > 0) {
        scored.push({
          unit: u,
          score: Number(score.toFixed(2)),
          snippet: u.public_preview.summary,
        });
      }
    }

    return scored.sort((a, b) => b.score - a.score).slice(0, options?.limit ?? 20);
  }

  rebuildManifest(title = 'MindPack Personal Experience Asset Pack'): PackManifest {
    const units = this.listUnits();
    let prevCreated = new Date().toISOString();
    let prevPackId = `pack_${prevCreated.slice(0, 10).replace(/-/g, '')}_001`;

    if (fs.existsSync(this.manifestPath)) {
      try {
        const prev = JSON.parse(fs.readFileSync(this.manifestPath, 'utf8')) as PackManifest;
        prevCreated = prev.created_at || prevCreated;
        prevPackId = prev.pack_id || prevPackId;
      } catch {
        // ignore
      }
    }

    const sources = Array.from(new Set(units.map((u) => u.source_ref.tool))) as SourceTool[];
    const hashes = units.map((u) => u.fingerprints.canonical_content_hash);
    const manifest: PackManifest = {
      spec: 'experience-asset-pack/0.1',
      pack_id: prevPackId,
      title,
      author_did: null,
      created_at: prevCreated,
      updated_at: new Date().toISOString(),
      stats: {
        units_count: units.length,
        approved_count: units.filter((u) => u.review_status === 'approved').length,
        skills_count: units.filter((u) => u.public_preview.has_skill).length,
        correction_pairs_count: units.reduce((acc, u) => acc + u.public_preview.correction_pairs_count, 0),
        sources,
      },
      integrity: {
        pack_merkle_root: computeMerkleRoot(hashes),
        units: units.map((u) => ({
          unit_id: u.unit_id,
          review_status: u.review_status,
          privacy_level: u.privacy.level,
          canonical_content_hash: u.fingerprints.canonical_content_hash,
          simhash64: u.fingerprints.simhash64,
          encrypted_blob_hash: u.fingerprints.encrypted_blob_hash,
        })),
      },
      xchain_extension: {
        license_mode: null,
        trade_mode: null,
        encryption_scheme: 'aes-256-gcm+scrypt (xchain-keystore/1 compatible)',
      },
    };

    fs.writeFileSync(this.manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    return manifest;
  }

  exportSkillsDirectory(outDir: string, onlyApproved = false): string[] {
    fs.mkdirSync(outDir, { recursive: true });
    const exported: string[] = [];
    for (const u of this.listUnits()) {
      if (onlyApproved && u.review_status !== 'approved') continue;
      const bundle = this.getUnitBundle(u.unit_id);
      if (!bundle?.skillMarkdown) continue;
      const skillFolder = path.join(outDir, u.unit_id);
      fs.mkdirSync(skillFolder, { recursive: true });
      const target = path.join(skillFolder, 'SKILL.md');
      fs.writeFileSync(target, bundle.skillMarkdown, 'utf8');
      exported.push(target);
    }
    return exported;
  }

  exportShareablePack(
    outDir: string,
    options?: {
      passphrase?: string;
      onlyApproved?: boolean;
      generalizeForSharing?: boolean;
      customTerms?: string[];
    },
  ): { manifest: PackManifest; exportedUnits: number; encrypted: boolean; generalized: boolean } {
    fs.mkdirSync(outDir, { recursive: true });
    const outVault = new ExperienceVault(outDir);
    const shouldGeneralize = options?.generalizeForSharing !== false;
    let count = 0;

    for (const u of this.listUnits()) {
      if (u.privacy.level === 'private') continue;
      if (options?.onlyApproved && u.review_status !== 'approved') continue;
      const rawBundle = this.getUnitBundle(u.unit_id);
      if (!rawBundle) continue;

      let bundle = rawBundle;
      if (shouldGeneralize) {
        const redactOpts = {
          unitId: u.unit_id,
          customTerms: options?.customTerms,
          generalizeForSharing: true,
        };
        const expRes = redactText(rawBundle.experienceMarkdown, redactOpts);
        const skillRes = redactText(rawBundle.skillMarkdown, redactOpts);
        const trajRes = redactText(JSON.stringify(rawBundle.trajectory), redactOpts);
        const sumRes = redactText(rawBundle.metadata.public_preview.summary, redactOpts);
        const titleRes = redactText(rawBundle.metadata.title, redactOpts);
        const extraRedactions =
          expRes.report.summary.total_redactions +
          skillRes.report.summary.total_redactions +
          trajRes.report.summary.total_redactions;

        bundle = {
          ...rawBundle,
          metadata: {
            ...rawBundle.metadata,
            title: titleRes.redactedText,
            public_preview: {
              ...rawBundle.metadata.public_preview,
              summary: sumRes.redactedText,
            },
            privacy: {
              ...rawBundle.metadata.privacy,
              redactions_count: rawBundle.metadata.privacy.redactions_count + extraRedactions,
            },
          },
          experienceMarkdown: expRes.redactedText,
          skillMarkdown: skillRes.redactedText,
          trajectory: JSON.parse(trajRes.redactedText) as TrajectoryAsset,
          redactionReport: {
            ...rawBundle.redactionReport,
            summary: {
              total_redactions: rawBundle.redactionReport.summary.total_redactions + extraRedactions,
              by_category: {
                ...rawBundle.redactionReport.summary.by_category,
                ...expRes.report.summary.by_category,
              },
            },
            rules_triggered: [
              ...rawBundle.redactionReport.rules_triggered,
              ...expRes.report.rules_triggered,
            ],
          },
        };
      }

      if (options?.passphrase) {
        const plainPayload = Buffer.from(
          JSON.stringify({
            experienceMarkdown: bundle.experienceMarkdown,
            skillMarkdown: bundle.skillMarkdown,
            trajectory: bundle.trajectory,
          }),
          'utf8',
        );
        const { envelope, encryptedBlobHash } = encryptBufferWithPassphrase(plainPayload, options.passphrase);
        const encUnitDir = path.join(outDir, 'units', u.unit_id);
        fs.mkdirSync(encUnitDir, { recursive: true });
        const metaCopy: UnitMetadata = {
          ...bundle.metadata,
          fingerprints: {
            ...bundle.metadata.fingerprints,
            encrypted_blob_hash: encryptedBlobHash,
          },
        };
        fs.writeFileSync(path.join(encUnitDir, 'unit.json'), JSON.stringify(metaCopy, null, 2), 'utf8');
        fs.writeFileSync(
          path.join(encUnitDir, 'redaction_report.json'),
          JSON.stringify(bundle.redactionReport, null, 2),
          'utf8',
        );
        fs.writeFileSync(path.join(encUnitDir, 'payload.enc.json'), envelope, 'utf8');
      } else {
        outVault.saveUnit(bundle);
      }
      count += 1;
    }

    const manifest = outVault.rebuildManifest('MindPack Exported Experience Asset Pack');
    return {
      manifest,
      exportedUnits: count,
      encrypted: Boolean(options?.passphrase),
      generalized: shouldGeneralize,
    };
  }

  inspectPrivacyFlags(bundle: ExperienceUnitBundle, customTerms: string[] = []): PrivacyFlagItem[] {
    const combined = `${bundle.metadata.title}\n${bundle.experienceMarkdown}\n${bundle.skillMarkdown}`;
    const found = new Map<string, PrivacyFlagItem>();

    // Detect public IPs & business domains via share-mode redactor diff
    const publicIpRegex =
      /(?<![vV\d.])\b((?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})\b(?![\d.])/g;
    let ipCounter = 1;
    for (const m of combined.matchAll(publicIpRegex)) {
      const ip = m[1];
      if (
        !ip ||
        ip.startsWith('127.') ||
        ip.startsWith('10.') ||
        ip.startsWith('192.168.') ||
        ip.startsWith('169.254.') ||
        /^172\.(?:1[6-9]|2\d|3[0-1])\./.test(ip) ||
        ip === '0.0.0.0' ||
        ip === '255.255.255.255'
      ) {
        continue;
      }
      if (!found.has(ip)) {
        found.set(ip, {
          raw: ip,
          label: '公网 IP',
          category: 'public_ip',
          placeholder: `<PROXY_OR_PUBLIC_IP_${ipCounter++}>`,
        });
      }
    }

    const urlHostRegex = /\bhttps?:\/\/([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+)/g;
    let domCounter = 1;
    for (const m of combined.matchAll(urlHostRegex)) {
      const host = m[1];
      if (!host) continue;
      const check = redactText(`https://${host}`, { generalizeForSharing: true });
      if (check.report.summary.total_redactions > 0 && !found.has(host)) {
        found.set(host, {
          raw: host,
          label: '业务/测试域名',
          category: 'business_domain',
          placeholder: `<BUSINESS_DOMAIN_${domCounter++}>`,
        });
      }
    }

    let customCounter = 1;
    for (const term of customTerms) {
      const clean = term.trim();
      if (clean.length < 2) continue;
      if (combined.toLowerCase().includes(clean.toLowerCase()) && !found.has(clean)) {
        found.set(clean, {
          raw: clean,
          label: '自定义敏感词',
          category: 'custom_sensitive',
          placeholder: `<REDACTED_CUSTOM_${customCounter++}>`,
        });
      }
    }

    return Array.from(found.values());
  }

  applyInlineRedaction(unitId: string, rawTerm: string, placeholder: string): ExperienceUnitBundle | null {
    const bundle = this.getUnitBundle(unitId);
    if (!bundle || !rawTerm) return null;

    const escaped = rawTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'gi');
    let count = 0;
    const replaceStr = (s: string): string =>
      s.replace(re, () => {
        count += 1;
        return placeholder;
      });

    bundle.experienceMarkdown = replaceStr(bundle.experienceMarkdown);
    bundle.skillMarkdown = replaceStr(bundle.skillMarkdown);
    bundle.metadata.title = replaceStr(bundle.metadata.title);
    bundle.metadata.public_preview.summary = replaceStr(bundle.metadata.public_preview.summary);
    bundle.trajectory = JSON.parse(replaceStr(JSON.stringify(bundle.trajectory))) as TrajectoryAsset;

    if (count > 0) {
      bundle.metadata.privacy.redactions_count += count;
      bundle.redactionReport.summary.total_redactions += count;
      bundle.redactionReport.summary.by_category.inline_manual =
        (bundle.redactionReport.summary.by_category.inline_manual ?? 0) + count;
      bundle.redactionReport.rules_triggered.push({
        rule_id: 'INLINE_USER_REDACT',
        category: 'inline_manual',
        placeholder,
        count,
        action: 'masked',
      });
      bundle.metadata.fingerprints.canonical_content_hash = computeCanonicalHash([
        bundle.metadata.title,
        bundle.experienceMarkdown,
        bundle.skillMarkdown,
      ]);
      bundle.metadata.fingerprints.simhash64 = computeSimHash64(
        `${bundle.metadata.title}\n${bundle.experienceMarkdown}`,
      );
      bundle.metadata.updated_at = new Date().toISOString();
      this.saveUnit(bundle);
    }
    return bundle;
  }

  saveTopicHandbook(handbook: TopicHandbook): string {
    const dir = path.join(this.topicsDir, handbook.topic_id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'topic.json'), JSON.stringify(handbook, null, 2), 'utf8');
    fs.writeFileSync(path.join(dir, 'handbook.md'), handbook.handbook_markdown, 'utf8');
    return dir;
  }

  listTopicHandbooks(): TopicHandbook[] {
    if (!fs.existsSync(this.topicsDir)) return [];
    const results: TopicHandbook[] = [];
    for (const entry of fs.readdirSync(this.topicsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const p = path.join(this.topicsDir, entry.name, 'topic.json');
      if (!fs.existsSync(p)) continue;
      try {
        results.push(JSON.parse(fs.readFileSync(p, 'utf8')) as TopicHandbook);
      } catch {
        // skip
      }
    }
    return results.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  migrateVaultTo(newRootDir: string): { movedUnits: number; movedTopics: number; targetDir: string } {
    const resolvedTarget = path.resolve(newRootDir);
    const resolvedCurrent = path.resolve(this.rootDir);
    if (resolvedTarget === resolvedCurrent) {
      return { movedUnits: 0, movedTopics: 0, targetDir: resolvedTarget };
    }
    fs.mkdirSync(resolvedTarget, { recursive: true });
    const targetVault = new ExperienceVault(resolvedTarget);

    let movedUnits = 0;
    for (const u of this.listUnits()) {
      const b = this.getUnitBundle(u.unit_id);
      if (b) {
        targetVault.saveUnit(b);
        movedUnits += 1;
      }
    }

    let movedTopics = 0;
    for (const t of this.listTopicHandbooks()) {
      targetVault.saveTopicHandbook(t);
      movedTopics += 1;
    }

    targetVault.rebuildManifest();
    return { movedUnits, movedTopics, targetDir: resolvedTarget };
  }
}
