# Installs the JET Starter skill, on Windows.
#   powershell -ExecutionPolicy Bypass -File setup.ps1                 into ~\.claude\skills (Claude Code; Cursor reads it too)
#   powershell -ExecutionPolicy Bypass -File setup.ps1 -Target DIR     into DIR, for example a project's .claude\skills
param([string]$Target = '')
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$base = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $env:USERPROFILE '.claude' }
$dest = if ($Target -ne '') { $Target } else { Join-Path $base 'skills' }
New-Item -ItemType Directory -Force $dest | Out-Null
$to = Join-Path $dest 'jet-starter'
if (Test-Path $to) { Remove-Item $to -Recurse -Force }
Copy-Item (Join-Path $here 'skills\jet-starter') $to -Recurse -Force
Copy-Item (Join-Path $here 'VERSION') (Join-Path $dest '.jet-starter-skill.version') -Force
Write-Output "Installed $((Get-Content (Join-Path $here 'VERSION') -TotalCount 1)) into $to"
Write-Output 'Start a new Claude session and say: hello JET'
