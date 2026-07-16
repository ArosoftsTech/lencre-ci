# Script PowerShell d'automatisation de packaging pour le déploiement sur cPanel

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  DÉBUT DE LA PRÉPARATION ET COMPILATION DU PROJET" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$root = Get-Location

# 1. Compilation & Packaging du Backend API Node.js
Write-Host "`n[1/4] Compilation du Backend Node.js API (TypeScript)..." -ForegroundColor Yellow
Set-Location "$root\lencre-node-api"
npm run build

Write-Host "`n[2/4] Création du package compressé lencre-node-api-prod.zip..." -ForegroundColor Yellow
Set-Location $root
if (Test-Path "lencre-node-api-prod.zip") { Remove-Item "lencre-node-api-prod.zip" -Force }
Compress-Archive -Path "lencre-node-api\dist", "lencre-node-api\package.json", "lencre-node-api\package-lock.json", "lencre-node-api\.env" -DestinationPath "lencre-node-api-prod.zip" -Force

# 2. Compilation & Packaging du Frontend Next.js
Write-Host "`n[3/4] Compilation du Frontend Next.js (Build standard cPanel)..." -ForegroundColor Yellow
Set-Location "$root\lencre-app"

# Masquer temporairement .env.local pour éviter que Next.js n'injecte les URLs locales dans le build de prod
$envLocalExists = Test-Path ".env.local"
if ($envLocalExists) {
    Write-Host "Masquage temporaire de .env.local pour le build..." -ForegroundColor DarkGray
    Rename-Item ".env.local" ".env.local.bak" -Force
}

try {
    npm run build
}
finally {
    # Restaurer le fichier .env.local après le build
    if ($envLocalExists -and (Test-Path ".env.local.bak")) {
        Rename-Item ".env.local.bak" ".env.local" -Force
        Write-Host ".env.local restauré." -ForegroundColor DarkGray
    }
}

Write-Host "`n[4/4] Création du package cPanel lencre-app-cpanel-prod.zip..." -ForegroundColor Yellow
Set-Location $root
if (Test-Path "lencre-app-cpanel-prod.zip") { Remove-Item "lencre-app-cpanel-prod.zip" -Force }

# Exclure temporairement le cache Next.js (234 Mo) inutile en production
$hasCache = Test-Path "lencre-app\.next\cache"
if ($hasCache) {
    Write-Host "Exclusion du cache de build (.next\cache)..." -ForegroundColor DarkGray
    Move-Item "lencre-app\.next\cache" "lencre-app\cache_temp" -Force
}

try {
    Compress-Archive -Path `
        "lencre-app\app.js", `
        "lencre-app\.htaccess", `
        "lencre-app\package.json", `
        "lencre-app\package-lock.json", `
        "lencre-app\next.config.mjs", `
        "lencre-app\.env.production", `
        "lencre-app\.next", `
        "lencre-app\public" `
        -DestinationPath "lencre-app-cpanel-prod.zip" -Force
}
finally {
    if ($hasCache -and (Test-Path "lencre-app\cache_temp")) {
        Move-Item "lencre-app\cache_temp" "lencre-app\.next\cache" -Force
        Write-Host "Cache local restauré." -ForegroundColor DarkGray
    }
}

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "  ✅ SUCCÈS : Les deux packages sont prêts !" -ForegroundColor Green
Write-Host "  - Frontend : lencre-app-cpanel-prod.zip" -ForegroundColor Green
Write-Host "  - Backend  : lencre-node-api-prod.zip" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
