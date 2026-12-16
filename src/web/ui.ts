export function renderWebUiHtml(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MindPack — 个人 AI 经验资产引擎</title>
  <style>
    :root {
      --bg: #0d1117;
      --sidebar: #11161d;
      --card: #161b22;
      --content: #0f141b;
      --border: #30363d;
      --text: #e6edf3;
      --muted: #8b949e;
      --primary: #2f81f7;
      --primary-hover: #388bfd;
      --green: #3fb950;
      --amber: #d29922;
      --red: #f85149;
      --radius: 12px;
    }
    * { box-sizing: border-box; }
    *::-webkit-scrollbar { width: 6px; height: 6px; }
    *::-webkit-scrollbar-track { background: transparent; }
    *::-webkit-scrollbar-thumb { background: #30363d; border-radius: 999px; }
    *::-webkit-scrollbar-thumb:hover { background: #484f58; }
    html, body { height: 100%; }
    body {
      margin: 0; background: var(--bg); color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      font-size: 14px; line-height: 1.55; overflow: hidden;
    }
    .app-shell { height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
    header {
      flex-shrink: 0; z-index: 20;
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      padding: 10px 20px; background: var(--card); border-bottom: 1px solid var(--border);
    }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 16px; }
    .logo {
      width: 28px; height: 28px; border-radius: 8px; background: var(--primary); color: #fff;
      display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800;
    }
    .pill {
      display: inline-flex; align-items: center; gap: 5px; font-size: 12px;
      padding: 2px 9px; border-radius: 999px; border: 1px solid var(--border); background: var(--content); color: var(--muted);
    }
    .pill.green { color: var(--green); border-color: #23863688; }
    .pill.amber { color: var(--amber); border-color: #9e6a0388; }
    .pill.red { color: var(--red); border-color: #da363388; }
    .pill.blue { color: #79c0ff; border-color: #1f6feb88; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--green); display: inline-block; }

    .body-wrap { flex: 1; display: flex; min-width: 0; min-height: 0; overflow: hidden; }
    aside {
      width: 236px; flex-shrink: 0; background: var(--sidebar); border-right: 1px solid var(--border);
      padding: 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
      overflow-y: auto;
    }
    nav { display: flex; flex-direction: column; gap: 4px; }
    .nav-btn {
      width: 100%; text-align: left; background: transparent; color: var(--muted);
      border: 1px solid transparent; border-radius: 9px; padding: 9px 12px; cursor: pointer;
      display: flex; align-items: center; justify-content: space-between; font-size: 13.5px;
    }
    .nav-btn:hover { background: var(--card); color: var(--text); }
    .nav-btn.active { background: var(--card); color: var(--text); border-color: var(--border); font-weight: 600; }
    .nav-badge {
      font-size: 11px; padding: 1px 7px; border-radius: 999px;
      background: var(--primary); color: #fff; font-weight: 600;
    }
    .nav-badge.muted { background: var(--content); color: var(--muted); border: 1px solid var(--border); }

    main {
      flex: 1; min-width: 0; min-height: 0; padding: 16px 22px;
      display: flex; flex-direction: column; overflow-y: auto;
    }
    .page { display: none; min-height: 0; }
    .page.active { display: flex; flex-direction: column; flex: 1; min-height: 0; }
    .page-scroll { overflow-y: auto; flex: 1; min-height: 0; padding-right: 4px; }
    .card {
      background: var(--card); border: 1px solid var(--border); border-radius: var(--radius);
      padding: 16px; margin-bottom: 14px;
    }
    .subcard {
      background: var(--content); border: 1px solid var(--border); border-radius: 10px; padding: 12px;
    }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    .split {
      display: grid; grid-template-columns: 350px 1fr; gap: 14px;
      flex: 1; min-height: 0; overflow: hidden;
    }
    .pane-col {
      display: flex; flex-direction: column; min-height: 0; overflow: hidden;
    }
    .pane-scroll {
      flex: 1; min-height: 0; overflow-y: auto; padding-right: 4px;
    }
    .detail-pane {
      margin-bottom: 0; display: flex; flex-direction: column; min-height: 0; overflow-y: auto;
    }
    .row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .between { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }

    h1 { margin: 0; font-size: 18px; }
    h2 { margin: 0; font-size: 15px; }
    h3 { margin: 0; font-size: 14px; }
    .muted { color: var(--muted); font-size: 12.5px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px; }

    input, select, textarea {
      width: 100%; background: var(--content); color: var(--text); border: 1px solid var(--border);
      border-radius: 8px; padding: 8px 11px; font-size: 13px; font-family: inherit;
    }
    textarea { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; min-height: 220px; line-height: 1.5; }
    label.field { display: block; font-size: 12px; color: var(--muted); margin: 10px 0 5px; }

    .btn {
      background: var(--primary); color: #fff; border: 1px solid var(--primary); border-radius: 8px;
      padding: 7px 13px; cursor: pointer; font-size: 13px; font-weight: 500;
    }
    .btn:hover { background: var(--primary-hover); }
    .btn.secondary { background: var(--content); border-color: var(--border); color: var(--text); }
    .btn.secondary:hover { border-color: #58a6ff; }
    .btn.danger { background: #da3633; border-color: #f85149; color: #fff; }
    .btn.sm { padding: 4px 9px; font-size: 12px; }
    .btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .link-btn { background: none; border: none; color: #58a6ff; cursor: pointer; font-size: 12px; padding: 0; }

    .list-item {
      padding: 11px 12px; border-radius: 10px; border: 1px solid var(--border);
      background: var(--card); cursor: pointer; margin-bottom: 8px;
    }
    .list-item:hover { border-color: #58a6ff88; }
    .list-item.selected { border: 2px solid var(--primary); background: #1f6feb14; }

    .tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
    .tab-btn {
      background: var(--content); color: var(--muted); border: 1px solid var(--border);
      border-radius: 8px; padding: 6px 12px; cursor: pointer; font-size: 12.5px;
    }
    .tab-btn.active { background: var(--primary); color: #fff; border-color: var(--primary); }

    pre {
      margin: 0; padding: 12px; border-radius: 9px; background: var(--content);
      border: 1px solid var(--border); font-size: 12.5px; white-space: pre-wrap; word-break: break-word;
      overflow: auto;
    }
    mark.privacy-hit {
      background: #d2992233; color: var(--text); border: 1px solid var(--amber);
      border-radius: 4px; padding: 0 4px; font-weight: 600;
    }
    .progress-track {
      height: 8px; background: var(--content); border: 1px solid var(--border);
      border-radius: 999px; overflow: hidden;
    }
    .progress-fill { height: 100%; background: var(--primary); width: 0%; transition: width 0.25s; }

    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 500; }

    .modal-backdrop {
      position: fixed; inset: 0; z-index: 50; background: rgba(0, 0, 0, 0.68);
      display: none; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-backdrop.open { display: flex; }
    .modal-box {
      background: var(--card); border: 1px solid var(--border); border-radius: 14px;
      padding: 20px; width: 100%; max-width: 620px; max-height: 88vh; overflow: auto;
    }
    .modal-box.wide { max-width: 960px; }
    kbd {
      background: var(--content); border: 1px solid var(--border); border-radius: 4px;
      padding: 1px 5px; font-size: 11px; font-family: monospace;
    }
    @media (max-width: 920px) {
      body { overflow: auto; }
      .app-shell { height: auto; min-height: 100vh; overflow: visible; }
      .body-wrap { flex-direction: column; overflow: visible; }
      aside { width: 100%; border-right: none; border-bottom: 1px solid var(--border); }
      nav { flex-direction: row; overflow-x: auto; }
      main { overflow: visible; }
      .split { overflow: visible; }
      .pane-col, .pane-scroll, .detail-pane { overflow: visible; }
      .grid-2, .grid-3, .grid-4, .split { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
<div class="app-shell">
  <!-- TOP BAR -->
  <header>
    <div class="brand">
      <div class="logo">M</div>
      <span>MindPack</span>
      <span class="pill">开源 MVP</span>
    </div>
    <div style="flex:1; max-width: 420px; min-width: 180px;">
      <input id="global-search" placeholder="搜索我的经验、历史报错、避坑红线... (Ctrl+K)" />
    </div>
    <div class="row">
      <span class="pill green"><span class="dot"></span> 100% 本地运行 · MIT 开源</span>
      <button class="btn secondary sm" id="btn-open-checkup">免 Key 资产体检</button>
    </div>
  </header>

  <div class="body-wrap">
    <!-- 3+1 SLIM SIDEBAR -->
    <aside>
      <nav>
        <button class="nav-btn active" data-page="inbox">
          <span>收件箱</span>
          <span class="nav-badge" id="nav-badge-inbox">0</span>
        </button>
        <button class="nav-btn" data-page="library">
          <span>我的资产库</span>
          <span class="nav-badge muted" id="nav-badge-library">0</span>
        </button>
        <button class="nav-btn" data-page="connect">
          <span>连接与外发</span>
          <span class="nav-badge muted" id="nav-badge-mcp">MCP</span>
        </button>
      </nav>

      <div style="display:flex; flex-direction:column; gap:8px;">
        <div class="subcard" style="font-size:12px;">
          <div class="between" style="margin-bottom:4px;">
            <span class="muted">本地资产存储目录</span>
            <div class="row" style="gap:6px;">
              <button class="link-btn" onclick="openDirPicker('settings')">修改</button>
              <button class="link-btn" onclick="openCurrentVaultFolder()">打开</button>
            </div>
          </div>
          <div id="sidebar-vault-path" class="mono" style="word-break:break-all;">加载中...</div>
        </div>
        <button class="nav-btn" data-page="settings">
          <span>模型与存储设置</span>
          <span class="muted" id="nav-provider-tag">BYOK</span>
        </button>
      </div>
    </aside>

    <!-- MAIN WORKSPACE -->
    <main>
      <!-- ================= PAGE 1: INBOX ================= -->
      <section id="page-inbox" class="page active">
        <div class="between" style="margin-bottom: 14px;">
          <div>
            <h1>收件箱 · 3 分钟清零待处理资产</h1>
            <div class="muted" style="margin-top:3px;">
              安全条目一键批量入库，含隐私风险的条目正文直接标黄高亮。快捷键：<kbd>J</kbd>/<kbd>K</kbd> 切换 · <kbd>A</kbd> 入库 · <kbd>P</kbd> 仅自用
            </div>
          </div>
          <button class="btn" id="btn-toggle-ingest">+ 扫描 / 提炼新会话</button>
        </div>

        <!-- COLLAPSIBLE INGEST & LIVE PROGRESS DRAWER -->
        <div id="ingest-drawer" class="card" style="display:none; flex-shrink:0; max-height: 46vh; overflow-y:auto;">
          <div class="between" style="margin-bottom: 10px;">
            <div>
              <h2>扫描本地 AI 编程会话（含前置脱敏与费用预估）</h2>
              <div class="muted">提炼前可点每条右侧「预览原文与脱敏」，确认干净后再花 API 费用。</div>
            </div>
            <button class="btn secondary sm" onclick="document.getElementById('ingest-drawer').style.display='none'">收起</button>
          </div>
          <div id="discovered-pills" class="row" style="margin-bottom: 10px;"></div>
          <div class="grid-2">
            <div>
              <label class="field">本地日志目录或文件路径（Claude Code / Codex / Cursor / Antigravity）</label>
              <input id="scan-path" placeholder="例如：C:\\Users\\你的用户名\\.claude\\projects" />
            </div>
            <div>
              <label class="field">关联 Git 仓库目录（可选，自动匹配 Commit 做闭环验证）</label>
              <input id="git-repo" placeholder="例如：D:\\my-project" />
            </div>
          </div>
          <div class="row" style="margin-top: 12px;">
            <button class="btn" id="btn-scan-run">扫描并预估费用</button>
            <span id="scan-status" class="muted"></span>
          </div>

          <div id="scan-table-wrap" style="display:none; margin-top: 14px; border-top: 1px solid var(--border); padding-top: 12px;">
            <div class="between" style="margin-bottom: 10px;">
              <div class="row">
                <label style="display:flex; align-items:center; gap:5px; font-size:12.5px;">
                  <input type="checkbox" id="chk-skip-existing" checked style="width:auto;" /> 增量跳过已提炼
                </label>
                <label style="display:flex; align-items:center; gap:5px; font-size:12.5px;">
                  并发
                  <select id="sel-concurrency" style="width:auto; padding:4px 8px;">
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3" selected>3 路</option>
                    <option value="4">4 路</option>
                  </select>
                </label>
              </div>
              <div class="row">
                <button class="btn secondary sm" id="btn-distill-dry">零费用预演</button>
                <button class="btn sm" id="btn-distill-llm">开始并发提炼</button>
                <button class="btn danger sm" id="btn-distill-cancel" style="display:none;">中止任务</button>
              </div>
            </div>

            <div id="distill-progress-wrap" style="display:none; margin-bottom: 12px;">
              <div class="between" style="margin-bottom: 5px; font-size: 12.5px;">
                <span id="distill-status-text">准备中...</span>
                <span id="distill-pct" class="mono">0%</span>
              </div>
              <div class="progress-track"><div id="distill-bar" class="progress-fill"></div></div>
              <pre id="distill-live-lines" style="max-height: 150px; margin-top: 8px;"></pre>
            </div>

            <div style="overflow-x:auto;">
              <table>
                <thead>
                  <tr>
                    <th><input type="checkbox" id="check-all" checked style="width:auto;" /></th>
                    <th>来源</th>
                    <th>标题</th>
                    <th>轮数</th>
                    <th>信号与状态</th>
                    <th>脱敏预检</th>
                    <th>预估费用</th>
                    <th style="text-align:right;">预览</th>
                  </tr>
                </thead>
                <tbody id="scan-tbody"></tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- TRIAGE 3 BUCKETS -->
        <div class="grid-3" style="margin-bottom: 12px; flex-shrink:0;">
          <div class="card" style="margin-bottom:0; display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
            <div>
              <div class="between">
                <span style="color:var(--green); font-weight:600; font-size:13px;">● 安全无敏感残留</span>
                <span id="bucket-safe-count" class="mono" style="font-weight:700;">0 条</span>
              </div>
              <div class="muted" style="margin-top:4px;">已通过本地脱敏检查，无公网 IP 或私有业务域名残留。</div>
            </div>
            <button class="btn sm" id="btn-batch-approve">一键全部入库</button>
          </div>

          <div class="card" style="margin-bottom:0; border-color: var(--amber); display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
            <div>
              <div class="between">
                <span style="color:var(--amber); font-weight:600; font-size:13px;">● 需扫一眼隐私确认</span>
                <span id="bucket-flag-count" class="mono" style="font-weight:700;">0 条</span>
              </div>
              <div class="muted" style="margin-top:4px;">检测到公网 IP、业务域名或自定义词，下方正文直接标黄高亮。</div>
            </div>
            <div class="muted">↓ 点击下方卡片一键替换或标私密</div>
          </div>

          <div class="card" style="margin-bottom:0; display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
            <div>
              <div class="between">
                <span style="color:#79c0ff; font-weight:600; font-size:13px;">● 发现可合成专题手册</span>
                <span id="bucket-topic-count" class="mono" style="font-weight:700;">0 组</span>
              </div>
              <div id="bucket-topic-desc" class="muted" style="margin-top:4px;">自动识别同专题多篇经验，支持一键聚合去重。</div>
            </div>
            <button class="btn secondary sm" id="btn-jump-topics">前往专题合成 →</button>
          </div>
        </div>

        <!-- FLAGGED TRIAGE WORKBENCH -->
        <div class="split">
          <div id="inbox-list" class="pane-scroll"></div>
          <div class="card detail-pane" id="inbox-detail">
            <div class="muted">正在加载收件箱...</div>
          </div>
        </div>
      </section>

      <!-- ================= PAGE 2: LIBRARY ================= -->
      <section id="page-library" class="page">
        <div class="between" style="margin-bottom: 12px; flex-shrink:0;">
          <div>
            <h1>我的资产库 · 永久属于你的经验复利</h1>
            <div id="library-stats" class="muted" style="margin-top:3px;">开放 Markdown + JSON 存储在你的本机目录。</div>
          </div>
          <div class="row">
            <button class="tab-btn active" id="lib-mode-items" onclick="setLibMode('items')">按单条经验</button>
            <button class="tab-btn" id="lib-mode-topics" onclick="setLibMode('topics')">按专题手册</button>
          </div>
        </div>

        <!-- SINGLE ITEMS VIEW -->
        <div id="lib-items-view" class="split">
          <div class="pane-col">
            <div class="row" style="margin-bottom: 8px; flex-shrink:0;">
              <input id="lib-search" placeholder="过滤标题、标签、正文..." style="flex:1;" />
              <button class="btn secondary sm" onclick="loadLibrary()">刷新</button>
            </div>
            <div id="lib-list" class="pane-scroll"></div>
          </div>
          <div class="card detail-pane" id="lib-detail">
            <div class="muted">选择左侧一条经验，查看「经验正文」「给 AI 用的技能规则」「我的避坑红线」与「本地文件预览 (5)」。</div>
          </div>
        </div>

        <!-- TOPICS VIEW -->
        <div id="lib-topics-view" class="page-scroll" style="display:none;">
          <div class="card">
            <div class="between" style="margin-bottom: 10px;">
              <div>
                <h2>AI 发现的可合成专题分组</h2>
                <div class="muted">把同一主题的零散经验合成一份去重、结构化的体系化实战手册（存入 vault/topics/）。</div>
              </div>
              <button class="btn secondary sm" onclick="loadTopics()">重新聚类</button>
            </div>
            <div id="topic-suggestions-list" class="grid-2"></div>
          </div>

          <div class="card">
            <h2 style="margin-bottom: 10px;">已合成的专题手册</h2>
            <div id="topic-handbooks-list"></div>
          </div>
        </div>
      </section>

      <!-- ================= PAGE 3: CONNECT & SHARE ================= -->
      <section id="page-connect" class="page" style="overflow-y:auto;">
        <div class="card">
          <div class="between" style="margin-bottom: 12px;">
            <div>
              <h1>一键接入我的 AI 工具（零 JSON 手动配置）</h1>
              <div class="muted" style="margin-top:3px;">开启开关即自动安全备份原配置并合并写入 MindPack MCP；账号被封或换新工具，历史经验与避坑红线立刻生效。</div>
            </div>
            <button class="btn secondary sm" onclick="loadMcpPanel()">刷新检测</button>
          </div>
          <div id="mcp-tools-grid" class="grid-2" style="margin-bottom: 14px;"></div>
          <div id="mcp-feedback" class="muted" style="margin-bottom: 10px;"></div>

          <div class="subcard">
            <div class="between" style="margin-bottom: 6px;">
              <h3>近 7 天本地复用命中记录</h3>
              <span id="mcp-hits-badge" class="pill green">0 次命中</span>
            </div>
            <div id="mcp-usage-list" class="muted">接入 Cursor / Antigravity / Claude Code 后，每次自动检索经验库都会在此记录回报明细。</div>
          </div>

          <details style="margin-top: 12px;">
            <summary class="muted" style="cursor:pointer;">查看手动 MCP JSON 配置（供其他自定义客户端使用）</summary>
            <pre id="mcp-manual-json" style="margin-top:8px;"></pre>
          </details>
        </div>

        <div class="card">
          <div class="between">
            <div style="max-width: 680px;">
              <h2>导出标准经验资产包 / Agent Skills</h2>
              <div class="muted" style="margin-top:4px;">支持一键导出 <code>SKILL.md</code> 目录，或通过 3 步打包向导执行外发深度泛化脱敏（剥离公网 IP/业务域名）与可选 AES-256-GCM 逐份加密打包。</div>
            </div>
            <div class="row">
              <button class="btn secondary" onclick="openExportWizard(true)">导出 SKILL.md 合集</button>
              <button class="btn" onclick="openExportWizard(false)">启动打包 / 外发向导 →</button>
            </div>
          </div>
        </div>
      </section>

      <!-- ================= PAGE 4: SETTINGS (PURE OPEN-SOURCE) ================= -->
      <section id="page-settings" class="page" style="overflow-y:auto;">
        <div class="card">
          <h1>模型 API 设置（BYOK · 仅加密保存于本机）</h1>
          <div class="muted" style="margin-top:3px;">只需填 1 个 API Key 即可启动，默认自动匹配该厂商最优双档模型；Key 绝不会写入任何导出资产包或 Git 仓库。</div>
          <div class="grid-2" style="margin-top: 10px;">
            <div>
              <label class="field">模型服务商（2026-12 最新预设）</label>
              <select id="cfg-provider"></select>
              <label class="field">Base URL</label>
              <input id="cfg-baseurl" />
            </div>
            <div>
              <label class="field">API Key <span id="cfg-key-mask" class="pill">未配置</span></label>
              <div class="row">
                <input id="cfg-apikey" type="password" placeholder="粘贴 API Key（留空则保留已保存的 Key）" style="flex:1;" />
                <button class="btn secondary sm" id="btn-test-conn">测试连通</button>
                <button class="btn secondary sm" id="btn-fetch-models">拉取模型</button>
              </div>
              <div id="cfg-test-result" class="muted" style="margin-top:8px;"></div>
            </div>
          </div>

          <details style="margin-top: 12px; border-top: 1px solid var(--border); padding-top: 10px;">
            <summary class="muted" style="cursor:pointer;">展开高级模型路由：自定义初筛快模型 / 主力深提炼模型与单次预算上限</summary>
            <div class="grid-3" style="margin-top: 8px;">
              <div>
                <label class="field">初筛快模型 (fastModel)</label>
                <input id="cfg-fast-model" list="model-suggestions" />
              </div>
              <div>
                <label class="field">主力深提炼模型 (smartModel)</label>
                <input id="cfg-smart-model" list="model-suggestions" />
              </div>
              <div>
                <label class="field">单次运行预算上限 (USD)</label>
                <input id="cfg-budget" type="number" step="0.1" min="0.05" />
              </div>
            </div>
            <datalist id="model-suggestions"></datalist>
          </details>
        </div>

        <div class="card">
          <h2>本地资产存储目录与隐私词库</h2>
          <div class="muted" style="margin-top:3px;">所有提炼出的经验卡、Skill、避坑红线与脱敏报告全部以开放格式保存在下方目录。</div>
          <div class="grid-2" style="margin-top: 8px;">
            <div>
              <label class="field">本地资产库目录（Vault Path）</label>
              <div class="row">
                <input id="cfg-vault-dir" class="mono" style="flex:1;" />
                <button class="btn secondary sm" onclick="openDirPicker('settings')">选择目录…</button>
                <button class="btn secondary sm" onclick="openCurrentVaultFolder()">打开目录</button>
              </div>
              <label style="display:flex; align-items:center; gap:6px; margin-top:8px; font-size:12.5px; color:var(--muted);">
                <input type="checkbox" id="chk-migrate-vault" checked style="width:auto;" /> 更改目录时，自动迁移现有经验资产到新目录
              </label>
            </div>
            <div>
              <label class="field">全局自定义敏感词（逗号分隔：公司名 / 客户名 / 内部项目代号）</label>
              <input id="cfg-redact-terms" placeholder="例如：咪咕, 希慎广场, Vivix" />
            </div>
          </div>
          <div class="row" style="margin-top: 14px;">
            <button class="btn" id="btn-save-cfg">保存全部设置</button>
            <span id="cfg-save-msg" class="muted"></span>
          </div>
        </div>
      </section>
    </main>
  </div>
</div>

<!-- ================= MODAL 1: ZERO-KEY ASSET CHECKUP & ONBOARDING ================= -->
<div id="modal-onboarding" class="modal-backdrop">
  <div class="modal-box">
    <div class="between" style="margin-bottom: 12px;">
      <span class="pill blue" id="ob-badge">第 1 / 3 步 · 免 Key 资产体检</span>
      <button class="link-btn" onclick="closeModal('modal-onboarding')">关闭进入工作台 ✕</button>
    </div>

    <div id="ob-step-1">
      <h1 style="margin-bottom:6px;">本机沉睡 AI 经验资产体检</h1>
      <div class="muted" style="margin-bottom:12px;">零联网、免 API Key，仅在本机只读扫描已发现的 AI 工具历史目录：</div>
      <div id="ob-checkup-body" class="subcard" style="margin-bottom:12px;">正在本机扫描，请稍候...</div>
      <div class="row" style="justify-content:space-between;">
        <button class="btn secondary" id="btn-ob-preview-raw" disabled>预览扫描到的原始数据与脱敏对比</button>
        <button class="btn" onclick="goObStep(2)">下一步：配置 Key 与存储目录 →</button>
      </div>
    </div>

    <div id="ob-step-2" style="display:none;">
      <h1 style="margin-bottom:6px;">填入 1 个 API Key 并选择资产保存目录</h1>
      <div class="muted" style="margin-bottom:10px;">系统自动匹配最优双档模型；所有数据落盘在你指定的本地文件夹。</div>
      <label class="field">模型服务商</label>
      <select id="ob-provider"></select>
      <label class="field">API Key <span id="ob-key-hint" class="pill"></span></label>
      <input id="ob-apikey" type="password" placeholder="粘贴 API Key（如已配置可留空直接下一步）" />
      <label class="field">本地资产存储目录</label>
      <div class="row">
        <input id="ob-vault-dir" class="mono" style="flex:1;" />
        <button class="btn secondary sm" onclick="openDirPicker('onboarding')">选择目录…</button>
      </div>
      <div class="between" style="margin-top: 16px;">
        <button class="btn secondary" onclick="goObStep(1)">上一步</button>
        <button class="btn" id="btn-ob-save-next">保存并进入试跑最值钱的 3 条 →</button>
      </div>
    </div>

    <div id="ob-step-3" style="display:none;">
      <h1 style="margin-bottom:6px;">一键抢救最值钱的 3 条历史会话</h1>
      <div id="ob-top3-list" class="subcard" style="margin: 10px 0;"></div>
      <div id="ob-run-progress" style="display:none; margin: 10px 0;">
        <div class="between" style="font-size:12px; margin-bottom:4px;"><span id="ob-run-text">启动中...</span><span id="ob-run-pct" class="mono">0%</span></div>
        <div class="progress-track"><div id="ob-run-bar" class="progress-fill"></div></div>
        <pre id="ob-run-log" style="max-height:130px; margin-top:6px;"></pre>
      </div>
      <div class="between" style="margin-top: 14px;">
        <button class="btn secondary" onclick="closeModal('modal-onboarding')">稍后再跑，先看工作台</button>
        <button class="btn" id="btn-ob-run-top3">开始提炼这 3 条</button>
      </div>
    </div>
  </div>
</div>

<!-- ================= MODAL 2: RAW vs REDACTED SIDE-BY-SIDE PREVIEW ================= -->
<div id="modal-raw-preview" class="modal-backdrop">
  <div class="modal-box wide">
    <div class="between" style="margin-bottom: 10px;">
      <div>
        <h2>原始数据与本地脱敏对比预览（发往 LLM 前的真实文本）</h2>
        <div id="raw-prev-path" class="mono muted" style="margin-top:2px;"></div>
      </div>
      <button class="btn secondary sm" onclick="closeModal('modal-raw-preview')">关闭 ✕</button>
    </div>
    <div id="raw-prev-stats" class="subcard row" style="margin-bottom: 10px; font-size: 12.5px;"></div>
    <div class="grid-2">
      <div>
        <div style="font-size:12px; font-weight:600; color:var(--amber); margin-bottom:6px;">左侧：硬盘原始对话（仅留本机，不直接外发）</div>
        <pre id="raw-prev-left" style="height: 360px;"></pre>
      </div>
      <div>
        <div style="font-size:12px; font-weight:600; color:var(--green); margin-bottom:6px;">右侧：本地前置脱敏 &amp; 人类主干剪枝后文本（实际送给 LLM）</div>
        <pre id="raw-prev-right" style="height: 360px;"></pre>
      </div>
    </div>
  </div>
</div>

<!-- ================= MODAL 3: REAL LOCAL DIRECTORY PICKER ================= -->
<div id="modal-dir-picker" class="modal-backdrop">
  <div class="modal-box">
    <div class="between" style="margin-bottom: 10px;">
      <h2>选择本机资产存储目录</h2>
      <button class="btn secondary sm" onclick="closeModal('modal-dir-picker')">关闭 ✕</button>
    </div>
    <div class="row" style="margin-bottom: 8px;">
      <button class="btn secondary sm" id="btn-dir-up">↑ 上一级</button>
      <input id="dir-picker-current" class="mono" style="flex:1;" placeholder="输入或浏览本机目录路径..." />
      <button class="btn sm" id="btn-dir-confirm">选定此目录</button>
    </div>
    <div id="dir-picker-list" class="subcard" style="max-height: 280px; overflow:auto; display:flex; flex-direction:column; gap:4px;"></div>
  </div>
</div>

<!-- ================= MODAL 4: EXPORT / PACKAGING WIZARD ================= -->
<div id="modal-export" class="modal-backdrop">
  <div class="modal-box">
    <div class="between" style="margin-bottom: 10px;">
      <h2 id="exp-modal-title">打包导出标准经验资产包</h2>
      <button class="btn secondary sm" onclick="closeModal('modal-export')">关闭 ✕</button>
    </div>
    <label class="field">导出目标目录</label>
    <div class="row">
      <input id="exp-outdir" class="mono" style="flex:1;" placeholder="例如：E:\\MindPackExport" />
      <button class="btn secondary sm" onclick="openDirPicker('export')">浏览…</button>
    </div>
    <div id="exp-pack-options">
      <label class="field">可选：逐份 AES-256-GCM 加密口令（留空则导出脱敏明文包）</label>
      <input id="exp-passphrase" type="password" placeholder="可选：设置加密口令" />
      <div style="margin-top:10px; display:flex; flex-direction:column; gap:6px; font-size:12.5px;">
        <label style="display:flex; align-items:center; gap:6px;"><input type="checkbox" id="exp-generalize" checked style="width:auto;" /> 开启外发深度泛化脱敏（自动替换公网 IP、非公开业务域名与自定义敏感词）</label>
        <label style="display:flex; align-items:center; gap:6px;"><input type="checkbox" id="exp-only-approved" style="width:auto;" /> 仅导出已审阅通过的经验单元</label>
      </div>
    </div>
    <div id="exp-feedback" class="muted" style="margin-top: 10px;"></div>
    <div class="between" style="margin-top: 14px;">
      <button class="btn secondary" onclick="closeModal('modal-export')">取消</button>
      <button class="btn" id="btn-run-export">立即导出</button>
    </div>
  </div>
</div>

<script>
  const S = {
    config: null,
    presets: {},
    hasApiKey: false,
    checkup: null,
    inbox: null,
    activeFlagIdx: 0,
    vaultUnits: [],
    libMode: 'items',
    libSelectedId: null,
    libTab: 'exp',
    libFileName: 'experience.md',
    libSharePreview: false,
    scannedItems: [],
    activeJobId: null,
    pollTimer: null,
    dirPickerTarget: 'settings',
    dirParent: null,
    exportSkillsOnly: false,
  };

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...opts,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return data;
  }

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function openModal(id) { document.getElementById(id).classList.add('open'); }
  function closeModal(id) { document.getElementById(id).classList.remove('open'); }

  function switchPage(page) {
    document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
    document.getElementById('page-' + page).classList.add('active');
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.page === page));
    if (page === 'inbox') loadInbox();
    if (page === 'library') { loadLibrary(); loadTopics(); }
    if (page === 'connect') loadMcpPanel();
  }

  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.addEventListener('click', () => switchPage(b.dataset.page));
  });

  // ===== INIT & CONFIG =====
  async function init() {
    const info = await api('/api/config');
    S.config = info.config;
    S.presets = info.presets;
    S.hasApiKey = info.hasApiKey;

    syncVaultPathUi(info.config.vaultDir);
    document.getElementById('nav-provider-tag').textContent = info.config.provider;
    document.getElementById('cfg-key-mask').textContent = info.maskedKey ? ('已配置: ' + info.maskedKey) : '未配置';
    document.getElementById('ob-key-hint').textContent = info.maskedKey ? ('已配置: ' + info.maskedKey) : '未配置';

    for (const selId of ['cfg-provider', 'ob-provider']) {
      const sel = document.getElementById(selId);
      sel.innerHTML = '';
      for (const p of Object.values(info.presets)) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        sel.appendChild(opt);
      }
      sel.value = info.config.provider;
    }

    document.getElementById('cfg-baseurl').value = info.config.baseUrl;
    document.getElementById('cfg-fast-model').value = info.config.fastModel;
    document.getElementById('cfg-smart-model').value = info.config.smartModel;
    document.getElementById('cfg-budget').value = info.config.maxBudgetUsd;
    document.getElementById('cfg-redact-terms').value = (info.config.customRedactTerms || []).join(', ');
    updateModelDatalist(info.config.provider);

    // Discovered local sources for ingest drawer
    const disc = await api('/api/discover');
    const pills = document.getElementById('discovered-pills');
    if (disc.sources.length === 0) {
      pills.innerHTML = '<span class="muted">未在默认位置检测到工具目录，请手动输入路径。</span>';
    } else {
      pills.innerHTML = '<span class="muted">本机已发现：</span>';
      for (const s of disc.sources) {
        const b = document.createElement('button');
        b.className = 'btn secondary sm';
        b.textContent = s.tool + ' (' + s.path + ')';
        b.onclick = () => { document.getElementById('scan-path').value = s.path; };
        pills.appendChild(b);
      }
      document.getElementById('scan-path').value = disc.sources[0].path;
    }

    document.getElementById('mcp-manual-json').textContent = JSON.stringify({
      mcpServers: {
        mindpack: { command: 'node', args: [info.mcpEntryPath.replace(/\\\\/g, '/'), 'mcp'] }
      }
    }, null, 2);

    await loadInbox();
    await loadMcpPanel();

    // Auto-open onboarding only if no API key AND empty vault
    if (!info.hasApiKey && info.vaultUnitsCount === 0) {
      openCheckupModal();
    }
  }

  function syncVaultPathUi(vpath) {
    document.getElementById('sidebar-vault-path').textContent = vpath;
    document.getElementById('cfg-vault-dir').value = vpath;
    document.getElementById('ob-vault-dir').value = vpath;
    if (!document.getElementById('exp-outdir').value) {
      document.getElementById('exp-outdir').value = vpath + '-export';
    }
  }

  function updateModelDatalist(providerId, extra = []) {
    const dl = document.getElementById('model-suggestions');
    const ids = new Set((S.presets[providerId]?.recommendedModels || []).map((m) => m.id).concat(extra));
    dl.innerHTML = '';
    for (const id of ids) {
      const opt = document.createElement('option');
      opt.value = id;
      dl.appendChild(opt);
    }
  }

  document.getElementById('cfg-provider').addEventListener('change', (e) => {
    const p = S.presets[e.target.value];
    if (!p) return;
    document.getElementById('cfg-baseurl').value = p.baseUrl;
    document.getElementById('cfg-fast-model').value = p.defaultFastModel;
    document.getElementById('cfg-smart-model').value = p.defaultSmartModel;
    updateModelDatalist(p.id);
  });

  document.getElementById('btn-save-cfg').addEventListener('click', async () => {
    const msg = document.getElementById('cfg-save-msg');
    msg.textContent = '正在保存...';
    try {
      const provider = document.getElementById('cfg-provider').value;
      const newVaultDir = document.getElementById('cfg-vault-dir').value.trim();
      const oldVaultDir = S.config.vaultDir;
      const res = await api('/api/config', {
        method: 'POST',
        body: {
          provider,
          baseUrl: document.getElementById('cfg-baseurl').value.trim(),
          fastModel: document.getElementById('cfg-fast-model').value.trim(),
          smartModel: document.getElementById('cfg-smart-model').value.trim(),
          maxBudgetUsd: Number(document.getElementById('cfg-budget').value) || 2.0,
          customRedactTerms: document.getElementById('cfg-redact-terms').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
          vaultDir: oldVaultDir,
          apiKey: document.getElementById('cfg-apikey').value.trim() || undefined,
        },
      });
      S.config = res.config;
      document.getElementById('cfg-apikey').value = '';
      document.getElementById('cfg-key-mask').textContent = res.maskedKey ? ('已配置: ' + res.maskedKey) : '未配置';
      document.getElementById('nav-provider-tag').textContent = provider;

      if (newVaultDir && newVaultDir !== oldVaultDir) {
        const mig = await api('/api/vault/migrate', {
          method: 'POST',
          body: {
            newVaultDir,
            migrateExisting: document.getElementById('chk-migrate-vault').checked,
          },
        });
        S.config = mig.config;
        syncVaultPathUi(mig.config.vaultDir);
        msg.textContent = '✅ 设置已保存，已迁移 ' + mig.migration.movedUnits + ' 份经验到新目录！';
      } else {
        msg.textContent = '✅ 设置已安全保存到本机！';
      }
      await loadInbox();
    } catch (e) {
      msg.textContent = '❌ ' + e.message;
    }
  });

  document.getElementById('btn-test-conn').addEventListener('click', async () => {
    const el = document.getElementById('cfg-test-result');
    el.textContent = '正在测试连通性...';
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
      el.textContent = res.ok ? ('✅ 连通成功 (' + res.latencyMs + 'ms): ' + res.reply) : ('❌ ' + res.error);
    } catch (e) {
      el.textContent = '❌ ' + e.message;
    }
  });

  document.getElementById('btn-fetch-models').addEventListener('click', async () => {
    const el = document.getElementById('cfg-test-result');
    el.textContent = '正在拉取 /models...';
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
      el.textContent = res.models.length ? ('✅ 拉取到 ' + res.models.length + ' 个模型，已填充至高级模型下拉建议') : '端点未返回模型列表，可手动输入任意 Model ID。';
    } catch (e) {
      el.textContent = '❌ ' + e.message;
    }
  });

  // ===== ZERO-KEY ONBOARDING CHECKUP =====
  document.getElementById('btn-open-checkup').addEventListener('click', openCheckupModal);

  async function openCheckupModal() {
    openModal('modal-onboarding');
    goObStep(1);
    const body = document.getElementById('ob-checkup-body');
    const prevBtn = document.getElementById('btn-ob-preview-raw');
    prevBtn.disabled = true;
    body.textContent = '正在本机只读扫描 Claude Code / Cursor / Codex / Antigravity 目录...';
    try {
      const data = await api('/api/onboarding/checkup');
      S.checkup = data;
      const toolSummary = Object.entries(data.byTool).map(([k, v]) => k + ' ' + v).join(' · ') || '暂无默认目录';
      body.innerHTML =
        '<div class="grid-3" style="text-align:center; margin-bottom:10px;">' +
          '<div class="card" style="margin:0; padding:10px;"><div style="font-size:20px; font-weight:700;">' + data.totalSessions + ' 个</div><div class="muted">发现本地会话<br/>(' + esc(toolSummary) + ')</div></div>' +
          '<div class="card" style="margin:0; padding:10px;"><div style="font-size:20px; font-weight:700; color:var(--amber);">' + data.totalCorrectionSignals + ' 次</div><div class="muted">潜在真人避坑<br/>纠偏信号</div></div>' +
          '<div class="card" style="margin:0; padding:10px;"><div style="font-size:20px; font-weight:700; color:var(--green);">' + data.totalRedactions + ' 处</div><div class="muted">本地预检自动拦截<br/>密钥 / 路径 / IP</div></div>' +
        '</div>' +
        '<div class="muted">尚未提炼的高价值会话：<strong>' + data.undistilledSessions + ' 个</strong>。所有扫描完全在本地完成，不上传任何原文。</div>';

      if (data.allSamples && data.allSamples.length > 0) {
        prevBtn.disabled = false;
        prevBtn.onclick = () => openRawPreview(data.allSamples[0].sessionId, data.allSamples[0].sourcePath);
      }

      const top3 = (data.topRecommended || []).slice(0, 3);
      const top3El = document.getElementById('ob-top3-list');
      if (top3.length === 0) {
        top3El.innerHTML = '<div class="muted">所有发现的本地会话均已提炼入库！你可以直接进入工作台查看。</div>';
        document.getElementById('btn-ob-run-top3').disabled = true;
      } else {
        document.getElementById('btn-ob-run-top3').disabled = false;
        top3El.innerHTML = top3.map((c, idx) =>
          '<div style="padding:6px 0; border-bottom:1px solid var(--border);"><strong>' + (idx + 1) + '. ' + esc(c.title) + '</strong><div class="muted">[' + c.tool + '] ' + c.originalTurns + ' 轮 · 真人纠偏信号 ' + c.correctionSignals + ' · 预估 $' + c.estimatedCostUsd.toFixed(4) + '</div></div>'
        ).join('');
      }
    } catch (e) {
      body.textContent = '扫描失败：' + e.message;
    }
  }

  function goObStep(n) {
    [1, 2, 3].forEach((i) => { document.getElementById('ob-step-' + i).style.display = i === n ? 'block' : 'none'; });
    const labels = { 1: '第 1 / 3 步 · 免 Key 资产体检', 2: '第 2 / 3 步 · 极简填 Key 与存储目录', 3: '第 3 / 3 步 · 抢救最值钱的 3 条' };
    document.getElementById('ob-badge').textContent = labels[n];
  }

  document.getElementById('btn-ob-save-next').addEventListener('click', async () => {
    const provider = document.getElementById('ob-provider').value;
    const preset = S.presets[provider];
    const keyVal = document.getElementById('ob-apikey').value.trim();
    const newVault = document.getElementById('ob-vault-dir').value.trim();
    await api('/api/config', {
      method: 'POST',
      body: {
        provider,
        baseUrl: preset ? preset.baseUrl : S.config.baseUrl,
        fastModel: preset ? preset.defaultFastModel : S.config.fastModel,
        smartModel: preset ? preset.defaultSmartModel : S.config.smartModel,
        apiKey: keyVal || undefined,
      },
    });
    if (newVault && newVault !== S.config.vaultDir) {
      const mig = await api('/api/vault/migrate', { method: 'POST', body: { newVaultDir: newVault, migrateExisting: true } });
      S.config = mig.config;
      syncVaultPathUi(mig.config.vaultDir);
    }
    goObStep(3);
  });

  document.getElementById('btn-ob-run-top3').addEventListener('click', async () => {
    const ids = (S.checkup?.topRecommended || []).slice(0, 3).map((c) => c.sessionId);
    if (ids.length === 0) return;
    document.getElementById('ob-run-progress').style.display = 'block';
    document.getElementById('btn-ob-run-top3').disabled = true;
    try {
      const started = await api('/api/distill/start', {
        method: 'POST',
        body: { sessionIds: ids, concurrency: 3, skipExisting: true, dryRun: false },
      });
      const timer = setInterval(async () => {
        const job = await api('/api/distill/jobs/' + encodeURIComponent(started.jobId));
        const pct = job.total ? Math.round((job.processed / job.total) * 100) : 100;
        document.getElementById('ob-run-bar').style.width = pct + '%';
        document.getElementById('ob-run-pct').textContent = pct + '%';
        document.getElementById('ob-run-text').textContent = '已完成 ' + job.processed + '/' + job.total + ' · 入库 ' + job.created.length + ' · $' + job.totalCostUsd.toFixed(4);
        document.getElementById('ob-run-log').textContent = (job.logs || []).join('\\n');
        if (job.status !== 'running') {
          clearInterval(timer);
          document.getElementById('btn-ob-run-top3').disabled = false;
          await loadInbox();
        }
      }, 1500);
    } catch (e) {
      document.getElementById('ob-run-text').textContent = '❌ ' + e.message;
      document.getElementById('btn-ob-run-top3').disabled = false;
    }
  });

  // ===== RAW vs REDACTED PREVIEW MODAL =====
  async function openRawPreview(sessionId, targetPath) {
    openModal('modal-raw-preview');
    document.getElementById('raw-prev-path').textContent = '正在加载原始会话并执行本地脱敏预检...';
    document.getElementById('raw-prev-left').textContent = '';
    document.getElementById('raw-prev-right').textContent = '';
    try {
      const data = await api('/api/preview-raw', { method: 'POST', body: { sessionId, targetPath } });
      document.getElementById('raw-prev-path').textContent = '源文件：' + data.sourcePath;
      document.getElementById('raw-prev-stats').innerHTML =
        '<span><strong>轮次：</strong>' + data.originalTurns + ' 轮 → 剪枝保留 ' + data.cleanedTurns + ' 轮</span>' +
        '<span><strong>真人纠偏信号：</strong>' + data.potentialCorrections + ' 处</span>' +
        '<span><strong>本地脱敏拦截：</strong>' + data.redactionReport.summary.total_redactions + ' 处</span>' +
        '<span><strong>预估费用：</strong>$' + data.estimatedCostUsd.toFixed(5) + '</span>';
      document.getElementById('raw-prev-left').textContent = data.rawTranscript;
      document.getElementById('raw-prev-right').textContent = data.redactedTranscript;
    } catch (e) {
      document.getElementById('raw-prev-path').textContent = '❌ ' + e.message;
    }
  }

  // ===== SCAN & CONCURRENT DISTILL IN INBOX DRAWER =====
  document.getElementById('btn-toggle-ingest').addEventListener('click', () => {
    const el = document.getElementById('ingest-drawer');
    el.style.display = el.style.display === 'none' ? 'block' : 'none';
  });

  document.getElementById('btn-scan-run').addEventListener('click', async () => {
    const targetPath = document.getElementById('scan-path').value.trim();
    const gitRepo = document.getElementById('git-repo').value.trim();
    const st = document.getElementById('scan-status');
    st.textContent = '正在扫描与脱敏预检...';
    try {
      const res = await api('/api/scan', { method: 'POST', body: { targetPath, gitRepo: gitRepo || undefined } });
      S.scannedItems = res.items;
      const newCount = res.items.filter((i) => !i.alreadyDistilled && i.recommendedToDistill).length;
      const totalUsd = res.items.filter((i) => !i.alreadyDistilled).reduce((a, b) => a + b.estimatedCostUsd, 0);
      st.textContent = '发现 ' + res.items.length + ' 个会话（未提炼 ' + newCount + ' 个，预估约 $' + totalUsd.toFixed(4) + '）';

      const tbody = document.getElementById('scan-tbody');
      tbody.innerHTML = '';
      for (const item of res.items) {
        const tr = document.createElement('tr');
        const sigs = [];
        if (item.alreadyDistilled) sigs.push('<span class="pill green">已提炼</span>');
        if (item.hasPotentialCorrections) sigs.push('<span class="pill amber">真人纠偏</span>');
        if (item.hasVerificationEvidence) sigs.push('<span class="pill blue">已验证</span>');
        if (!item.recommendedToDistill) sigs.push('<span class="pill red">' + esc(item.skipReason || '过短') + '</span>');
        const checked = item.recommendedToDistill && !item.alreadyDistilled;
        tr.innerHTML =
          '<td><input type="checkbox" class="row-chk" value="' + esc(item.sessionId) + '" ' + (checked ? 'checked' : '') + ' style="width:auto;" /></td>' +
          '<td><span class="pill">' + esc(item.tool) + '</span></td>' +
          '<td>' + esc(item.title) + '</td>' +
          '<td>' + item.originalTurns + '</td>' +
          '<td>' + (sigs.join(' ') || '<span class="muted">常规</span>') + '</td>' +
          '<td>' + item.redactionsPreviewCount + ' 处</td>' +
          '<td class="mono">$' + item.estimatedCostUsd.toFixed(5) + '</td>' +
          '<td style="text-align:right; white-space:nowrap;"><button class="btn secondary sm" style="white-space:nowrap;" onclick="openRawPreview(\\'' + esc(item.sessionId) + '\\', document.getElementById(\\'scan-path\\').value)">预览原文与脱敏</button></td>';
        tbody.appendChild(tr);
      }
      document.getElementById('scan-table-wrap').style.display = 'block';
    } catch (e) {
      st.textContent = '❌ ' + e.message;
    }
  });

  document.getElementById('check-all').addEventListener('change', (e) => {
    document.querySelectorAll('.row-chk').forEach((c) => { c.checked = e.target.checked; });
  });

  async function startDistillJob(dryRun) {
    const selectedIds = Array.from(document.querySelectorAll('.row-chk:checked')).map((c) => c.value);
    if (selectedIds.length === 0) return alert('请至少勾选 1 个会话。');
    document.getElementById('distill-progress-wrap').style.display = 'block';
    document.getElementById('btn-distill-cancel').style.display = 'inline-block';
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
    S.activeJobId = started.jobId;
    if (S.pollTimer) clearInterval(S.pollTimer);
    const poll = async () => {
      if (!S.activeJobId) return;
      const job = await api('/api/distill/jobs/' + encodeURIComponent(S.activeJobId));
      const pct = job.total ? Math.round((job.processed / job.total) * 100) : 100;
      document.getElementById('distill-bar').style.width = pct + '%';
      document.getElementById('distill-pct').textContent = pct + '%';
      document.getElementById('distill-status-text').textContent =
        '进度 ' + job.processed + '/' + job.total + ' · 入库 ' + job.created.length +
        ' · 跳过 ' + job.skipped.length + ' · 失败 ' + job.failed.length + ' · $' + job.totalCostUsd.toFixed(5);
      const pre = document.getElementById('distill-live-lines');
      pre.textContent = (job.logs || []).slice(-16).join('\\n');
      pre.scrollTop = pre.scrollHeight;
      if (job.status !== 'running') {
        clearInterval(S.pollTimer);
        S.pollTimer = null;
        S.activeJobId = null;
        document.getElementById('btn-distill-cancel').style.display = 'none';
        await loadInbox();
      }
    };
    await poll();
    S.pollTimer = setInterval(poll, 1500);
  }

  document.getElementById('btn-distill-dry').addEventListener('click', () => startDistillJob(true));
  document.getElementById('btn-distill-llm').addEventListener('click', () => startDistillJob(false));
  document.getElementById('btn-distill-cancel').addEventListener('click', async () => {
    if (S.activeJobId) await api('/api/distill/jobs/' + encodeURIComponent(S.activeJobId) + '/cancel', { method: 'POST' });
  });

  // ===== INBOX TRIAGE =====
  async function loadInbox() {
    const data = await api('/api/inbox');
    S.inbox = data;
    document.getElementById('nav-badge-inbox').textContent = String(data.pendingCount);
    document.getElementById('nav-badge-library').textContent = String(data.totalUnits);
    document.getElementById('bucket-safe-count').textContent = data.safePending.length + ' 条';
    document.getElementById('bucket-flag-count').textContent = data.flaggedPending.length + ' 条';
    document.getElementById('bucket-topic-count').textContent = data.topicSuggestions.length + ' 组';

    const batchBtn = document.getElementById('btn-batch-approve');
    batchBtn.disabled = data.safePending.length === 0;
    batchBtn.textContent = data.safePending.length > 0 ? ('一键全部入库 (' + data.safePending.length + ')') : '✓ 暂无待入库安全条目';

    if (data.topicSuggestions.length > 0) {
      document.getElementById('bucket-topic-desc').textContent =
        '例如：' + data.topicSuggestions.slice(0, 2).map((t) => t.suggestedTitle).join('；');
    }

    if (S.activeFlagIdx >= data.flaggedPending.length) S.activeFlagIdx = 0;
    renderInboxTriage();
  }

  document.getElementById('btn-batch-approve').addEventListener('click', async () => {
    const res = await api('/api/inbox/batch-approve', { method: 'POST', body: {} });
    await loadInbox();
    alert('✅ 已一键批量入库 ' + res.approved + ' 份安全经验单元！');
  });

  document.getElementById('btn-jump-topics').addEventListener('click', () => {
    switchPage('library');
    setLibMode('topics');
  });

  function highlightBodyWithFlags(mdText, flags) {
    let html = esc(mdText);
    for (const f of flags) {
      const target = esc(f.raw);
      html = html.split(target).join('<mark class="privacy-hit">' + target + '</mark>');
    }
    return html;
  }

  function renderInboxTriage() {
    const items = S.inbox?.flaggedPending || [];
    const listEl = document.getElementById('inbox-list');
    const detailEl = document.getElementById('inbox-detail');

    if (items.length === 0) {
      listEl.innerHTML = '<div class="card muted">暂无含公网 IP 或业务域名残留的待审阅条目。</div>';
      detailEl.innerHTML = '<div class="muted">🎉 收件箱中已没有需要人工核对敏感词的卡片！你可以点击上方「一键全部入库」，或去「我的资产库」浏览全部经验。</div>';
      return;
    }

    listEl.innerHTML = '';
    items.forEach((entry, idx) => {
      const div = document.createElement('div');
      div.className = 'list-item' + (idx === S.activeFlagIdx ? ' selected' : '');
      div.innerHTML =
        '<div style="font-weight:600; font-size:13px; margin-bottom:5px;">' + esc(entry.unit.title) + '</div>' +
        '<div class="row"><span class="pill">' + esc(entry.unit.type) + '</span><span class="pill amber">' + entry.flags.length + ' 处标黄待确认</span></div>';
      div.onclick = () => { S.activeFlagIdx = idx; renderInboxTriage(); };
      listEl.appendChild(div);
    });

    const cur = items[S.activeFlagIdx];
    const uid = cur.unit.unit_id;
    detailEl.innerHTML =
      '<div class="between" style="padding-bottom:10px; border-bottom:1px solid var(--border); margin-bottom:10px;">' +
        '<div><div class="muted">' + esc(cur.unit.type) + ' · ' + esc(uid) + '</div><h2 style="margin-top:2px;">' + esc(cur.unit.title) + '</h2></div>' +
        '<div class="row">' +
          '<button class="btn secondary sm" onclick="markInboxUnit(\\'' + esc(uid) + '\\', true)">标为仅自用 (P)</button>' +
          '<button class="btn sm" onclick="markInboxUnit(\\'' + esc(uid) + '\\', false)">确认入库 (A)</button>' +
        '</div>' +
      '</div>' +
      '<div class="subcard" style="margin-bottom:10px;">' +
        '<div class="between" style="margin-bottom:8px;"><strong>检测到 ' + cur.flags.length + ' 处可能涉及业务隐私的词（正文已标黄）：</strong>' +
          '<button class="btn sm" onclick="redactAllCurrentFlags()">一键全部替换为占位符</button>' +
        '</div>' +
        '<div class="row">' +
          cur.flags.map((f) =>
            '<div class="pill" style="color:var(--text);">' +
              esc(f.label) + ': <strong>' + esc(f.raw) + '</strong>' +
              ' <button class="link-btn" onclick="redactSingleTerm(\\'' + esc(uid) + '\\', \\'' + esc(f.raw) + '\\', \\'' + esc(f.placeholder) + '\\', false)">替换</button>' +
              ' <button class="link-btn" style="color:var(--amber);" onclick="redactSingleTerm(\\'' + esc(uid) + '\\', \\'' + esc(f.raw) + '\\', \\'' + esc(f.placeholder) + '\\', true)">+全局词库</button>' +
            '</div>'
          ).join('') +
        '</div>' +
      '</div>' +
      '<pre style="max-height: 360px; font-family: inherit;">' + highlightBodyWithFlags(cur.bundle.experienceMarkdown, cur.flags) + '</pre>';
  }

  async function redactSingleTerm(unitId, rawTerm, placeholder, addToGlobalTerms) {
    await api('/api/inbox/' + encodeURIComponent(unitId) + '/redact-term', {
      method: 'POST',
      body: { rawTerm, placeholder, addToGlobalTerms },
    });
    await loadInbox();
  }

  async function redactAllCurrentFlags() {
    const cur = S.inbox?.flaggedPending?.[S.activeFlagIdx];
    if (!cur) return;
    for (const f of cur.flags) {
      await api('/api/inbox/' + encodeURIComponent(cur.unit.unit_id) + '/redact-term', {
        method: 'POST',
        body: { rawTerm: f.raw, placeholder: f.placeholder, addToGlobalTerms: false },
      });
    }
    await loadInbox();
  }

  async function markInboxUnit(unitId, isPrivate) {
    await api('/api/vault/' + encodeURIComponent(unitId), {
      method: 'PATCH',
      body: {
        review_status: 'approved',
        user_approved: true,
        privacy_level: isPrivate ? 'private' : 'shareable_redacted',
      },
    });
    await loadInbox();
  }

  // ===== LIBRARY & 5-FILE INSPECTOR & TOPICS =====
  function setLibMode(mode) {
    S.libMode = mode;
    document.getElementById('lib-items-view').style.display = mode === 'items' ? 'grid' : 'none';
    document.getElementById('lib-topics-view').style.display = mode === 'topics' ? 'block' : 'none';
    document.getElementById('lib-mode-items').classList.toggle('active', mode === 'items');
    document.getElementById('lib-mode-topics').classList.toggle('active', mode === 'topics');
    if (mode === 'topics') loadTopics();
  }

  async function loadLibrary(queryOverride) {
    const q = queryOverride !== undefined ? queryOverride : (document.getElementById('lib-search').value || '').trim();
    const res = await api('/api/vault' + (q ? ('?q=' + encodeURIComponent(q)) : ''));
    S.vaultUnits = res.units;
    document.getElementById('nav-badge-library').textContent = String(res.manifest.stats.units_count);
    document.getElementById('library-stats').textContent =
      '共 ' + res.manifest.stats.units_count + ' 份经验 · 已审阅通过 ' + res.manifest.stats.approved_count +
      ' · 避坑红线 ' + res.manifest.stats.correction_pairs_count + ' 条 · 目录：' + res.vaultDir;

    const listEl = document.getElementById('lib-list');
    listEl.innerHTML = '';
    if (res.units.length === 0) {
      listEl.innerHTML = '<div class="card muted">资产库暂无匹配条目。</div>';
      return;
    }
    for (const u of res.units) {
      const div = document.createElement('div');
      div.className = 'list-item' + (u.unit_id === S.libSelectedId ? ' selected' : '');
      div.dataset.uid = u.unit_id;
      const badge = u.review_status === 'approved' ? '<span class="pill green">已入库</span>' : '<span class="pill amber">待审阅</span>';
      div.innerHTML =
        '<div style="font-weight:600; font-size:13px; margin-bottom:4px;">' + esc(u.title) + '</div>' +
        '<div class="row">' + badge + '<span class="pill">' + esc(u.type) + '</span><span class="pill">避坑红线 ' + u.public_preview.correction_pairs_count + '</span></div>';
      div.onclick = () => selectLibraryUnit(u.unit_id);
      listEl.appendChild(div);
    }
    if (!S.libSelectedId || !res.units.some((u) => u.unit_id === S.libSelectedId)) {
      selectLibraryUnit(res.units[0].unit_id);
    }
  }

  document.getElementById('lib-search').addEventListener('input', () => loadLibrary());

  async function selectLibraryUnit(unitId) {
    S.libSelectedId = unitId;
    document.querySelectorAll('#lib-list .list-item').forEach((el) => {
      el.classList.toggle('selected', el.dataset.uid === unitId);
    });
    const b = await api('/api/vault/' + encodeURIComponent(unitId));
    renderLibraryDetail(b);
  }

  async function renderLibraryDetail(b) {
    const m = b.metadata;
    const box = document.getElementById('lib-detail');
    let bodyHtml = '';

    if (S.libTab === 'exp') {
      let md = b.experienceMarkdown;
      if (S.libSharePreview && b.flags) {
        for (const f of b.flags) md = md.split(f.raw).join(f.placeholder);
      }
      bodyHtml =
        '<textarea id="lib-edit-exp" style="min-height:360px;">' + esc(md) + '</textarea>' +
        '<div class="row" style="margin-top:8px;"><button class="btn sm" id="btn-save-exp">保存正文修改</button></div>';
    } else if (S.libTab === 'skill') {
      bodyHtml =
        '<textarea id="lib-edit-skill" style="min-height:340px;">' + esc(b.skillMarkdown) + '</textarea>' +
        '<div class="row" style="margin-top:8px;"><button class="btn sm" id="btn-save-skill">保存技能规则</button></div>';
    } else if (S.libTab === 'redlines') {
      const pairs = b.trajectory.correction_pairs || [];
      bodyHtml = pairs.length === 0
        ? '<div class="muted">本条经验暂无记录单独的人类避坑红线。</div>'
        : pairs.map((p, i) =>
            '<div class="subcard" style="margin-bottom:8px; font-size:13px;">' +
              '<div class="between" style="margin-bottom:5px;"><strong>避坑红线 #' + (i + 1) + '</strong><span class="pill">' + esc(p.category) + '</span></div>' +
              '<div><span style="color:var(--red); font-weight:600;">AI 曾犯的错：</span>' + esc(p.rejected_action.summary) + '</div>' +
              '<div style="margin-top:4px;"><span style="color:var(--amber); font-weight:600;">我的纠正：</span>' + esc(p.human_intervention.critique) + '</div>' +
              '<div style="margin-top:4px;"><span style="color:var(--green); font-weight:600;">正确做法：</span>' + esc(p.chosen_action.summary) + '</div>' +
            '</div>'
          ).join('');
    } else if (S.libTab === 'files') {
      const fdata = await api('/api/vault/' + encodeURIComponent(m.unit_id) + '/files');
      const names = Object.keys(fdata.files);
      if (!fdata.files[S.libFileName]) S.libFileName = names[0] || 'experience.md';
      bodyHtml =
        '<div class="subcard between" style="margin-bottom:8px;">' +
          '<span class="mono muted" style="word-break:break-all;">' + esc(fdata.unitDir) + '</span>' +
          '<button class="btn secondary sm" onclick="openOsFolder(\\'' + esc(fdata.unitDir.replace(/\\\\/g, '\\\\\\\\')) + '\\')">打开所在文件夹</button>' +
        '</div>' +
        '<div class="tabs">' +
          names.map((fn) => '<button class="tab-btn ' + (S.libFileName === fn ? 'active' : '') + '" onclick="S.libFileName=\\'' + fn + '\\'; selectLibraryUnit(\\'' + esc(m.unit_id) + '\\')">' + fn + '</button>').join('') +
        '</div>' +
        '<pre style="max-height:360px;">' + esc(fdata.files[S.libFileName] || '') + '</pre>';
    }

    box.innerHTML =
      '<div class="between" style="padding-bottom:10px; border-bottom:1px solid var(--border); margin-bottom:10px;">' +
        '<div><h2 style="margin-bottom:3px;">' + esc(m.title) + '</h2><div class="muted">' + esc(m.type) + ' · ' + esc(m.privacy.level) + ' · 脱敏 ' + m.privacy.redactions_count + ' 处</div></div>' +
        '<div class="row">' +
          '<button class="btn secondary sm" onclick="S.libSharePreview=!S.libSharePreview; selectLibraryUnit(\\'' + esc(m.unit_id) + '\\')">' + (S.libSharePreview ? '视图：外发脱敏预览 → 切回自用' : '视图：自用完整版 → 外发预览') + '</button>' +
          '<button class="btn sm" onclick="approveLibUnit(\\'' + esc(m.unit_id) + '\\')">' + (m.review_status === 'approved' ? '✓ 已通过' : '标记通过') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="tabs">' +
        '<button class="tab-btn ' + (S.libTab === 'exp' ? 'active' : '') + '" onclick="S.libTab=\\'exp\\'; selectLibraryUnit(\\'' + esc(m.unit_id) + '\\')">经验正文</button>' +
        '<button class="tab-btn ' + (S.libTab === 'skill' ? 'active' : '') + '" onclick="S.libTab=\\'skill\\'; selectLibraryUnit(\\'' + esc(m.unit_id) + '\\')">给 AI 用的技能规则</button>' +
        '<button class="tab-btn ' + (S.libTab === 'redlines' ? 'active' : '') + '" onclick="S.libTab=\\'redlines\\'; selectLibraryUnit(\\'' + esc(m.unit_id) + '\\')">我的避坑红线 (' + (b.trajectory.correction_pairs || []).length + ')</button>' +
        '<button class="tab-btn ' + (S.libTab === 'files' ? 'active' : '') + '" onclick="S.libTab=\\'files\\'; selectLibraryUnit(\\'' + esc(m.unit_id) + '\\')">本地文件预览 (5)</button>' +
      '</div>' +
      bodyHtml +
      '<details style="margin-top:12px; border-top:1px solid var(--border); padding-top:8px;">' +
        '<summary class="muted" style="cursor:pointer;">高级：确权指纹与数据格式详情（SHA-256 / SimHash / DPO）</summary>' +
        '<div class="mono muted" style="margin-top:6px;">canonical_content_hash: ' + esc(m.fingerprints.canonical_content_hash) + '<br/>simhash64: ' + esc(m.fingerprints.simhash64) + '</div>' +
      '</details>';

    const saveExp = document.getElementById('btn-save-exp');
    if (saveExp) {
      saveExp.onclick = async () => {
        await api('/api/vault/' + encodeURIComponent(m.unit_id), {
          method: 'PATCH',
          body: { experienceMarkdown: document.getElementById('lib-edit-exp').value },
        });
        alert('✅ 经验正文已保存');
      };
    }
    const saveSkill = document.getElementById('btn-save-skill');
    if (saveSkill) {
      saveSkill.onclick = async () => {
        await api('/api/vault/' + encodeURIComponent(m.unit_id), {
          method: 'PATCH',
          body: { skillMarkdown: document.getElementById('lib-edit-skill').value },
        });
        alert('✅ 技能规则已保存');
      };
    }
  }

  async function approveLibUnit(unitId) {
    await api('/api/vault/' + encodeURIComponent(unitId), {
      method: 'PATCH',
      body: { review_status: 'approved', user_approved: true },
    });
    await loadLibrary();
    await selectLibraryUnit(unitId);
  }

  async function loadTopics() {
    const data = await api('/api/topics');
    const sugEl = document.getElementById('topic-suggestions-list');
    if (data.suggestions.length === 0) {
      sugEl.innerHTML = '<div class="muted">当前经验条数较少或主题较分散，暂未发现可合并的同专题分组。</div>';
    } else {
      sugEl.innerHTML = data.suggestions.map((s, idx) =>
        '<div class="subcard">' +
          '<div class="between" style="margin-bottom:6px;"><strong>' + esc(s.suggestedTitle) + '</strong><span class="pill blue">' + s.unitIds.length + ' 篇</span></div>' +
          '<div class="muted" style="margin-bottom:8px;">包含：' + s.unitTitles.slice(0, 3).map(esc).join(' · ') + (s.unitTitles.length > 3 ? ' 等' : '') + '</div>' +
          '<button class="btn sm" id="btn-syn-' + idx + '" onclick="runSynthesizeTopic(' + idx + ', ' + esc(JSON.stringify(s.unitIds)) + ', ' + esc(JSON.stringify(s.suggestedTitle)) + ')">一键合成为专题手册</button>' +
        '</div>'
      ).join('');
    }

    const hbEl = document.getElementById('topic-handbooks-list');
    if (data.handbooks.length === 0) {
      hbEl.innerHTML = '<div class="muted">尚未合成专题手册，点击上方分组的「一键合成为专题手册」即可生成。</div>';
    } else {
      hbEl.innerHTML = data.handbooks.map((h) =>
        '<details class="subcard" style="margin-bottom:10px;">' +
          '<summary style="cursor:pointer; font-weight:600;">' + esc(h.title) + ' <span class="pill green" style="margin-left:6px;">' + h.unit_ids.length + ' 篇 · 避坑红线 ' + h.correction_pairs_count + ' 条</span></summary>' +
          '<pre style="margin-top:10px; max-height:420px; font-family:inherit;">' + esc(h.handbook_markdown) + '</pre>' +
        '</details>'
      ).join('');
    }
  }

  async function runSynthesizeTopic(idx, unitIds, title) {
    const btn = document.getElementById('btn-syn-' + idx);
    if (btn) { btn.disabled = true; btn.textContent = '正在合成专题手册...'; }
    try {
      await api('/api/topics/synthesize', { method: 'POST', body: { unitIds, title, useLlm: true } });
      await loadTopics();
      alert('✅ 专题手册已合成并落盘到 vault/topics/！');
    } catch (e) {
      alert('❌ ' + e.message);
      if (btn) { btn.disabled = false; btn.textContent = '一键合成为专题手册'; }
    }
  }

  // ===== MCP AUTO-INSTALLER & USAGE =====
  async function loadMcpPanel() {
    const data = await api('/api/mcp/tools');
    const enabledCount = data.tools.filter((t) => t.enabled).length;
    document.getElementById('nav-badge-mcp').textContent = enabledCount > 0 ? ('● ' + enabledCount + ' 工具') : '未接入';

    const grid = document.getElementById('mcp-tools-grid');
    grid.innerHTML = data.tools.map((t) =>
      '<div class="subcard" style="display:flex; flex-direction:column; justify-content:space-between; gap:8px;">' +
        '<div class="between"><strong>' + esc(t.name) + '</strong>' +
          '<button class="btn sm ' + (t.enabled ? '' : 'secondary') + '" onclick="toggleMcpTool(\\'' + t.id + '\\', ' + (!t.enabled) + ')">' + (t.enabled ? '已接入 (点击关闭)' : '一键接入') + '</button>' +
        '</div>' +
        '<div class="muted">' + (t.detected ? '已检测到本机配置目录' : '将自动创建配置文件') + '</div>' +
        '<div class="mono muted" style="word-break:break-all;">' + esc(t.configPath) + '</div>' +
      '</div>'
    ).join('');

    document.getElementById('mcp-hits-badge').textContent = data.usage.length + ' 次命中';
    const uEl = document.getElementById('mcp-usage-list');
    if (data.usage.length === 0) {
      uEl.textContent = '近 7 天暂无命中记录。开启上方任意 AI 工具开关并重启该工具后，每次检索经验库都会实时显示在这里。';
    } else {
      uEl.innerHTML = data.usage.slice(0, 10).map((u) =>
        '<div style="padding:4px 0; border-bottom:1px solid var(--border);">• <strong>' + esc(u.tool) + '</strong> 检索「' + esc(u.query) + '」命中 ' + u.matchedCount + ' 条' + (u.topTitle ? (' — ' + esc(u.topTitle)) : '') + ' <span class="muted">(' + esc(u.timestamp.slice(0, 16).replace('T', ' ')) + ')</span></div>'
      ).join('');
    }
  }

  async function toggleMcpTool(toolId, enable) {
    const fb = document.getElementById('mcp-feedback');
    try {
      const res = await api('/api/mcp/toggle', { method: 'POST', body: { toolId, enable } });
      fb.textContent = (enable ? '✅ 已自动写入 MCP 配置：' : '⏹ 已从配置移除 MindPack：') + res.configPath + (res.backupPath ? ('（原配置已备份至 ' + res.backupPath + '）') : '');
      await loadMcpPanel();
    } catch (e) {
      fb.textContent = '❌ ' + e.message;
    }
  }

  // ===== REAL OS DIRECTORY BROWSER & OPEN EXPLORER =====
  async function openCurrentVaultFolder() {
    if (S.config?.vaultDir) await openOsFolder(S.config.vaultDir);
  }
  async function openOsFolder(p) {
    await api('/api/fs/open', { method: 'POST', body: { path: p } });
  }

  async function openDirPicker(target) {
    S.dirPickerTarget = target;
    openModal('modal-dir-picker');
    const seed = target === 'export'
      ? document.getElementById('exp-outdir').value.trim()
      : (S.config?.vaultDir || '');
    await browseDirs(seed || '');
  }

  async function browseDirs(dirPath) {
    const data = await api('/api/fs/dirs' + (dirPath ? ('?path=' + encodeURIComponent(dirPath)) : ''));
    S.dirParent = data.parentPath;
    document.getElementById('dir-picker-current').value = data.currentPath;
    const listEl = document.getElementById('dir-picker-list');
    listEl.innerHTML = data.entries.length === 0
      ? '<div class="muted">此目录下没有子文件夹，你可以直接点击右上角「选定此目录」。</div>'
      : data.entries.map((d) =>
          '<button class="btn secondary sm" style="text-align:left; justify-content:flex-start;" onclick="browseDirs(\\'' + esc(d.fullPath.replace(/\\\\/g, '\\\\\\\\')) + '\\')">📁 ' + esc(d.name) + '</button>'
        ).join('');
  }

  document.getElementById('btn-dir-up').addEventListener('click', () => {
    browseDirs(S.dirParent === null ? '' : S.dirParent);
  });

  document.getElementById('btn-dir-confirm').addEventListener('click', () => {
    const chosen = document.getElementById('dir-picker-current').value.trim();
    if (!chosen) return;
    if (S.dirPickerTarget === 'export') {
      document.getElementById('exp-outdir').value = chosen;
    } else if (S.dirPickerTarget === 'onboarding') {
      document.getElementById('ob-vault-dir').value = chosen;
    } else {
      document.getElementById('cfg-vault-dir').value = chosen;
    }
    closeModal('modal-dir-picker');
  });

  // ===== EXPORT WIZARD =====
  function openExportWizard(skillsOnly) {
    S.exportSkillsOnly = skillsOnly;
    document.getElementById('exp-modal-title').textContent = skillsOnly ? '导出 Agent SKILL.md 合集' : '打包导出标准经验资产包';
    document.getElementById('exp-pack-options').style.display = skillsOnly ? 'none' : 'block';
    document.getElementById('exp-feedback').textContent = '';
    openModal('modal-export');
  }

  document.getElementById('btn-run-export').addEventListener('click', async () => {
    const outDir = document.getElementById('exp-outdir').value.trim();
    const fb = document.getElementById('exp-feedback');
    if (!outDir) { fb.textContent = '请填写导出目标目录'; return; }
    fb.textContent = '正在导出...';
    try {
      const res = await api('/api/export', {
        method: 'POST',
        body: {
          outDir,
          skillsOnly: S.exportSkillsOnly,
          passphrase: document.getElementById('exp-passphrase').value || undefined,
          onlyApproved: document.getElementById('exp-only-approved').checked,
          generalizeForSharing: document.getElementById('exp-generalize').checked,
        },
      });
      fb.innerHTML = S.exportSkillsOnly
        ? ('✅ 已导出 ' + res.exportedFiles.length + ' 个 SKILL.md！ <button class="link-btn" onclick="openOsFolder(\\'' + esc(outDir.replace(/\\\\/g, '\\\\\\\\')) + '\\')">打开导出目录</button>')
        : ('✅ 已导出 ' + res.exportedUnits + ' 份单元（泛化脱敏=' + res.generalized + '，加密=' + res.encrypted + '）！ <button class="link-btn" onclick="openOsFolder(\\'' + esc(outDir.replace(/\\\\/g, '\\\\\\\\')) + '\\')">打开导出目录</button>');
    } catch (e) {
      fb.textContent = '❌ ' + e.message;
    }
  });

  // ===== GLOBAL SEARCH & KEYBOARD SHORTCUTS =====
  document.getElementById('global-search').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      switchPage('library');
      setLibMode('items');
      document.getElementById('lib-search').value = val;
      loadLibrary(val);
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.getElementById('global-search').focus();
      return;
    }
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (!document.getElementById('page-inbox').classList.contains('active')) return;
    const items = S.inbox?.flaggedPending || [];
    if (items.length === 0) return;
    const key = e.key.toLowerCase();
    if (key === 'j') { S.activeFlagIdx = Math.min(items.length - 1, S.activeFlagIdx + 1); renderInboxTriage(); }
    if (key === 'k') { S.activeFlagIdx = Math.max(0, S.activeFlagIdx - 1); renderInboxTriage(); }
    if (key === 'a') { markInboxUnit(items[S.activeFlagIdx].unit.unit_id, false); }
    if (key === 'p') { markInboxUnit(items[S.activeFlagIdx].unit.unit_id, true); }
  });

  init();
</script>
</body>
</html>`;
}
