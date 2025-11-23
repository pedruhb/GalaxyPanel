@echo off
REM GalaxyPanel v2 - Script de inicialização para Windows
REM Executa backend e frontend simultaneamente

echo 🚀 ======================================
echo 🌟  GalaxyPanel v2 - Inicialização Windows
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

REM Instalar dependências se necessário
if not exist backend\node_modules (
    echo 📦 Instalando dependências do backend...
    cd backend
    call npm install
    cd ..
)

if not exist frontend\node_modules (
    echo 📦 Instalando dependências do frontend...
    cd frontend
    call npm install
    cd ..
)

REM Executar migrações se solicitado
if "%1"=="--migrate" (
    echo 🗃️  Executando migrações...
    call npm run migrate
)

echo 🔧 Iniciando backend...
start /B cmd /C "cd backend && npm run dev > ../logs/backend.log 2>&1"

timeout /t 3 /nobreak >nul

echo 🌐 Iniciando frontend...
start /B cmd /C "cd frontend && npm run dev > ../logs/frontend.log 2>&1"

echo.
echo 🚀 ======================================
echo ✅ GalaxyPanel v2 iniciado com sucesso!
echo 🚀 ======================================
echo.
echo 📊 Status:
echo   🌐 Frontend: http://localhost:5173
echo   🔧 Backend:  http://localhost:3000
echo   💚 Health:   http://localhost:3000/health
echo.
echo 📋 Logs:
echo   Backend:  logs\backend.log
echo   Frontend: logs\frontend.log
echo.
echo ⚠️  Pressione qualquer tecla para encerrar
echo 🚀 ======================================

pause >nul
