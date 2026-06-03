# Demarre les 7 microservices Spring Boot (fenetres separees)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

$services = @(
    @{ Name = "auth-service";         Port = 8081 },
    @{ Name = "course-service";       Port = 8082 },
    @{ Name = "quiz-service";         Port = 8083 },
    @{ Name = "notification-service"; Port = 8084 },
    @{ Name = "analytics-service";    Port = 8085 },
    @{ Name = "ai-service";           Port = 8086 },
    @{ Name = "platform-service";     Port = 8087 }
)

Write-Host "Demarrage des microservices depuis $root\backend" -ForegroundColor Cyan

foreach ($svc in $services) {
    $dir = Join-Path $root "backend\$($svc.Name)"
    if (-not (Test-Path $dir)) {
        Write-Warning "Service introuvable: $dir"
        continue
    }
    Write-Host "-> $($svc.Name) (port $($svc.Port))" -ForegroundColor Green
    Start-Process powershell -ArgumentList @(
        "-NoExit",
        "-Command",
        "cd '$dir'; Write-Host '[$($svc.Name)] demarrage...' -ForegroundColor Yellow; .\mvnw.cmd -q spring-boot:run"
    )
    Start-Sleep -Seconds 2
}

Write-Host ""
Write-Host "Services lances. Attendez ~30-60s puis demarrez le frontend:" -ForegroundColor Cyan
Write-Host "  cd $root\frontend" -ForegroundColor White
Write-Host "  pnpm dev" -ForegroundColor White
Write-Host ""
Write-Host "Compte admin: admin@elearning.com / admin123" -ForegroundColor Yellow
