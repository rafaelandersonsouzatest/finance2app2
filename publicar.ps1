<#
.SYNOPSIS
    Publica uma atualização OTA (EAS Update) para UM ambiente, sempre na
    branch "main" (a única que os apps leem: canal "meuapp" do APK e canal
    "main" do link Expo Go).

.DESCRIPTION
    Use no lugar dos atalhos `npm run publish:*` do package.json, que publicam
    em branches que nenhum app lê. Eles ficaram como estão de propósito:
    mexer nos "scripts" do package.json muda a etiqueta (runtimeVersion) do
    APK e o APK instalado para de receber atualizações (2026-10-20) — serão
    corrigidos junto com o próximo APK.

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

# Etiqueta Android do APK do meu-app instalado hoje (build de 2026-10-10,
# PROJECT_STATUS.md seção 24). Atualizar aqui quando sair um APK novo.
$etiquetaApk = "aeb2a2760c24c2c2230c6633dc13ac54efd0d861"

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
