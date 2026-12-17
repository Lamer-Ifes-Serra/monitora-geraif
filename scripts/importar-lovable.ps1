<#
.SYNOPSIS
    Importa uma nova exportação (.zip) do Lovable para o repositório monitora-geraif,
    removendo artefatos internos do Lovable e preservando READMEs, docs e configurações do repo.

.EXAMPLE
    .\scripts\importar-lovable.ps1 -ZipPath "C:\Users\rafae\Downloads\monitora-geraif.zip"
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$ZipPath
)

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $repoRoot '.git'))) {
    throw "Repositório Git não encontrado em: $repoRoot"
}

if ([string]::IsNullOrWhiteSpace($ZipPath)) {
    try {
        Add-Type -AssemblyName System.Windows.Forms -ErrorAction Stop
        $dialog = New-Object System.Windows.Forms.OpenFileDialog
        $dialog.Title = 'Selecione o arquivo .zip exportado do Lovable'
        $dialog.Filter = 'Arquivos ZIP (*.zip)|*.zip|Todos os arquivos (*.*)|*.*'
        $downloads = Join-Path $env:USERPROFILE 'Downloads'
        if (Test-Path $downloads) { $dialog.InitialDirectory = $downloads }
        if ($dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
            $ZipPath = $dialog.FileName
        }
    } catch {
        # Fallback para terminal sem interface gráfica
    }
}

if ([string]::IsNullOrWhiteSpace($ZipPath)) {
    $ZipPath = Read-Host 'Digite ou arraste o caminho completo do .zip do Lovable'
}

$ZipPath = $ZipPath.Trim().Trim('"').Trim("'")
if (-not (Test-Path -LiteralPath $ZipPath -PathType Leaf)) {
    throw "Arquivo .zip não encontrado: $ZipPath"
}

$tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("lovable-sync-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

try {
    Write-Host "Extraindo '$ZipPath'..." -ForegroundColor Cyan
    Expand-Archive -LiteralPath $ZipPath -DestinationPath $tempDir -Force

    # Suporta tanto ZIP com arquivos na raiz quanto ZIP com uma pasta única envolvendo o projeto
    $sourceRoot = $tempDir
    if (-not (Test-Path (Join-Path $sourceRoot 'package.json'))) {
        $subDirs = Get-ChildItem -Path $tempDir -Directory
        if ($subDirs.Count -eq 1 -and (Test-Path (Join-Path $subDirs[0].FullName 'package.json'))) {
            $sourceRoot = $subDirs[0].FullName
        } else {
            throw "O arquivo .zip não parece conter um projeto válido (package.json não encontrado)."
        }
    }

    # Remove da pasta temporária os arquivos internos do Lovable e arquivos protegidos do repositório
    $excludedRelPaths = @(
        '.lovable',
        '.git',
        'node_modules',
        'docs',
        'scripts',
        'AGENTS.md',
        'roadmap.md',
        'README.md',
        'README.pt-BR.md',
        '.gitignore',
        'src\routes\README.md'
    )

    foreach ($rel in $excludedRelPaths) {
        $candidate = Join-Path $sourceRoot $rel
        if (Test-Path -LiteralPath $candidate) {
            Remove-Item -LiteralPath $candidate -Recurse -Force
        }
    }

    # Pastas de código espelhadas (adiciona novos, atualiza modificados e remove excluídos)
    $mirrorDirs = @('src', 'drizzle', 'supabase', 'public')
    foreach ($dir in $mirrorDirs) {
        $srcDir = Join-Path $sourceRoot $dir
        $dstDir = Join-Path $repoRoot $dir
        if (Test-Path -LiteralPath $srcDir -PathType Container) {
            Write-Host "Sincronizando pasta '$dir/'..." -ForegroundColor Cyan
            $null = & robocopy $srcDir $dstDir /MIR /NFL /NDL /NJH /NJS /NC /NS /NP
            if ($LASTEXITCODE -ge 8) {
                throw "Falha no robocopy ao sincronizar '$dir/' (código $LASTEXITCODE)."
            }
        }
    }

    # Copia eventuais novas pastas de nível raiz além das já tratadas
    $extraDirs = Get-ChildItem -Path $sourceRoot -Directory | Where-Object { $mirrorDirs -notcontains $_.Name }
    foreach ($d in $extraDirs) {
        $dstExtra = Join-Path $repoRoot $d.Name
        Write-Host "Copiando pasta '$($d.Name)/'..." -ForegroundColor Cyan
        $null = & robocopy $d.FullName $dstExtra /E /NFL /NDL /NJH /NJS /NC /NS /NP
        if ($LASTEXITCODE -ge 8) {
            throw "Falha no robocopy ao copiar '$($d.Name)/' (código $LASTEXITCODE)."
        }
    }

    # Copia arquivos de configuração/raiz atualizados (exceto os já removidos acima)
    $rootFiles = Get-ChildItem -Path $sourceRoot -File -Force
    foreach ($f in $rootFiles) {
        Copy-Item -LiteralPath $f.FullName -Destination (Join-Path $repoRoot $f.Name) -Force
    }

    Write-Host "`nSincronização concluída!" -ForegroundColor Green
    Write-Host "Resumo no Git (revise no GitHub Desktop antes de dar Commit + Push):`n" -ForegroundColor Yellow
    Push-Location $repoRoot
    try {
        git status -s
    } finally {
        Pop-Location
    }
}
finally {
    if (Test-Path -LiteralPath $tempDir) {
        Remove-Item -LiteralPath $tempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
