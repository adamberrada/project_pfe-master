# Arrête tous les microservices (8081-8087) et le frontend (3000)
$pids = Get-NetTCPConnection -LocalPort (8081..8087 + 3000) -ErrorAction SilentlyContinue |
  Where-Object State -eq Listen |
  Select-Object -ExpandProperty OwningProcess -Unique
if ($pids) {
  Stop-Process -Id $pids -Force -ErrorAction SilentlyContinue
  Write-Host "Processus arrêtés (ports 8081-8087, 3000): $($pids -join ', ')"
} else {
  Write-Host "Aucun processus trouvé sur les ports 8081-8087, 3000"
}
