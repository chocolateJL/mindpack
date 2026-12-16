# 标准经验资产包规范 & 清洗提炼样板（v0.1）

> **目标**：把散落在本地硬盘的 AI 编程 / 知识工作过程数据（首发：Claude Code、Cursor、Codex、Antigravity + Git 历史），经本地脱敏与 LLM 提炼，沉淀为**个人绝对掌控、跨工具可复用、且天然兼容未来链上确权与交易**的标准数据资产包。

---

## 一、LLM API Key 接入与防烧钱设计（核心必备模块）

本工具以 **BYOK（Bring Your Own Key）** 为核心工作模式，**接入用户自己的 LLM API Key 是内置一等公民能力**，同时保留本地模型（Ollama）作为可选零费用后端。

### 1. 支持的 Provider 与模型配置
在首次启动（CLI 向导或本地 Web UI 设置页）中，用户只需填 1 个 API Key 即可跑通；进阶用户可开启**双档模型路由**降低成本：

| 槽位 | 用途 | 推荐模型（2026-12 最新 API 模型 ID） | 说明 |
| --- | --- | --- | --- |
| `fastModel`（可选，默认同主模型） | 价值初筛、Episode 切分、标签/摘要 | `deepseek-flash` (V4.1-Flash) / `gemini-3.5-flash-lite` / `gemini-3.8-flash` / `claude-haiku-5-5` / `gpt-5-mini` / `gpt-5-nano` / 本地 Ollama | 成本低、吞吐高、大上下文，过滤无价值会话 |
| `smartModel`（主力必填） | 深度经验提炼（Track A）、人类纠偏对抽取（Track B） | `claude-sonnet-5-5` / `claude-opus-5-5` / `gpt-5.2` / `gpt-5.4` / `gemini-4-hydrogen` / `gemini-4-neon` / `deepseek-v4-pro` | 只处理通过初筛的高价值片段，保证提炼纯度 |

- **不写死模型列表**：内置上述最新推荐预设，同时支持**填完 Key 后自动拉取厂商 `/models` 接口**与**手动输入任意 Model ID**，避免后续模型迭代导致工具过时（例如旧的 `deepseek-chat` / `deepseek-reasoner`、`gemini-2.5-*`、`gpt-4o-*` 均已退役或被替代）。
- **协议兼容**：原生支持 `OpenAI-Compatible`（涵盖 OpenAI、DeepSeek、OpenRouter、OneAPI、Ollama 等）、`Anthropic`、`Google Gemini`，并充分利用 Prompt Caching / Batch 模式进一步压低批量整理成本。
- **一键联通测试**：保存 Key 前提供「测试连通性」按钮，立刻返回可用状态与延迟。

### 2. 三层防烧钱机制（面对几百个历史会话至关重要）
1. **本地零 Token 预清洗（砍掉 60%~80% 噪音）**：
   - 在调用任何 LLM 之前，本地代码先完成：剔除超长无意义文件全文 dump、折叠重复报错栈、识别无产出闲聊、按任务闭环切分。
2. **执行前 Token 与费用预估门禁**：
   - 扫描完历史日志后，Web UI 会展示每个待处理会话的体量、**预估消耗 Token 数和费用（如 `预计 85k input / 12k output ≈ \$0.28`）**。
   - 用户可以勾选单条/批量试跑，并可设置**单次运行预算上限（Max Budget）**，超限自动暂停。
3. **增量断点续跑**：
   - 已解析/已提炼的会话通过文件哈希记入本地状态库，重跑不会重复花钱。

### 3. API Key 安全与前置脱敏
- **Key 存储**：存在用户本机系统凭证库（Windows Credential Manager / macOS Keychain）或本地独立加密配置（`~/.expvault/secrets.enc`），**绝对不会写入任何资产包目录、Git 仓库或日志**；也支持环境变量（`EXPVAULT_API_KEY`）注入。
- **出站前脱敏（Privacy Gate）**：因为内容要发给外部 LLM API，**本地规则引擎会先在出站前扫描并替换** API Key、私钥、数据库连接串、内网 IP、本机绝对路径、邮箱/手机号以及用户自定义敏感词（公司名/项目代号），确认无误后再发送给模型。

---

