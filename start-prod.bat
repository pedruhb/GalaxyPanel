@echo off
REM GalaxyPanel v2 - Script de produção para Windows
REM Executa apenas o backend

echo 🚀 ======================================
echo 🌟  GalaxyPanel v2 - Produção Windows
echo 🚀 ======================================

REM Verificar se Node.js está instalado
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js não encontrado. Instale o Node.js 18+ primeiro.
    pause
    exit /b 1
)

REM Verificar versão do Node.js
for /f "tokens=1 delims=v." %%i in ('node --version') do set NODE_MAJOR=%%i
if %NODE_MAJOR% lss 18 (
    echo ❌ Node.js versão detectada: %NODE_MAJOR%. Requer Node.js 18+.
    pause
    exit /b 1
)

echo ✅ Node.js detectado

REM Criar diretório de logs
if not exist logs mkdir logs

REM Verificar se o backend está compilado
if not exist backend\dist\index.js (
    echo 🔨 Compilando backend...
    cd backend
    call npm run build
    cd ..
)

REM Executar migrações se solicitado
if "%1"=="--migrate" (
    echo 🗃️  Executando migrações...
    cd backend
    call npm run migrate
    cd ..
)

echo 🔧 Iniciando backend em modo produção...
cd backend
start /B cmd /C "set NODE_ENV=production && npm start > ../logs/backend-prod.log 2>&1"
cd ..

echo.
echo 🚀 ======================================
echo ✅ GalaxyPanel v2 (Backend) iniciado!
echo 🚀 ======================================
echo.
echo 📊 Status:
echo   🔧 Backend:  http://localhost:3000
echo   💚 Health:   http://localhost:3000/health
echo.
echo 📋 Logs:
echo   Backend: logs\backend-prod.log
echo.
echo ⚠️  Pressione qualquer tecla para encerrar
echo 🚀 ======================================

pause >nul
