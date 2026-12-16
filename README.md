# MindPack

> **Local-first, open-source AI experience asset engine.**
> Turn your scattered AI coding & knowledge-work logs (Claude Code, Codex, Cursor, Antigravity + Git) into **reusable Experience Cards, Agent Skills, pruned SFT trajectories, and high-value Human Correction Pairs (DPO)** — owned 100% by you on your own disk.

## Why MindPack?

Knowledge workers and developers generate enormously valuable problem-solving data every day when collaborating with AI tools. Today, that data either goes straight to SaaS vendors or rots inside local logs — and if an account gets banned or you switch tools, months of hard-won debugging context are lost.

MindPack solves this with a local-first pipeline:
1. **Multi-tool local ingestion**: Auto-discovers and parses **Claude Code** (`~/.claude/projects/*.jsonl`), **Codex CLI** (`~/.codex/sessions/**/*.jsonl`), **Cursor** (`state.vscdb`), **Antigravity**, and correlates **Git commits** for outcome verification.
2. **Local Privacy Gate (before any API call)**: Deterministically scans and masks API keys, private keys, JWTs, DB URIs, private IPs, emails, phones, absolute user paths, and your custom sensitive terms before sending anything to an LLM.
3. **Zero-token pruning + Cost Gate**: Strips verbose file dumps & repeated error loops locally, highlights **Human Intervention / Correction Signals**, and estimates token usage & USD cost before spending a cent of your API credits.
4. **Dual-Track Distillation (BYOK)**:
   - **Track A (Immediate personal & team reuse)**: Structured `experience.md` (Experience Card) + ready-to-use `skill.md` (Agent Skill) + local **MCP Server** so any new AI coding tool immediately inherits your past lessons.
   - **Track B (High-value structured training/eval asset)**: Pruned execution trajectory + **Human Correction Pairs** (`rejected -> human critique -> chosen`) + `redaction_report.json`.
5. **Open Asset Pack Format (`experience-asset-pack/0.1`)**: Plain Markdown + JSON files with canonical SHA-256 content fingerprints, 64-bit SimHash near-duplicate detection, pack Merkle Root, and optional local AES-256-GCM encrypted export.

## Quick Start

Requires **Node.js >= 22.0.0** (uses built-in `node:sqlite`, zero native C++ build dependencies).

```bash
npm install
npm run build
```

### 1. Launch the Local Web UI (Recommended)

```bash
npm run web
# Open http://127.0.0.1:4789
```

In the Web UI you can:
- Configure your **LLM API Key** (**Zhipu BigModel**, **DeepSeek**, OpenAI, Anthropic, Gemini, OpenRouter, Ollama, or any OpenAI-compatible endpoint) and test connectivity.
- Auto-discover your local Claude Code / Cursor / Codex / Antigravity logs, preview local redactions & estimated USD cost.
- Run a **zero-cost Dry-Run** or full **LLM Dual-Track Distillation**.
- Review & edit extracted Experience Cards, Agent Skills, and Human Correction Pairs like reviewing PRs.
- Export an encrypted or shareable standard **Experience Asset Pack** or copy the local **MCP config**.

### 2. CLI Workflow

```bash
# Configure Zhipu BigModel (GLM-5.4 / GLM-4.7-Flash)
npx tsx src/cli.ts config --provider zhipu --api-key "<YOUR_ZHIPU_KEY>" --test

# Or configure DeepSeek (V4 series: deepseek-v4-pro / deepseek-flash)
npx tsx src/cli.ts config --provider deepseek --api-key "<YOUR_DEEPSEEK_KEY>" --test

# Discover local tool log paths
npx tsx src/cli.ts discover

# Scan & estimate tokens/cost before calling LLM
npx tsx src/cli.ts scan "C:\Users\YourName\.claude\projects"

# Zero-cost dry-run verification
npx tsx src/cli.ts distill test/fixtures/claude-code-sample.jsonl --dry-run --out ./my-pack

# Full dual-track LLM distillation (limit first 3 sessions to verify quality)
npx tsx src/cli.ts distill "C:\Users\YourName\.claude\projects" --limit 3

# Search your local vault
npx tsx src/cli.ts search "zipfile encoding"

# Export shareable or AES-256-GCM encrypted Experience Asset Pack
npx tsx src/cli.ts export --out ./exported-pack --passphrase "my-secret"
```

### 3. Connect Local MCP Server to Any AI Coding Tool

Add this to Cursor, Claude Code, Antigravity, or Codex MCP settings:

```json
{
  "mcpServers": {
    "mindpack": {
      "command": "node",
      "args": ["E:/Antigravity_Project/mindpack/dist/cli.js", "mcp"]
    }
  }
}
```

Exposed MCP tools:
- `search_experiences` — search your distilled Experience Cards & Skills
- `get_experience_detail` — read full Experience Card, Skill, and Human Correction Pairs
- `list_skills` — list all distilled Agent Skills
- `get_correction_rules` — retrieve your historical human correction redlines

## Standard Experience Asset Pack Format (`experience-asset-pack/0.1`)

```text
my-vault/
├── manifest.json                 # Pack metadata, stats, Merkle Root, xchain extension hooks
└── units/
    └── exp_20261216_<hash>/      # Independent Standard Unit (individually fingerprintable & encryptable)
        ├── unit.json             # Metadata, canonical SHA-256 + SimHash64, privacy & review status
        ├── experience.md         # [Track A] Structured Experience Card
        ├── skill.md              # [Track A] Reusable Agent Skill
        ├── trajectory.json       # [Track B] Pruned trajectory + Human Correction Pairs
        └── redaction_report.json # Privacy audit log (zero sensitive plaintext)
```

## License

MIT
