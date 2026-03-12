# Script PowerShell pour initialiser la base de donnees CVA Platform
# Ce script execute automatiquement les scripts SQL

$env:PGPASSWORD = "admin"
$PSQL_PATH = "psql"
$DB_NAME = "cva_platform"
$DB_USER = "postgres"
$DB_PORT = "5433"

Write-Host "Initialisation de la base de donnees CVA Platform..." -ForegroundColor Cyan

# Executer schema.sql
Write-Host "Creation des tables..." -ForegroundColor Yellow
& $PSQL_PATH -U $DB_USER -d $DB_NAME -p $DB_PORT -f "$PSScriptRoot\schema.sql" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "Tables creees avec succes!" -ForegroundColor Green
    
    # Executer seed_data.sql
    Write-Host "Insertion des donnees..." -ForegroundColor Yellow
    & $PSQL_PATH -U $DB_USER -d $DB_NAME -p $DB_PORT -f "$PSScriptRoot\seed_data.sql" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Base de donnees initialisee avec succes!" -ForegroundColor Green
        
        # Verifier les donnees
        Write-Host "`nVerification des donnees..." -ForegroundColor Cyan
        & $PSQL_PATH -U $DB_USER -d $DB_NAME -p $DB_PORT -c "SELECT COUNT(*) as nb_users FROM users; SELECT COUNT(*) as nb_territories FROM territories;"
    } else {
        Write-Host "Erreur lors de l'insertion des donnees" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "Erreur lors de la creation des tables" -ForegroundColor Red
    exit 1
}

$env:PGPASSWORD = $null
Write-Host "`nInitialisation terminee!" -ForegroundColor Green
