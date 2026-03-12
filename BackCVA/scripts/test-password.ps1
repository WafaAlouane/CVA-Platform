# Script pour changer le mot de passe PostgreSQL
$env:PGPASSWORD = "admin"
Write-Host "Test de connexion avec le mot de passe 'admin'..." -ForegroundColor Cyan
psql -U postgres -d cva_platform -c "SELECT current_user, current_database();"

if ($LASTEXITCODE -ne 0) {
    Write-Host "`nLe mot de passe 'admin' ne fonctionne pas." -ForegroundColor Red
    Write-Host "Essayons de changer le mot de passe de l'utilisateur postgres..." -ForegroundColor Yellow
    Write-Host "`nVeuillez executer cette commande dans pgAdmin Query Tool:" -ForegroundColor Yellow
    Write-Host "ALTER USER postgres WITH PASSWORD 'admin';" -ForegroundColor Cyan
    Write-Host "`nPuis tapez ENTREE ici pour continuer..." -ForegroundColor Yellow
    Read-Host
}

$env:PGPASSWORD = $null
