@echo off
setlocal EnableExtensions
chcp 65001 >nul
title NeuroAudio Lab — inicio

cd /d "%~dp0"

echo.
echo  NeuroAudio Lab
echo  --------------
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js no esta instalado o no esta en el PATH.
  echo         Instala Node desde https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Instalando dependencias ^(npm install^)...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install fallo.
    pause
    exit /b 1
  )
  echo.
)

set "NEED_START=0"
powershell -NoProfile -Command "try { (Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 2).StatusCode | Out-Null; exit 0 } catch { exit 1 }" >nul 2>&1
if errorlevel 1 set "NEED_START=1"

if "%NEED_START%"=="1" (
  echo Iniciando servidor de desarrollo ^(Vite^)...
  start "NeuroAudio Lab — Vite" cmd /k "cd /d ""%~dp0"" && npm run dev"
  echo Esperando a que Vite este listo...
  set /a RETRIES=30
)

if "%NEED_START%"=="1" call :wait_for_vite

if "%NEED_START%"=="0" (
  echo Servidor ya activo en el puerto 5173.
)

echo Abriendo http://localhost:5173 ...
start "" "http://localhost:5173"

echo.
echo Listo. Cierra la ventana "NeuroAudio Lab — Vite" para detener el servidor.
echo.
timeout /t 4 /nobreak >nul 2>nul
if errorlevel 1 ping 127.0.0.1 -n 5 >nul
exit /b 0

:wait_for_vite
powershell -NoProfile -Command "try { (Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 2).StatusCode | Out-Null; exit 0 } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 (
  echo Servidor listo.
  exit /b 0
)
set /a RETRIES-=1
if %RETRIES% LEQ 0 (
  echo [AVISO] Vite tarda mas de lo habitual. Abriendo el navegador igual...
  exit /b 0
)
timeout /t 1 /nobreak >nul 2>nul
if errorlevel 1 ping 127.0.0.1 -n 2 >nul
goto wait_for_vite
