<#
.SYNOPSIS
  Creates a clean, audited MoMo Tech Contest 2026 submission ZIP package.
.DESCRIPTION
  Packages repository source files while strictly excluding .git, node_modules,
  .next, .superpowers, .worktrees, .env/.env.* (except .env.example), secret keys,
  and large video/zip binaries. Runs a mandatory post-archive audit over every ZIP
  entry path and text payload; deletes the ZIP and exits non-zero on any violation.
#>
param(
  [string]$SourceRoot = "",
  [string]$OutputZip = "",
  [switch]$VerifyExtract,
  [switch]$VerifyBuild
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

if ([string]::IsNullOrWhiteSpace($SourceRoot)) {
  $SourceRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
} else {
  $SourceRoot = (Resolve-Path $SourceRoot).Path
}

if ([string]::IsNullOrWhiteSpace($OutputZip)) {
  $OutputZip = Join-Path $SourceRoot "deliverables\submission-zip\FinShield_AI_MoMo_TechContest_2026.zip"
}
$OutputZip = [System.IO.Path]::GetFullPath($OutputZip)

$outputDir = Split-Path -Parent $OutputZip
if (-not (Test-Path $outputDir)) {
  New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}
if (Test-Path $OutputZip) {
  Remove-Item -Path $OutputZip -Force
}

$excludedDirNames = @(
  ".git",
  "node_modules",
  ".next",
  ".nuxt",
  ".svelte-kit",
  "dist",
  "build",
  "out",
  ".vercel",
  ".turbo",
  ".superpowers",
  ".worktrees",
  ".ai",
  ".impeccable",
  "design-system",
  ".venv",
  "venv",
  "__pycache__",
  "tmp",
  "temp",
  "logs"
)

function Test-ShouldExclude {
  param(
    [string]$RelativeUnixPath,
    [string]$FileName
  )

  $segments = $RelativeUnixPath.Split("/")
  foreach ($seg in $segments[0..([Math]::Max(0, $segments.Length - 2))]) {
    if ($excludedDirNames -contains $seg) {
      return $true
    }
  }

  # Exclude submission-zip directory contents, raw video binaries, and rejected/third-party brand moodboard assets
  if ($RelativeUnixPath -like "deliverables/submission-zip/*") { return $true }
  if ($RelativeUnixPath -like "deliverables/demo-video/*.mp4") { return $true }
  if ($RelativeUnixPath -like "deliverables/demo-video/*.mov") { return $true }
  if ($RelativeUnixPath -like "deliverables/brand/logo/moodboard/*") { return $true }
  if ($RelativeUnixPath -like "deliverables/brand/logo/concepts/*") { return $true }
  if ($RelativeUnixPath -like "deliverables/review-step3/*") { return $true }
  # Generated guide HTML carries the /ops passcode; the placeholder template does not.
  if ($RelativeUnixPath -like "deliverables/product-guide/*.html" -and $FileName -notlike "*.template.html") { return $true }
  if ($RelativeUnixPath -like "deliverables/product-guide/*.pdf") { return $true }

  # Strict .env exclusion (keep .env.example only)
  if ($FileName -ieq ".env") { return $true }
  if ($FileName -like ".env.*" -and $FileName -ine ".env.example") { return $true }

  # Exclude keys, certs, credential files, generated TS/Next artifacts, and archives
  if ($FileName -like "*.pem" -or $FileName -like "*.key" -or $FileName -like "*.p12") { return $true }
  if ($FileName -like "*credentials*.json" -or $FileName -like "*secret*") { return $true }
  if ($FileName -ieq "tsconfig.tsbuildinfo" -or $FileName -ieq "next-env.d.ts") { return $true }
  if ($FileName -like "*.log" -or $FileName -like "*.zip") { return $true }
  if ($FileName -ieq ".DS_Store" -or $FileName -ieq "Thumbs.db") { return $true }

  return $false
}

$rootPrefix = $SourceRoot.TrimEnd("\", "/") + [System.IO.Path]::DirectorySeparatorChar
$allFiles = Get-ChildItem -Path $SourceRoot -Recurse -File -Force
$includedCount = 0

$zip = [System.IO.Compression.ZipFile]::Open($OutputZip, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($file in $allFiles) {
    if ($file.FullName -ieq $OutputZip) { continue }
    if (-not $file.FullName.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) { continue }

    $relWin = $file.FullName.Substring($rootPrefix.Length)
    $relUnix = $relWin.Replace("\", "/")

    if (Test-ShouldExclude -RelativeUnixPath $relUnix -FileName $file.Name) {
      continue
    }

    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $zip,
      $file.FullName,
      $relUnix,
      [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
    $includedCount++
  }
} finally {
  $zip.Dispose()
}

# ============================================================================
# MANDATORY POST-ARCHIVE COMPLIANCE & SECRET LEAK AUDIT
# ============================================================================
$binaryExtensions = @(
  ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".pdf",
  ".woff", ".woff2", ".ttf", ".eot", ".mp4", ".mov", ".zip", ".gz"
)

# Build patterns via concatenation so this script does not self-trigger
$secretPatterns = @(
  @{ Name = "API_SECRET_PREFIX"; Regex = ("sk" + "-[A-Za-z0-9_-]{16,}") },
  @{ Name = "SUPABASE_SECRET_KEY"; Regex = ("sb_" + "secret_[A-Za-z0-9_-]{16,}") },
  @{ Name = "SUPABASE_JWT_TOKEN"; Regex = ("eyJ" + "hbGci[A-Za-z0-9_.-]{20,}") },
  @{ Name = "AWS_ACCESS_KEY"; Regex = ("AK" + "IA[0-9A-Z]{16}") },
  @{ Name = "GITHUB_PAT"; Regex = ("gh" + "p_[A-Za-z0-9]{20,}") },
  @{ Name = "PRIVATE_KEY_BLOCK"; Regex = ("-----BEGIN (RSA |EC |OPENSSH )?" + "PRIVATE KEY-----") }
)

$violations = New-Object System.Collections.Generic.List[string]
$auditZip = [System.IO.Compression.ZipFile]::OpenRead($OutputZip)
try {
  foreach ($entry in $auditZip.Entries) {
    $entryPath = $entry.FullName.Replace("\", "/")
    $entryName = [System.IO.Path]::GetFileName($entryPath)
    $entryExt = [System.IO.Path]::GetExtension($entryName).ToLowerInvariant()

    if ($entryPath -match "(^|/)(\.git|node_modules|\.next|\.vercel|\.superpowers|\.worktrees|\.ai|\.impeccable|design-system)(/|$)") {
      $violations.Add("FORBIDDEN_PATH: $entryPath")
    }
    if (($entryName -ieq ".env") -or ($entryName -like ".env.*" -and $entryName -ine ".env.example")) {
      $violations.Add("FORBIDDEN_ENV_FILE: $entryPath")
    }
    if ($entryExt -in @(".pem", ".key", ".p12")) {
      $violations.Add("FORBIDDEN_KEY_FILE: $entryPath")
    }

    if ($entry.Length -gt 0 -and $entry.Length -le 2097152 -and -not ($binaryExtensions -contains $entryExt)) {
      $stream = $entry.Open()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8, $true)
      try {
        $content = $reader.ReadToEnd()
      } finally {
        $reader.Dispose()
        $stream.Dispose()
      }

      foreach ($pat in $secretPatterns) {
        if ($content -match $pat.Regex) {
          $violations.Add("SECRET_LEAK [$($pat.Name)]: $entryPath")
        }
      }
    }
  }
} finally {
  $auditZip.Dispose()
}

if ($violations.Count -gt 0) {
  if (Test-Path $OutputZip) {
    Remove-Item -Path $OutputZip -Force
  }
  Write-Error ("AUDIT FAILED: Detected " + $violations.Count + " violation(s) and deleted ZIP:`n - " + ($violations -join "`n - "))
  exit 1
}

if ($VerifyExtract -or $VerifyBuild) {
  $extractDir = Join-Path ([System.IO.Path]::GetTempPath()) ("finshield-verify-" + [System.Guid]::NewGuid().ToString("N").Substring(0, 8))
  try {
    [System.IO.Compression.ZipFile]::ExtractToDirectory($OutputZip, $extractDir)
    foreach ($req in @("package.json", "README.md", "supabase\migrations\001_init.sql")) {
      if (-not (Test-Path (Join-Path $extractDir $req))) {
        throw "EXTRACT VERIFY FAILED: Missing required file $req"
      }
    }
    Write-Output "EXTRACT VERIFIED: Required project files present in extracted archive."

    if ($VerifyBuild) {
      Push-Location $extractDir
      try {
        Write-Output "BUILD VERIFY: Running npm ci (offline cache first) in extracted archive..."
        & npm.cmd ci --offline --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) {
          Write-Output "BUILD VERIFY: Offline cache miss, retrying npm ci online..."
          & npm.cmd ci --no-audit --no-fund
          if ($LASTEXITCODE -ne 0) {
            throw "BUILD VERIFY FAILED: npm ci exited with code $LASTEXITCODE"
          }
        }
        Write-Output "BUILD VERIFY: Running npm run build in extracted archive..."
        & npm.cmd run build
        if ($LASTEXITCODE -ne 0) {
          throw "BUILD VERIFY FAILED: npm run build exited with code $LASTEXITCODE"
        }
        Write-Output "BUILD VERIFIED: Extracted submission ZIP passed clean npm ci + npm run build."
      } finally {
        Pop-Location
      }
    }
  } finally {
    if (Test-Path $extractDir) {
      Remove-Item -Path $extractDir -Recurse -Force
    }
  }
}

$zipSizeKb = [Math]::Round((Get-Item $OutputZip).Length / 1KB, 1)
Write-Output "AUDIT PASSED: Packaged $includedCount clean files ($zipSizeKb KB) -> $OutputZip (0 secret/path violations)."
exit 0
