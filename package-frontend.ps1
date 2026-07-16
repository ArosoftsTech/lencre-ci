$root = Get-Location

# Supprimer l'ancienne archive si elle existe
if (Test-Path "lencre-app-cpanel-prod.zip") {
    Remove-Item "lencre-app-cpanel-prod.zip" -Force
    Write-Host "Ancienne archive supprimée."
}

# Exclure le cache Next.js de la compression (il prend ~230 Mo d'espace inutile en production)
$hasCache = Test-Path "lencre-app\.next\cache"
if ($hasCache) {
    Write-Host "Exclusion temporaire du cache de build (.next\cache)..."
    Move-Item "lencre-app\.next\cache" "lencre-app\cache_temp" -Force
}

try {
    # Créer le nouveau package cPanel
    Write-Host "Création du package lencre-app-cpanel-prod.zip..."
    Compress-Archive `
        -Path "lencre-app\app.js", `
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
    # Restaurer le cache local
    if ($hasCache -and (Test-Path "lencre-app\cache_temp")) {
        Move-Item "lencre-app\cache_temp" "lencre-app\.next\cache" -Force
        Write-Host "Cache local restauré."
    }
}

$sizeMB = [math]::Round((Get-Item "lencre-app-cpanel-prod.zip").Length / 1MB, 2)
Write-Host "✅ Package cPanel créé avec succès !"
Write-Host "Taille finale: $sizeMB MB"