## 二、标准经验资产包目录结构（`Experience Asset Pack v0.1`）

完全基于**开放文件格式（Markdown + JSON）**设计，不绑定任何私有数据库。用户可以直接用 VS Code / Obsidian / Git 管理，同时每个 `units/<unit-id>/` 都是一个**可独立加密、可独立验签的「标准份」**（完美对齐总设计文档的整包买断 + 按次付费）。

```text
my-experience-pack/
├── manifest.json                     # 整包清单：版本、统计、Merkle Root、各标准份指纹、链上扩展预留
└── units/
    └── exp_20261215_a1b2c3/          # 一个独立「标准份」（可单独复用、分享、加密、按次交付）
        ├── unit.json                 # 标准份元数据、质量/验证评分、规范化内容指纹、标签
        ├── experience.md             # [Track A] 结构化经验卡（给人看 + 语义检索）
        ├── skill.md                  # [Track A 衍生] 标准 Agent Skill（直接喂给新 AI 工具复用）
        ├── trajectory.json           # [Track B] 脱敏剪枝轨迹（SFT）+ 人类纠偏偏好对（DPO）
        └── redaction_report.json     # 脱敏审计报告（记录替换统计，绝不含敏感明文）
```

### 解决总设计文档中「链上指纹 vs 查重」冲突的关键设计
每个标准份同时区分两类哈希，避免“加密后无法查重”的死锁：
- **`canonical_content_hash`（明文规范化内容指纹）**：对脱敏后的核心结构化内容做规范化（去空白/时间戳差异）后算 SHA-256 + 局部敏感哈希（SimHash），用于**本地去重 & 未来链上确权查重**。
- **`encrypted_blob_hash`（密文包指纹，上链加密阶段生成）**：打包加密后对密文算 SHA-256，供未来买家下载加密文件后核对完整性。
- **`pack_merkle_root`（整包默克尔根）**：汇总所有标准份指纹，未来按次付费交付某一份时可做单份完整性校验。

---

## 三、端到端清洗与双轨提炼样板（Golden Example）

> 下面以一个真实场景演示清洗效果：**假设一段 42 轮、共 38 KB 的 Claude Code 原始日志**（混杂着报错刷屏、AI 走弯路乱改配置、包含用户的本地绝对路径和泄露的测试 Token、**开发者在第 18 轮打断并指出真正根因**、最后 `pytest` 全部通过并生成了 Git commit）。

### 清洗前（原始日志噪音概览）
- 42 轮交互，包含 14 次大文件 `Read`、6 次重复报错栈输出、AI 误判并尝试降级依赖导致连环报错；
- 含有敏感片段：`C:\Users\Emma\work\secret-proj\`、环境变量里不小心打印出的 `sk-proj-xxxx...`。

### 清洗后产出（一个完整的标准份 `units/exp_20261215_a1b2c3/`）

#### 1. `redaction_report.json`（本地前置脱敏报告）
```json
{
  "schema_version": "0.1",
  "unit_id": "exp_20261215_a1b2c3",
  "privacy_gate_passed": true,
  "user_reviewed": true,
  "summary": {
    "total_redactions": 5,
    "by_category": {
      "api_key": 1,
      "local_abs_path": 3,
      "internal_host": 1
    }
  },
  "rules_triggered": [
    { "rule_id": "SECRET_OPENAI_KEY", "placeholder": "<REDACTED_API_KEY_1>", "count": 1, "action": "masked" },
    { "rule_id": "PATH_USER_HOME", "placeholder": "<WORKSPACE_ROOT>", "count": 3, "action": "generalized" },
    { "rule_id": "NET_PRIVATE_IP", "placeholder": "<INTERNAL_HOST_1>", "count": 1, "action": "masked" }
  ]
}
```

#### 2. `experience.md`（Track A：给人读 & 给检索用的高密度经验卡）
```markdown
---
id: exp_20261215_a1b2c3
type: troubleshooting
title: Windows PowerShell 5.1 + Python zipfile 解压含中文文件名 ZIP 乱码与命令链报错排查
tags: [windows, powershell-5.1, python, zipfile, encoding, gbk]
env:
  os: Windows 11
  shell: Windows PowerShell 5.1
  runtime: Python 3.11
