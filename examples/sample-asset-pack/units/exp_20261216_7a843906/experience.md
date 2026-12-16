---
id: exp_20261216_7a843906
type: workflow
title: "[DryRun] 我在 Windows PowerShell 5.1 下用 Python zipfile 解压客户导出的中文压缩包 <WORKSPACE_ROOT>\\data."
tags: ["claude_code", "dry-run"]
env:
  source_tool: "claude_code"
verification:
  status: verified
  evidence: ["test_passed", "user_confirmation"]
confidence: 0.85
---

# [DryRun] 我在 Windows PowerShell 5.1 下用 Python zipfile 解压客户导出的中文压缩包 <WORKSPACE_ROOT>\data.

## 症状与背景
我在 Windows PowerShell 5.1 下用 Python zipfile 解压客户导出的中文压缩包 C:\Users\Alice\projects\acme-importer\data.zip，文件名全是乱码，而且我用 && 连写命令直接报错。顺便我的测试 key 是 sk-proj-1234567890abcdefghijklmnop，数据库在 postgres://admin:SuperSecret99@192.168.1.50:5432/acme。

## 踩过的误区（避免重复踩坑）
- ❌ 你可以直接修改 Windows 系统区域设置开启 Beta UTF-8，然后把所有 info.filename 强制 decode('utf-8') 试试。
[Tool:bash(OK)] python -c "import zipfile; print(zipfile.ZipFile('data.zip').name

## 根因与决策依据
不对，别动系统区域设置！而且强制 decode('utf-8') 直接报 UnicodeDecodeError 了。实际原因是 Windows 压缩工具没置 ZIP 的 UTF-8 flag_bits (0x800)，写进去的是 GBK 字节流。还有 PowerShell 5.1 不支持 &&，别再给我生成 && 了。

## 有效解法
收到，马上修正：1) PowerShell 5.1 改用分号和 $LASTEXITCODE；2) 按 info.flag_bits & 0x800 分支，未置位时优先 encode('cp437').decode('gbk')，失败再回退 utf-8。
[Tool Output] Extracted 12 files cleanly. All tests passed (exit code 0).
[Tool:bash(OK)] python extract_safe.py data.zip
[Tool:tool_result(OK)] Extracted 12 files cleanly. All tests passed (exit code 0).

## 验证方式
test_passed: 收到，马上修正：1) PowerShell 5.1 改用分号和 $LASTEXITCODE；2) 按 info.flag_bits & 0x800 分支，未置位时优先 encode('cp437').decode('gbk')，失败再回退 utf-8。
[Tool Output] Extracted 12 files 
user_confirmation: 验证通过了，中文文件名全部正常，搞定！
