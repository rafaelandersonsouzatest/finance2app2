<#
.SYNOPSIS
    Publica uma atualização OTA (EAS Update) para UM ambiente, sempre na
    branch "main" (a única que os apps leem: canal "meuapp" do APK e canal
    "main" do link Expo Go).

.DESCRIPTION
    Substitui os antigos atalhos `npm run publish:*` (removidos no APK 1.11.6),
    que publicavam em branches que nenhum app lê.

    Para o meu-app, antes de publicar confere se a etiqueta Android calculada
    é a do APK instalado ($etiquetaApk). Se não for, para sem publicar: algo
    nativo mudou e é preciso gerar APK novo antes.

    Para publicar em todos de uma vez: .\publish-all.ps1

.USAGE
    .\publicar.ps1 meu-app "1.10.3 - descrição"
    .\publicar.ps1 christian "1.10.3 - descrição"
#>
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("meu-app", "rafael", "marina", "christian")]
    [string]$App,

    [Parameter(Mandatory = $true)]
    [string]$Mensagem
)

$ErrorActionPreference = "Stop"

# Etiqueta Android do APK do meu-app instalado hoje (APK 1.20.21, 2026-12-02, abertura animada:
# abertura nativa so com o fundo; antes: 7273d07b (1.19.7 "Organize U", 2026-11-27), 348d3d8c,
# 1.11.6 39f66074...). Atualizar aqui quando sair um APK novo.
$etiquetaApk = "b504d4d0cf7724a953c99c124b06a1ff7f7340e3"

try {
    $env:APP_ENV = $App

    if ($App -eq "meu-app") {
        Write-Host "Conferindo a etiqueta do APK..." -ForegroundColor Cyan
        $resolvido = & npx expo-updates runtimeversion:resolve --platform android 2>$null | Out-String
        $etiqueta = ($resolvido | ConvertFrom-Json).runtimeVersion
        if ($etiqueta -ne $etiquetaApk) {
            Write-Host "Etiqueta calculada ($etiqueta) diferente da do APK instalado ($etiquetaApk)." -ForegroundColor Red
            Write-Host "O APK nao receberia esta atualizacao. Gere um APK novo antes. Nada foi publicado." -ForegroundColor Red
            exit 1
        }
        Write-Host "Etiqueta ok ($etiqueta)." -ForegroundColor Green
    }

    Write-Host "==> Publicando '$App' (branch 'main')..." -ForegroundColor Cyan
    & npx eas update --branch main --message "$Mensagem" --non-interactive
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Erro ao publicar '$App' (codigo $LASTEXITCODE)." -ForegroundColor Red
        exit $LASTEXITCODE
    }
    Write-Host "'$App' publicado com sucesso." -ForegroundColor Green
}
finally {
    Remove-Item Env:\APP_ENV -ErrorAction SilentlyContinue
}