verification:
  status: verified
  evidence: ["shell_exit_0", "git_commit_matched"]
confidence: 0.94
---

## 触发症状
1. 在 Windows PowerShell 5.1 中使用 `&&` 拼接解压和检查命令时，直接报 `The token '&&' is not a valid statement separator`。
2. 用默认 `zipfile.ZipFile.extractall()` 解压 Windows 打包的中文 ZIP 时，文件名变成 `cp437` 乱码。

## 踩过的误区（不要这样做）
- ❌ 盲目切换系统 locale 或强制将所有文件名 `decode('utf-8')`（对未置 UTF-8 标志位的 Windows ZIP 会直接抛 `UnicodeDecodeError`）。
- ❌ 误以为把脚本改成 `Expand-Archive` 就能解决所有编码问题（部分跨平台工具打出的包仍会乱码）。

## 根因定位
ZIP 格式规范中，`flag_bits & 0x800` 用于标识文件名是否为 UTF-8 编码。未置该标志位时，Python `zipfile` 默认按 `cp437` 解码，而中文 Windows 压缩工具实际写入的是 `gbk` 字节流。

## 有效解法
1. PowerShell 5.1 使用 `;` 换行或分号分隔，并用 `$LASTEXITCODE` 检查状态，禁用 `&&`。
2. 解压时按 `flag_bits & 0x800` 分支还原编码：

```python
if not (info.flag_bits & 0x800):
    try:
        name = info.filename.encode("cp437").decode("gbk")
    except UnicodeDecodeError:
        name = info.filename.encode("cp437").decode("utf-8", errors="replace")
```

## 验证方式
解压包含多级中文目录与中文 PNG 文件名的压缩包，列出目标目录并核对中文路径可读、文件大小与原归档一致。
```

#### 3. `skill.md`（Track A 衍生：可直接喂给 Cursor / Claude Code / Antigravity / MCP 的技能规则）
```markdown
---
name: windows-zip-chinese-encoding-safe-extract
description: 当在 Windows (PowerShell 5.1 / Python) 环境下处理含中文文件名的 ZIP 归档时使用，避免 cp437 乱码与 && 语法报错。
triggers: ["zipfile", "Expand-Archive", "中文乱码", "PowerShell 5.1", "cp437"]
---

