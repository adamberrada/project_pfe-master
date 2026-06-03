@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ============================================
echo   E-Learning Platform - Production Start
echo ============================================
echo.

REM ===== CONFIGURATION =====
set FRONTEND_DIR=%~dp0frontend
set BACKEND_DIR=%~dp0backend
set CLOUDFLARED_DIR=%~dp0cloudflared
set DOMAIN=YOUR_DOMAIN
set OPENAI_API_KEY=

REM ===== PORT CHECK =====
echo [1/8] Checking port availability...
for %%p in (3000 8081 8082 8083 8084 8085 8086 8087 3306) do (
    netstat -ano | findstr ":%%p " >nul 2>&1
    if !errorlevel! equ 0 (
        echo     Port %%p is in use — will try to use it anyway.
    ) else (
        echo     Port %%p is free.
    )
)
echo.

REM ===== KILL OLD PROCESSES =====
echo [2/8] Stopping old processes...
taskkill /f /im java.exe >nul 2>&1
taskkill /f /im javaw.exe >nul 2>&1
taskkill /f /im node.exe >nul 2>&1
taskkill /f /im cloudflared.exe >nul 2>&1
timeout /t 5 /nobreak >nul
echo     Done.
echo.

REM ===== START MYSQL =====
echo [3/8] Starting MySQL...
net start MySQL80 >nul 2>&1
if !errorlevel! neq 0 (
    echo     MySQL service not found. Trying direct start...
    start "MySQL" /B "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" --console --datadir="C:\ProgramData\MySQL\MySQL Server 8.0\Data"
    timeout /t 10 /nobreak >nul
)
echo     MySQL started.
echo.

REM ===== START MICROSERVICES =====
echo [4/8] Starting microservices (7 total)...

set BUILD_OPTS=-q -DskipTests
set RUN_OPTS=spring-boot:run -q

cd /d "%BACKEND_DIR%\auth-service"
echo     [1/7] auth-service on :8081...
start "auth-service" /B mvn %RUN_OPTS%
timeout /t 10 /nobreak >nul

cd /d "%BACKEND_DIR%\course-service"
echo     [2/7] course-service on :8082...
start "course-service" /B mvn %RUN_OPTS%
timeout /t 10 /nobreak >nul

cd /d "%BACKEND_DIR%\quiz-service"
echo     [3/7] quiz-service on :8083...
start "quiz-service" /B mvn %RUN_OPTS%
timeout /t 10 /nobreak >nul

cd /d "%BACKEND_DIR%\notification-service"
echo     [4/7] notification-service on :8084...
start "notification-service" /B mvn %RUN_OPTS%
timeout /t 10 /nobreak >nul

cd /d "%BACKEND_DIR%\analytics-service"
echo     [5/7] analytics-service on :8085...
start "analytics-service" /B mvn %RUN_OPTS%
timeout /t 10 /nobreak >nul

cd /d "%BACKEND_DIR%\ai-service"
echo     [6/7] ai-service on :8086...
set "MAVEN_OPTS=-DOPENAI_API_KEY=%OPENAI_API_KEY%"
start "ai-service" /B mvn %RUN_OPTS%
timeout /t 10 /nobreak >nul

cd /d "%BACKEND_DIR%\platform-service"
echo     [7/7] platform-service on :8087...
start "platform-service" /B mvn %RUN_OPTS%
timeout /t 10 /nobreak >nul

echo     All microservices started.
echo.

REM ===== BUILD AND START FRONTEND =====
echo [5/8] Building frontend...
cd /d "%FRONTEND_DIR%"
call npx next build
if !errorlevel! neq 0 (
    echo     WARNING: frontend build failed — continuing with dev mode as fallback.
    echo     Starting frontend in dev mode...
    start "frontend" /B npx next dev -H 0.0.0.0
) else (
    echo     Starting frontend in production mode...
    start "frontend" /B npx next start -H 0.0.0.0
)
echo     Frontend starting on port 3000.
echo.

REM ===== START CLOUDFLARE TUNNEL =====
echo [6/8] Starting Cloudflare Tunnel...
cd /d "%CLOUDFLARED_DIR%"
start "cloudflared" /B cloudflared tunnel --config config.yml run
echo     Tunnel starting — connects localhost:3000 to https://%DOMAIN%
echo.

REM ===== SUMMARY =====
echo ============================================
echo   ALL SERVICES STARTED
echo ============================================
echo.
echo   Frontend:  https://%DOMAIN%
echo   Local:     http://localhost:3000
echo.
echo   Default accounts:
echo     Admin:   admin@elearning.com / admin123
echo     Teacher: jean.dupont@email.com / password123
echo     Learner: marie.martin@email.com / password123
echo.
echo   Register new users:  https://%DOMAIN%/register
echo.
echo   To stop everything, run:  taskkill /f /im java.exe ^&^& taskkill /f /im node.exe
echo.
echo ============================================

endlocal
