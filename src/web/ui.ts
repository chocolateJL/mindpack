export function renderWebUiHtml(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MindPack — 本地 AI 经验资产引擎</title>
  <style>
    :root {
      --bg: #0d1117;
      --panel: #161b22;
      --panel-2: #1f2630;
      --border: #30363d;
      --text: #e6edf3;
      --muted: #8b949e;
      --accent: #58a6ff;
      --green: #3fb950;
      --amber: #d29922;
      --red: #f85149;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      background: var(--bg); color: var(--text); line-height: 1.5;
    }
    header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 24px; border-bottom: 1px solid var(--border); background: var(--panel);
      position: sticky; top: 0; z-index: 10;
    }
    .brand { font-weight: 700; font-size: 18px; display: flex; align-items: center; gap: 10px; }
    .badge { font-size: 11px; padding: 2px 8px; border-radius: 999px; background: #1f6feb33; color: var(--accent); border: 1px solid #1f6feb66; }
    nav { display: flex; gap: 8px; }
    nav button {
      background: transparent; color: var(--muted); border: 1px solid transparent;
      padding: 8px 14px; border-radius: 8px; cursor: pointer; font-size: 14px;
    }
    nav button.active { background: var(--panel-2); color: var(--text); border-color: var(--border); }
    main { max-width: 1260px; margin: 20px auto; padding: 0 20px 60px; }
    .tab { display: none; }
    .tab.active { display: block; }
    .card {
      background: var(--panel); border: 1px solid var(--border); border-radius: 12px;
      padding: 18px; margin-bottom: 16px;
    }
    .card h2, .card h3 { margin-top: 0; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .split { display: grid; grid-template-columns: 360px 1fr; gap: 16px; align-items: start; }
    label { display: block; font-size: 13px; color: var(--muted); margin-bottom: 6px; margin-top: 10px; }
    input, select, textarea {
      width: 100%; background: var(--bg); color: var(--text); border: 1px solid var(--border);
      border-radius: 8px; padding: 9px 12px; font-size: 14px; font-family: inherit;
    }
    textarea { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; min-height: 220px; }
    .btn {
      background: #238636; color: #fff; border: 1px solid #2ea043; border-radius: 8px;
      padding: 8px 14px; cursor: pointer; font-size: 14px; font-weight: 500;
    }
    .btn:hover { filter: brightness(1.1); }
    .btn.secondary { background: var(--panel-2); border-color: var(--border); color: var(--text); }
    .btn.danger { background: #da3633; border-color: #f85149; }
    .btn.blue { background: #1f6feb; border-color: #388bfd; }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .muted { color: var(--muted); font-size: 13px; }
    .pill {
      display: inline-block; font-size: 12px; padding: 2px 8px; border-radius: 999px;
      background: var(--panel-2); border: 1px solid var(--border); margin-right: 6px; margin-bottom: 4px;
    }
    .pill.green { color: var(--green); border-color: #238636; }
    .pill.amber { color: var(--amber); border-color: #9e6a03; }
    .pill.red { color: var(--red); border-color: #da3633; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 500; }
    .unit-item {
      padding: 12px; border: 1px solid var(--border); border-radius: 8px; margin-bottom: 8px;
      cursor: pointer; background: var(--bg);
    }
    .unit-item.selected { border-color: var(--accent); background: #1f6feb15; }
    pre {
      background: var(--bg); border: 1px solid var(--border); border-radius: 8px;
      padding: 12px; overflow: auto; font-size: 13px; white-space: pre-wrap; word-break: break-word;
    }
    .subtabs { display: flex; gap: 6px; margin-bottom: 12px; }
    .subtabs button {
      background: var(--bg); color: var(--muted); border: 1px solid var(--border);
      padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 13px;
    }
    .subtabs button.active { color: var(--text); border-color: var(--accent); background: #1f6feb22; }
    .status-box { padding: 10px 12px; border-radius: 8px; margin-top: 10px; font-size: 13px; background: var(--panel-2); }
    @media (max-width: 900px) { .grid-2, .split { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      MindPack <span class="badge">v0.1 Local-First</span>
    </div>
    <nav>
      <button class="active" data-tab="scan">1. 扫描与提炼</button>
      <button data-tab="vault">2. 经验资产库</button>
      <button data-tab="settings">3. LLM Key 与脱敏设置</button>
      <button data-tab="export">4. 导出与 MCP 接入</button>
    </nav>
  </header>

  <main>
    <!-- TAB 1: SCAN & DISTILL -->
    <section id="tab-scan" class="tab active">
      <div class="card">
        <h2>扫描本地 AI 编程会话（含前置脱敏与费用预估）</h2>
        <p class="muted">所有原始日志先在本地完成剪枝、脱敏与 Token/费用预估，经你确认后才会发往你配置的 LLM API。</p>
        <div id="discovered-sources" class="row" style="margin-bottom: 12px;"></div>
        <div class="grid-2">
          <div>
            <label>本地日志目录或文件路径（Claude Code / Codex / Cursor / Antigravity）</label>
            <input id="scan-path" placeholder="例如：C:\\Users\\你的用户名\\.claude\\projects" />
          </div>
          <div>
            <label>关联 Git 仓库目录（可选，用于自动匹配 Commit 做结果验证）</label>
            <input id="git-repo" placeholder="例如：D:\\my-project" />
          </div>
        </div>
        <div class="row" style="margin-top: 14px;">
          <button class="btn blue" id="btn-scan">扫描并预估费用</button>
          <span id="scan-summary" class="muted"></span>
        </div>
      </div>

      <div class="card" id="scan-results-card" style="display:none;">
        <div class="row" style="justify-content: space-between; margin-bottom: 10px;">
          <h3 style="margin:0;">待提炼会话清单</h3>
          <div class="row">
            <label style="margin:0; display:flex; align-items:center; gap:6px; width:auto;">
              <input type="checkbox" id="chk-skip-existing" checked style="width:auto;" /> 跳过已提炼
            </label>
            <label style="margin:0; display:flex; align-items:center; gap:6px; width:auto;">
              并发
              <select id="sel-concurrency" style="width:auto; padding:5px 8px;">
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3" selected>3</option>
                <option value="4">4</option>
              </select>
            </label>
            <button class="btn secondary" id="btn-distill-dry">零费用预演（Dry-Run）</button>
            <button class="btn" id="btn-distill-llm">用我的 LLM API 开始双轨提炼</button>
            <button class="btn danger" id="btn-distill-cancel" style="display:none;">中止任务</button>
          </div>
        </div>
        <div id="distill-progress-wrap" style="display:none; margin-bottom: 12px;">
          <div style="height: 8px; background: var(--bg); border: 1px solid var(--border); border-radius: 999px; overflow: hidden; margin-bottom: 8px;">
            <div id="distill-progress-bar" style="height: 100%; width: 0%; background: var(--accent); transition: width 0.3s;"></div>
          </div>
          <div id="distill-log" class="status-box" style="margin-top:0;"></div>
          <pre id="distill-live-lines" style="max-height: 180px; margin-top: 8px;"></pre>
        </div>
        <table>
          <thead>
            <tr>
              <th><input type="checkbox" id="check-all" checked /></th>
              <th>工具</th>
              <th>标题</th>
              <th>轮数</th>
              <th>特征信号</th>
              <th>本地脱敏</th>
              <th>预估 Tokens</th>
              <th>预估费用 (USD)</th>
            </tr>
          </thead>
          <tbody id="scan-tbody"></tbody>
        </table>
      </div>
    </section>

    <!-- TAB 2: VAULT REVIEW -->
    <section id="tab-vault" class="tab">
      <div class="card">
        <div class="row" style="justify-content: space-between;">
          <div class="row" style="flex:1;">
            <input id="vault-search" placeholder="搜索经验卡 / 报错信息 / 标签 / Skill..." style="max-width: 420px;" />
            <button class="btn secondary" id="btn-vault-search">搜索</button>
            <button class="btn secondary" id="btn-vault-refresh">刷新</button>
          </div>
          <div id="vault-stats" class="muted"></div>
        </div>
      </div>

      <div class="split">
        <div id="vault-list"></div>
        <div class="card" id="vault-detail">
          <p class="muted">选择左侧一条经验资产查看 Track A（经验卡 / Skill）、Track B（精简轨迹 & 人类纠偏对）以及脱敏审计报告。</p>
        </div>
      </div>
    </section>

    <!-- TAB 3: SETTINGS -->
    <section id="tab-settings" class="tab">
      <div class="card">
        <h2>LLM API Key 接入（BYOK）与双档模型路由</h2>
        <p class="muted">API Key 仅使用 AES-256-GCM 加密保存在本机 <code>~/.mindpack/secrets.enc</code>，绝不会进入任何导出资产包。</p>
        <div class="grid-2">
          <div>
            <label>模型服务商（2026-12 最新预设）</label>
            <select id="cfg-provider"></select>
            <label>Base URL</label>
            <input id="cfg-baseurl" />
            <label>API Key（留空则保留已保存的 Key）<span id="cfg-key-mask" class="pill"></span></label>
            <input id="cfg-apikey" type="password" placeholder="输入你的 API Key（智谱 / DeepSeek / OpenAI / Claude / Gemini...）" />
            <div class="row" style="margin-top: 10px;">
              <button class="btn secondary" id="btn-test-conn">测试连通性</button>
              <button class="btn secondary" id="btn-fetch-models">拉取 /models 列表</button>
            </div>
            <div id="cfg-test-result" class="status-box" style="display:none;"></div>
          </div>
          <div>
            <label>初筛快模型（fastModel — 可自由填任意 Model ID）</label>
            <input id="cfg-fast-model" list="model-suggestions" />
            <label>主力深提炼模型（smartModel — Track A + Track B）</label>
            <input id="cfg-smart-model" list="model-suggestions" />
            <datalist id="model-suggestions"></datalist>
            <label>单次批量运行预算上限（USD，超限自动暂停）</label>
            <input id="cfg-budget" type="number" step="0.1" min="0.05" />
            <label>自定义敏感词（逗号分隔，例如公司名、客户名、内部代号）</label>
            <input id="cfg-redact-terms" placeholder="例如：AcmeCorp, ProjectX, 内部代号" />
            <label>本地资产库目录（Vault Path）</label>
            <input id="cfg-vault-dir" />
          </div>
        </div>
        <div class="row" style="margin-top: 16px;">
          <button class="btn" id="btn-save-cfg">保存配置</button>
          <span id="cfg-save-msg" class="muted"></span>
        </div>
      </div>
    </section>

    <!-- TAB 4: EXPORT & MCP -->
    <section id="tab-export" class="tab">
      <div class="grid-2">
        <div class="card">
          <h2>导出标准经验资产包 / Agent Skills</h2>
          <p class="muted">严格遵循 <code>experience-asset-pack/0.1</code> 规范（含 Merkle Root 与规范化指纹），并支持本地对称加密打包。</p>
          <label>导出目标目录</label>
          <input id="exp-outdir" placeholder="例如：E:\\Antigravity_Project\\mindpack\\exported-pack" />
          <label>加密口令（留空则导出明文脱敏包；填写则用 AES-256-GCM 加密每份标准单元）</label>
          <input id="exp-passphrase" type="password" placeholder="可选：设置打包加密口令" />
          <div class="row" style="margin-top: 12px;">
            <label style="margin:0; display:flex; align-items:center; gap:6px; width:auto;">
              <input type="checkbox" id="exp-only-approved" style="width:auto;" /> 仅导出已审阅通过 (Approved) 的单元
            </label>
            <label style="margin:0; display:flex; align-items:center; gap:6px; width:auto;">
              <input type="checkbox" id="exp-generalize" checked style="width:auto;" /> 外发深度泛化脱敏（自动替换公网 IP 与非公开业务域名）
            </label>
          </div>
          <div class="row" style="margin-top: 14px;">
            <button class="btn blue" id="btn-export-pack">导出标准经验资产包</button>
            <button class="btn secondary" id="btn-export-skills">仅导出 SKILL.md 合集</button>
          </div>
          <div id="exp-result" class="status-box" style="display:none;"></div>
        </div>

        <div class="card">
          <h2>本地 MCP 接入（换账号/换工具立刻复用经验）</h2>
          <p class="muted">把下面这段配置添加到你的 Cursor、Claude Code、Antigravity 或 Codex MCP 配置中，新工具就能直接检索你本地沉淀的排错卡与避坑红线：</p>
          <pre id="mcp-snippet"></pre>
        </div>
      </div>
    </section>
  </main>

  <script>
    const state = {
      presets: {},
      config: null,
      scanned: [],
      units: [],
      selectedUnitId: null,
      activeSubtab: 'experience',
    };

    async function api(path, opts = {}) {
      const res = await fetch(path, {
        headers: { 'Content-Type': 'application/json' },
        ...opts,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
      return data;
    }

    document.querySelectorAll('nav button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('nav button').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
        if (btn.dataset.tab === 'vault') loadVault();
      });
    });

    async function init() {
      const info = await api('/api/config');
      state.presets = info.presets;
      state.config = info.config;

      const sel = document.getElementById('cfg-provider');
      sel.innerHTML = '';
      for (const p of Object.values(info.presets)) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        sel.appendChild(opt);
      }
      sel.value = info.config.provider;
      document.getElementById('cfg-baseurl').value = info.config.baseUrl;
      document.getElementById('cfg-fast-model').value = info.config.fastModel;
      document.getElementById('cfg-smart-model').value = info.config.smartModel;
      document.getElementById('cfg-budget').value = info.config.maxBudgetUsd;
      document.getElementById('cfg-redact-terms').value = (info.config.customRedactTerms || []).join(', ');
      document.getElementById('cfg-vault-dir').value = info.config.vaultDir;
      document.getElementById('cfg-key-mask').textContent = info.maskedKey ? ('已配置: ' + info.maskedKey) : '未配置 Key';
      updateModelDatalist(info.config.provider);

      // Discovered local sources
      const disc = await api('/api/discover');
      const wrap = document.getElementById('discovered-sources');
      if (disc.sources.length === 0) {
        wrap.innerHTML = '<span class="muted">未在默认位置检测到工具日志，请在下方手动输入目录或文件路径。</span>';
      } else {
        wrap.innerHTML = '<span class="muted">自动发现的本机数据源：</span>';
        for (const s of disc.sources) {
          const b = document.createElement('button');
          b.className = 'btn secondary';
          b.textContent = s.tool + ' (' + s.path + ')';
          b.onclick = () => { document.getElementById('scan-path').value = s.path; };
          wrap.appendChild(b);
        }
        document.getElementById('scan-path').value = disc.sources[0].path;
      }

      document.getElementById('mcp-snippet').textContent = JSON.stringify({
        mcpServers: {
          mindpack: {
            command: 'node',
            args: [info.mcpEntryPath, 'mcp'],
          },
        },
      }, null, 2);
    }

    function updateModelDatalist(providerId, extraModels = []) {
      const dl = document.getElementById('model-suggestions');
      const preset = state.presets[providerId];
      const ids = new Set((preset?.recommendedModels || []).map((m) => m.id).concat(extraModels));
      dl.innerHTML = '';
      for (const id of ids) {
        const opt = document.createElement('option');
        opt.value = id;
        dl.appendChild(opt);
      }
    }

    document.getElementById('cfg-provider').addEventListener('change', (e) => {
      const p = state.presets[e.target.value];
      if (!p) return;
      document.getElementById('cfg-baseurl').value = p.baseUrl;
      document.getElementById('cfg-fast-model').value = p.defaultFastModel;
      document.getElementById('cfg-smart-model').value = p.defaultSmartModel;
      updateModelDatalist(p.id);
    });

    document.getElementById('btn-save-cfg').addEventListener('click', async () => {
      const provider = document.getElementById('cfg-provider').value;
      const body = {
        provider,
        protocol: state.presets[provider]?.protocol || 'openai_compatible',
        baseUrl: document.getElementById('cfg-baseurl').value.trim(),
        fastModel: document.getElementById('cfg-fast-model').value.trim(),
        smartModel: document.getElementById('cfg-smart-model').value.trim(),
        maxBudgetUsd: Number(document.getElementById('cfg-budget').value) || 2.0,
        customRedactTerms: document.getElementById('cfg-redact-terms').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
        vaultDir: document.getElementById('cfg-vault-dir').value.trim(),
        apiKey: document.getElementById('cfg-apikey').value.trim() || undefined,
      };
      const res = await api('/api/config', { method: 'POST', body });
      document.getElementById('cfg-apikey').value = '';
      document.getElementById('cfg-key-mask').textContent = res.maskedKey ? ('已配置: ' + res.maskedKey) : '未配置 Key';
      document.getElementById('cfg-save-msg').textContent = '配置已安全保存！';
    });

    document.getElementById('btn-test-conn').addEventListener('click', async () => {
      const box = document.getElementById('cfg-test-result');
      box.style.display = 'block';
      box.textContent = '正在测试连通性...';
      try {
        const res = await api('/api/test-connection', {
          method: 'POST',
          body: {
            provider: document.getElementById('cfg-provider').value,
            baseUrl: document.getElementById('cfg-baseurl').value.trim(),
            model: document.getElementById('cfg-smart-model').value.trim(),
            apiKey: document.getElementById('cfg-apikey').value.trim() || undefined,
          },
        });
        box.textContent = res.ok
          ? ('✅ 连通成功！延迟 ' + res.latencyMs + 'ms，返回: ' + res.reply)
          : ('❌ 连通失败: ' + res.error);
      } catch (e) {
        box.textContent = '❌ ' + e.message;
      }
    });

    document.getElementById('btn-fetch-models').addEventListener('click', async () => {
      const box = document.getElementById('cfg-test-result');
      box.style.display = 'block';
      box.textContent = '正在拉取 /models...';
      try {
        const res = await api('/api/models', {
          method: 'POST',
          body: {
            provider: document.getElementById('cfg-provider').value,
            baseUrl: document.getElementById('cfg-baseurl').value.trim(),
            apiKey: document.getElementById('cfg-apikey').value.trim() || undefined,
          },
        });
        updateModelDatalist(document.getElementById('cfg-provider').value, res.models);
        box.textContent = res.models.length
          ? ('✅ 拉取到 ' + res.models.length + ' 个模型，已填充到右侧下拉建议: ' + res.models.slice(0, 12).join(', '))
          : '该端点未返回 /models 列表，可直接手动输入任意 Model ID。';
      } catch (e) {
        box.textContent = '❌ ' + e.message;
      }
    });

    document.getElementById('btn-scan').addEventListener('click', async () => {
      const targetPath = document.getElementById('scan-path').value.trim();
      const gitRepo = document.getElementById('git-repo').value.trim();
      const sum = document.getElementById('scan-summary');
      sum.textContent = '正在本地扫描与脱敏预检...';
      try {
        const res = await api('/api/scan', { method: 'POST', body: { targetPath, gitRepo: gitRepo || undefined } });
        state.scanned = res.items;
        const totalCost = res.items.reduce((a, b) => a + b.estimatedCostUsd, 0);
        sum.textContent = '发现 ' + res.items.length + ' 个会话，全量预估费用约 $' + totalCost.toFixed(4);
        renderScanTable(res.items);
        document.getElementById('scan-results-card').style.display = 'block';
      } catch (e) {
        sum.textContent = '❌ ' + e.message;
      }
    });

    function renderScanTable(items) {
      const tbody = document.getElementById('scan-tbody');
      tbody.innerHTML = '';
      for (const item of items) {
        const tr = document.createElement('tr');
        const signals = [];
        if (item.alreadyDistilled) signals.push('<span class="pill green">已提炼</span>');
        if (item.hasPotentialCorrections) signals.push('<span class="pill amber">含人类纠偏信号</span>');
        if (item.hasVerificationEvidence) signals.push('<span class="pill green">有验证证据</span>');
        if (!item.recommendedToDistill) signals.push('<span class="pill red">' + (item.skipReason || '不建议') + '</span>');
        const defaultChecked = item.recommendedToDistill && !item.alreadyDistilled;
        tr.innerHTML =
          '<td><input type="checkbox" class="row-chk" value="' + item.sessionId + '" ' + (defaultChecked ? 'checked' : '') + ' /></td>' +
          '<td><span class="pill">' + item.tool + '</span></td>' +
          '<td>' + escapeHtml(item.title) + '</td>' +
          '<td>' + item.originalTurns + '</td>' +
          '<td>' + (signals.join('') || '<span class="muted">常规</span>') + '</td>' +
          '<td>' + item.redactionsPreviewCount + ' 处拦截</td>' +
          '<td>~' + item.estimatedInputTokens + '</td>' +
          '<td>$' + item.estimatedCostUsd.toFixed(5) + '</td>';
        tbody.appendChild(tr);
      }
    }

    document.getElementById('check-all').addEventListener('change', (e) => {
      document.querySelectorAll('.row-chk').forEach((c) => { c.checked = e.target.checked; });
    });

    let activeJobId = null;
    let pollTimer = null;

    async function runDistill(dryRun) {
      const selectedIds = Array.from(document.querySelectorAll('.row-chk:checked')).map((c) => c.value);
      const wrap = document.getElementById('distill-progress-wrap');
      const bar = document.getElementById('distill-progress-bar');
      const log = document.getElementById('distill-log');
      const liveLines = document.getElementById('distill-live-lines');
      const cancelBtn = document.getElementById('btn-distill-cancel');

      wrap.style.display = 'block';
      if (selectedIds.length === 0) {
        log.textContent = '请至少勾选 1 个会话。';
        return;
      }

      bar.style.width = '2%';
      log.textContent = dryRun
        ? '正在启动零费用预演任务...'
        : '正在启动并发双轨提炼任务...';
      liveLines.textContent = '';

      try {
        const started = await api('/api/distill/start', {
          method: 'POST',
          body: {
            targetPath: document.getElementById('scan-path').value.trim(),
            gitRepo: document.getElementById('git-repo').value.trim() || undefined,
            sessionIds: selectedIds,
            dryRun,
            skipExisting: document.getElementById('chk-skip-existing').checked,
            concurrency: Number(document.getElementById('sel-concurrency').value) || 3,
          },
        });
        activeJobId = started.jobId;
        cancelBtn.style.display = 'inline-block';

        if (pollTimer) clearInterval(pollTimer);
        const poll = async () => {
          if (!activeJobId) return;
          const job = await api('/api/distill/jobs/' + encodeURIComponent(activeJobId));
          const pct = job.total > 0 ? Math.round((job.processed / job.total) * 100) : 100;
          bar.style.width = pct + '%';
          log.textContent =
            '进度: ' + job.processed + ' / ' + job.total + ' (' + pct + '%) · 入库 ' + job.created.length +
            ' · 跳过 ' + job.skipped.length + ' · 失败 ' + job.failed.length +
            ' · 已估算费用 $' + job.totalCostUsd.toFixed(5) + ' · 状态: ' + job.status;
          liveLines.textContent = (job.logs || []).slice(-18).join('\\n');
          liveLines.scrollTop = liveLines.scrollHeight;

          if (job.status !== 'running') {
            clearInterval(pollTimer);
            pollTimer = null;
            cancelBtn.style.display = 'none';
            activeJobId = null;
          }
        };
        await poll();
        pollTimer = setInterval(poll, 1500);
      } catch (e) {
        log.textContent = '❌ ' + e.message;
        cancelBtn.style.display = 'none';
      }
    }

    document.getElementById('btn-distill-cancel').addEventListener('click', async () => {
      if (!activeJobId) return;
      await api('/api/distill/jobs/' + encodeURIComponent(activeJobId) + '/cancel', { method: 'POST' });
    });

    document.getElementById('btn-distill-dry').addEventListener('click', () => runDistill(true));
    document.getElementById('btn-distill-llm').addEventListener('click', () => runDistill(false));

    async function loadVault(query = '') {
      const res = await api('/api/vault' + (query ? ('?q=' + encodeURIComponent(query)) : ''));
      state.units = res.units;
      document.getElementById('vault-stats').textContent =
        '共 ' + res.manifest.stats.units_count + ' 份标准单元 · 已通过 ' + res.manifest.stats.approved_count +
        ' · 纠偏对 ' + res.manifest.stats.correction_pairs_count + ' 条';
      const list = document.getElementById('vault-list');
      list.innerHTML = '';
      if (res.units.length === 0) {
        list.innerHTML = '<div class="card muted">资产库暂无数据，请先去「1. 扫描与提炼」。</div>';
        return;
      }
      for (const u of res.units) {
        const div = document.createElement('div');
        div.className = 'unit-item' + (u.unit_id === state.selectedUnitId ? ' selected' : '');
        const statusPill =
          u.review_status === 'approved'
            ? '<span class="pill green">approved</span>'
            : u.review_status === 'rejected'
              ? '<span class="pill red">rejected</span>'
              : '<span class="pill amber">pending</span>';
        div.innerHTML =
          '<div style="font-weight:600; margin-bottom:6px;">' + escapeHtml(u.title) + '</div>' +
          '<div>' + statusPill + '<span class="pill">' + u.type + '</span><span class="pill">纠偏对:' + u.public_preview.correction_pairs_count + '</span></div>' +
          '<div class="muted" style="margin-top:4px;">' + escapeHtml(u.public_preview.summary.slice(0, 90)) + '</div>';
        div.onclick = () => selectUnit(u.unit_id);
        list.appendChild(div);
      }
      if (!state.selectedUnitId && res.units[0]) {
        selectUnit(res.units[0].unit_id);
      }
    }

    async function selectUnit(unitId) {
      state.selectedUnitId = unitId;
      document.querySelectorAll('.unit-item').forEach((el) => el.classList.remove('selected'));
      const bundle = await api('/api/vault/' + encodeURIComponent(unitId));
      renderUnitDetail(bundle);
    }

    function renderUnitDetail(b) {
      const m = b.metadata;
      const box = document.getElementById('vault-detail');
      box.innerHTML = \`
        <div class="row" style="justify-content: space-between; margin-bottom: 10px;">
          <div>
            <h3 style="margin:0 0 6px 0;">\${escapeHtml(m.title)}</h3>
            <div class="muted">ID: \${m.unit_id} · 指纹: <code>\${m.fingerprints.canonical_content_hash.slice(0, 24)}...</code></div>
          </div>
          <div class="row">
            <button class="btn" id="btn-approve">通过 (Approve)</button>
            <button class="btn secondary" id="btn-toggle-priv">隐私: \${m.privacy.level}</button>
            <button class="btn danger" id="btn-reject">拒绝</button>
          </div>
        </div>
        <div class="subtabs">
          <button class="\${state.activeSubtab === 'experience' ? 'active' : ''}" data-st="experience">Track A: 经验卡</button>
          <button class="\${state.activeSubtab === 'skill' ? 'active' : ''}" data-st="skill">Track A: Agent Skill</button>
          <button class="\${state.activeSubtab === 'trajectory' ? 'active' : ''}" data-st="trajectory">Track B: 精简轨迹 & 纠偏对 (\${b.trajectory.correction_pairs.length})</button>
          <button class="\${state.activeSubtab === 'redaction' ? 'active' : ''}" data-st="redaction">脱敏报告 (\${b.redactionReport.summary.total_redactions})</button>
        </div>
        <div id="subtab-body"></div>
      \`;

      const renderSub = () => {
        const body = document.getElementById('subtab-body');
        if (state.activeSubtab === 'experience') {
          body.innerHTML = '<textarea id="edit-exp"></textarea><div class="row" style="margin-top:8px;"><button class="btn blue" id="btn-save-exp">保存修改</button></div>';
          document.getElementById('edit-exp').value = b.experienceMarkdown;
          document.getElementById('btn-save-exp').onclick = async () => {
            await api('/api/vault/' + encodeURIComponent(m.unit_id), {
              method: 'PATCH',
              body: { experienceMarkdown: document.getElementById('edit-exp').value },
            });
            selectUnit(m.unit_id);
          };
        } else if (state.activeSubtab === 'skill') {
          body.innerHTML = '<textarea id="edit-skill"></textarea><div class="row" style="margin-top:8px;"><button class="btn blue" id="btn-save-skill">保存 Skill</button></div>';
          document.getElementById('edit-skill').value = b.skillMarkdown;
          document.getElementById('btn-save-skill').onclick = async () => {
            await api('/api/vault/' + encodeURIComponent(m.unit_id), {
              method: 'PATCH',
              body: { skillMarkdown: document.getElementById('edit-skill').value },
            });
            selectUnit(m.unit_id);
          };
        } else if (state.activeSubtab === 'trajectory') {
          body.innerHTML = '<pre>' + escapeHtml(JSON.stringify(b.trajectory, null, 2)) + '</pre>';
        } else {
          body.innerHTML = '<pre>' + escapeHtml(JSON.stringify(b.redactionReport, null, 2)) + '</pre>';
        }
      };

      box.querySelectorAll('.subtabs button').forEach((btn) => {
        btn.onclick = () => {
          state.activeSubtab = btn.dataset.st;
          box.querySelectorAll('.subtabs button').forEach((x) => x.classList.remove('active'));
          btn.classList.add('active');
          renderSub();
        };
      });

      document.getElementById('btn-approve').onclick = async () => {
        await api('/api/vault/' + encodeURIComponent(m.unit_id), {
          method: 'PATCH',
          body: { review_status: 'approved', user_approved: true },
        });
        await loadVault();
        await selectUnit(m.unit_id);
      };
      document.getElementById('btn-reject').onclick = async () => {
        await api('/api/vault/' + encodeURIComponent(m.unit_id), {
          method: 'PATCH',
          body: { review_status: 'rejected' },
        });
        await loadVault();
        await selectUnit(m.unit_id);
      };
      document.getElementById('btn-toggle-priv').onclick = async () => {
        const next = m.privacy.level === 'private' ? 'shareable_redacted' : 'private';
        await api('/api/vault/' + encodeURIComponent(m.unit_id), {
          method: 'PATCH',
          body: { privacy_level: next },
        });
        await loadVault();
        await selectUnit(m.unit_id);
      };

      renderSub();
    }

    document.getElementById('btn-vault-search').addEventListener('click', () => {
      loadVault(document.getElementById('vault-search').value.trim());
    });
    document.getElementById('btn-vault-refresh').addEventListener('click', () => loadVault());

    document.getElementById('btn-export-pack').addEventListener('click', async () => {
      const box = document.getElementById('exp-result');
      box.style.display = 'block';
      try {
        const res = await api('/api/export', {
          method: 'POST',
          body: {
            outDir: document.getElementById('exp-outdir').value.trim(),
            passphrase: document.getElementById('exp-passphrase').value || undefined,
            onlyApproved: document.getElementById('exp-only-approved').checked,
            generalizeForSharing: document.getElementById('exp-generalize').checked,
            skillsOnly: false,
          },
        });
        box.textContent = '✅ 导出成功！共 ' + res.exportedUnits + ' 份单元，泛化脱敏=' + res.generalized + '，加密=' + res.encrypted + '，Merkle Root: ' + res.merkleRoot;
      } catch (e) {
        box.textContent = '❌ ' + e.message;
      }
    });

    document.getElementById('btn-export-skills').addEventListener('click', async () => {
      const box = document.getElementById('exp-result');
      box.style.display = 'block';
      try {
        const res = await api('/api/export', {
          method: 'POST',
          body: {
            outDir: document.getElementById('exp-outdir').value.trim(),
            onlyApproved: document.getElementById('exp-only-approved').checked,
            skillsOnly: true,
          },
        });
        box.textContent = '✅ 已导出 ' + res.exportedFiles.length + ' 个 SKILL.md 文件到目标目录。';
      } catch (e) {
        box.textContent = '❌ ' + e.message;
      }
    });

    function escapeHtml(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    init();
  </script>
</body>
</html>`;
}