# 处理规则
1. 在 Windows PowerShell 5.1 中**禁止使用 `&&` / `||`**，改用换行或 `;` 配合 `$LASTEXITCODE` 检查。
2. 用 Python `zipfile` 解压非确定来源的 ZIP 时，禁止直接调用 `extractall()`；必须先检查 `info.flag_bits & 0x800`，未置位时优先 `encode('cp437').decode('gbk')` 再回退 `utf-8`。
3. 写入前对目标路径做规范化检查，防止目录穿越（Zip Slip）。
```

#### 4. `trajectory.json`（Track B：大厂级清洗后的精简轨迹 + 人类纠偏偏好对）
```json
{
  "schema_version": "0.1",
  "unit_id": "exp_20261215_a1b2c3",
  "source": {
    "tool": "claude_code",
    "original_turns": 42,
    "pruned_turns": 6,
    "compression_ratio": 0.86
  },
  "outcome": {
    "resolved": true,
    "verification_signals": [
      { "type": "command_exit_code", "value": 0 },
      { "type": "user_confirmation", "excerpt": "文件名全部正常了，可以继续" }
    ]
  },
  "pruned_trajectory": [
    { "step": 1, "role": "user", "intent": "report_issue", "content": "解压 <WORKSPACE_ROOT>/archive.zip 时中文文件名全是乱码，而且刚才的命令在 PowerShell 报错。" },
    { "step": 2, "role": "assistant", "action": "tool_call", "tool": "bash", "summary": "检查归档 header 的 flag_bits 与原始 filename 字节" },
    { "step": 3, "role": "assistant", "action": "edit_code", "summary": "按 flag_bits & 0x800 分支做 cp437->gbk 还原并逐个写出文件" },
    { "step": 4, "role": "assistant", "action": "verify", "summary": "验证解压后中文目录与图片路径均可读且字节数一致，退出码 0" }
  ],
  "correction_pairs": [
    {
      "pair_id": "corr_01",
      "turn_index_original": 18,
      "category": "wrong_root_cause_fix",
      "context_summary": "Python zipfile 解压中文 ZIP 出现 cp437 乱码",
      "rejected_action": {
        "role": "assistant",
        "summary": "试图直接对所有 info.filename 强制 .encode('cp437').decode('utf-8')，并建议修改 Windows 系统区域设置"
      },
      "human_intervention": {
        "role": "user",
        "critique": "别动系统区域设置，也不要盲目强转 utf-8，Windows 打的包没设 UTF-8 flag 时通常是 GBK，要看 flag_bits 先判断。"
      },
      "chosen_action": {
        "role": "assistant",
        "summary": "检查 (info.flag_bits & 0x800)，未置位时优先尝试 cp437->gbk 解码，失败再回退 utf-8"
      },
      "value_score": 0.95
    }
  ]
}
```

#### 5. `unit.json` 与 `manifest.json`（元数据、指纹与链上预留契约）
```json
// units/exp_20261215_a1b2c3/unit.json
{
  "schema_version": "0.1",
  "unit_id": "exp_20261215_a1b2c3",
  "type": "troubleshooting",
  "title": "Windows PowerShell 5.1 + Python zipfile 解压含中文文件名 ZIP 乱码与命令链报错排查",
  "public_preview": {
    "summary": "定位并修复 Windows PowerShell 5.1 语法差异及 Python zipfile 解压 GBK 中文归档乱码问题，包含 1 组高价值人类纠偏对与可直接复用的 Agent Skill。",
    "tags": ["windows", "powershell-5.1", "python", "zipfile", "encoding"],
    "has_skill": true,
    "has_trajectory": true,
    "correction_pairs_count": 1
  },
  "quality": {
    "verified": true,
    "confidence": 0.94,
    "recurrence_count": 2
  },
  "privacy": {
    "level": "shareable_redacted",
    "redactions_count": 5,
    "user_approved": true
  },
  "fingerprints": {
    "canonical_content_hash": "sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    "simhash64": "0x4a7f9c12e8b031d5",
    "encrypted_blob_hash": null
  },
  "created_at": "2026-12-16T02:25:00Z"
}
```

```json
// manifest.json（整包清单，对齐总设计文档开放协议预留位）
{
  "spec": "experience-asset-pack/0.1",
  "pack_id": "pack_20261216_001",
  "title": "个人 AI 编程排错与工程经验包（样本）",
  "author_did": null,
  "stats": {
    "units_count": 1,
    "skills_count": 1,
    "correction_pairs_count": 1,
    "sources": ["claude_code"]
  },
  "integrity": {
    "pack_merkle_root": "sha256:3c9909afec25354d551dae21590bb26e38d53f2173b8d3dc3eee4c047e7ab1c1",
    "units": [
      {
        "unit_id": "exp_20261215_a1b2c3",
        "canonical_content_hash": "sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
        "encrypted_blob_hash": null
      }
    ]
  },
  "xchain_extension": {
    "license_mode": null,
    "trade_mode": null,
    "encryption_scheme": "xchain-keystore/1-compatible (reserved)"
  }
}
```

---

## 四、MVP 建仓与验证推进路线

1. **阶段 1（确认规范 + 建仓）**：敲定项目名称、本地独立目录路径，并在 GitHub 创建公开仓库，初始化 TypeScript Monorepo（`packages/core`、`packages/adapters`、`packages/cli`、`packages/web`、`packages/mcp`）。
2. **阶段 2（真实数据试跑验证）**：先写好 **Claude Code 适配器 + 本地前置脱敏 + BYOK LLM 提炼引擎**，用你本机真实的 1~3 个 Claude Code 历史会话跑出第一批真实标准经验资产包，一起检查：
   - 敏检有没有漏拦 / 误拦？
   - 提炼出来的 `experience.md`、`skill.md` 和 `correction_pairs` 你自己觉得值不值钱？
3. **阶段 3（补齐多工具 + 本地 Web UI + MCP）**：把 Cursor / Codex / Antigravity / Git 关联接进来，拉起本地 Web UI 卡片审阅流和本地 MCP Server，完成 MVP v0.1 闭环。
