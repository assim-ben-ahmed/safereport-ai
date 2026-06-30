@echo off
title SafeReport AI — Launcher
color 0B
cd /d "%~dp0"

echo.
echo  ================================================
echo   SafeReport AI
echo  ================================================
echo.

REM Check python
python --version >nul 2>&1
if errorlevel 1 (
    echo  ERREUR : Python introuvable. Installez Python depuis python.org
    pause & exit /b 1
)

REM Kill anything on port 8080
echo  Nettoyage du port 8080...
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":8080 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >nul 2>&1
)
timeout /t 2 /nobreak >nul

REM Start server in a new window (stays open for logs)
echo  Demarrage du serveur...
start "SafeReport AI - Serveur" cmd /c "cd /d "%~dp0" && python -m uvicorn backend.main:app --port 8080 && pause"

REM Poll until server is ready (max 20 seconds)
echo  Attente du serveur...
set /a count=0
:poll
timeout /t 1 /nobreak >nul
curl -s http://localhost:8080/api/health >nul 2>&1
if not errorlevel 1 goto ready
set /a count+=1
if %count% geq 20 (
    echo  ERREUR : le serveur n'a pas demarre en 20 secondes.
    echo  Verifiez la fenetre du serveur pour les erreurs.
    pause & exit /b 1
)
goto poll

:ready
echo  Serveur pret !
echo.
echo  Ouverture de http://localhost:8080 dans votre navigateur...
start "" "http://localhost:8080"

echo.
echo  ================================================
echo   SafeReport AI est lance sur http://localhost:8080
echo   Fermez la fenetre "Serveur" pour arreter.
echo  ================================================
echo.
pause
