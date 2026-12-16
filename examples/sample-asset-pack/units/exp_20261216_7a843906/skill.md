---
name: windows-powershell-5-1-python-zipfile-work
description: "Preview skill extracted from claude_code session."
triggers: ["claude_code"]
---

# [DryRun] 我在 Windows PowerShell 5.1 下用 Python zipfile 解压客户导出的中文压缩包 <WORKSPACE_ROOT>\data.

1. 避免：你可以直接修改 Windows 系统区域设置开启 Beta UTF-8，然后把所有 info.filename 强制 decode('utf-8') 试试。
[Tool:bash(OK)] python -c "import zipfile
   改用：不对，别动系统区域设置！而且强制 decode('utf-8') 直接报 UnicodeDecodeError 了。实际原因是 Windows 压缩工具没置 ZIP 的 UTF-8 flag_bits (0x800)，写进去的是 GBK 字
