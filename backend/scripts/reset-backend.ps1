$root = Split-Path -Parent $PSScriptRoot
$services = @(
  "auth-service",        # 8081
  "course-service",      # 8082
  "quiz-service",        # 8083
  "notification-service",# 8084
  "analytics-service",   # 8085
  "ai-service",          # 8086
  "platform-service"     # 8087
)

Write-Host "=== KILLING ALL JAVA PROCESSES ===" -ForegroundColor Yellow
Get-Process -Name "java" -ErrorAction SilentlyContinue | Stop-Process -Force
Get-Process -Name "javaw" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 3

Write-Host "=== REBUILDING ALL SERVICES ===" -ForegroundColor Yellow
foreach ($svc in $services) {
  $path = Join-Path $root $svc
  Write-Host "Building $svc ..." -ForegroundColor Cyan
  Set-Location -LiteralPath $path
  mvn clean install -DskipTests -q
  if ($LASTEXITCODE -ne 0) {
    Write-Host "FAILED to build $svc" -ForegroundColor Red
    exit 1
  }
}

Write-Host "=== STARTING ALL SERVICES ===" -ForegroundColor Yellow
$ports = @(8081, 8082, 8083, 8084, 8085, 8086, 8087)
$windows = @()
for ($i = 0; $i -lt $services.Length; $i++) {
  $svc = $services[$i]
  $port = $ports[$i]
  $path = Join-Path $root $svc
  $log = Join-Path $root "logs" "$svc.log"
  $title = "svc-$port-$svc"
  Write-Host "Starting $svc on :$port ..." -ForegroundColor Cyan
  $p = Start-Process -FilePath "mvn.cmd" -ArgumentList "spring-boot:run","-q" `
    -WorkingDirectory $path `
    -WindowStyle Normal -PassThru
  $windows += $p
}

Write-Host "=== ALL SERVICES STARTED ===" -ForegroundColor Green
Write-Host "Check each terminal window for startup progress." -ForegroundColor Green
Write-Host ""
Write-Host "To kill everything later, run:" -ForegroundColor Gray
Write-Host "  Get-Process -Name java,javaw | Stop-Process -Force" -ForegroundColor Gray
