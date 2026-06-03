@echo off
echo Enter your MySQL root password when prompted:
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < "database\schema.sql"
echo.
if %errorlevel% equ 0 (echo Schema imported successfully!) else (echo Import failed!)
pause
