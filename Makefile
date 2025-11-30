# ============================================
# GalaxyPanel v2 - Makefile
# ============================================

.PHONY: help install dev build test clean deploy logs backup restore

# Cores para output
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[1;33m
BLUE := \033[0;34m
NC := \033[0m # No Color

# ============================================
# HELP
# ============================================

help: ## Mostra este help
	@echo "$(BLUE)GalaxyPanel v2 - Comandos Disponíveis$(NC)"
	@echo "========================================"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "$(GREEN)%-20s$(NC) %s\n", $$1, $$2}'

# ============================================
# INSTALAÇÃO
# ============================================

install: ## Instala todas as dependências
	@echo "$(BLUE)📦 Instalando dependências...$(NC)"
	@npm run install:all
	@echo "$(GREEN)✅ Dependências instaladas!$(NC)"

install-backend: ## Instala apenas dependências do backend
	@echo "$(BLUE)📦 Instalando dependências do backend...$(NC)"
	@npm run install:backend
	@echo "$(GREEN)✅ Backend pronto!$(NC)"

install-frontend: ## Instala apenas dependências do frontend
	@echo "$(BLUE)📦 Instalando dependências do frontend...$(NC)"
	@npm run install:frontend
	@echo "$(GREEN)✅ Frontend pronto!$(NC)"

setup: ## Configuração completa para desenvolvimento
	@echo "$(BLUE)🚀 Configurando GalaxyPanel v2...$(NC)"
	@node scripts/setup-dev.js
	@echo "$(GREEN)✅ Setup concluído! Use 'make dev' para iniciar.$(NC)"

# ============================================
# DESENVOLVIMENTO
# ============================================

dev: ## Inicia desenvolvimento (backend + frontend)
	@echo "$(BLUE)🚀 Iniciando desenvolvimento...$(NC)"
	@npm run start:dev

dev-backend: ## Inicia apenas o backend
	@echo "$(BLUE)🔧 Iniciando backend...$(NC)"
	@npm run dev:backend

dev-frontend: ## Inicia apenas o frontend
	@echo "$(BLUE)🎨 Iniciando frontend...$(NC)"
	@npm run dev:frontend

dev-full: ## Setup completo + desenvolvimento
	@echo "$(BLUE)🎯 Setup completo + desenvolvimento...$(NC)"
	@npm run dev:full

# ============================================
# BUILD
# ============================================

build: ## Build de produção
	@echo "$(BLUE)🏗️  Construindo aplicação...$(NC)"
	@npm run build
	@echo "$(GREEN)✅ Build concluído!$(NC)"

build-backend: ## Build apenas do backend
	@echo "$(BLUE)🔧 Construindo backend...$(NC)"
	@npm run build:backend

build-frontend: ## Build apenas do frontend
	@echo "$(BLUE)🎨 Construindo frontend...$(NC)"
	@npm run build:frontend

# ============================================
# BANCO DE DADOS
# ============================================

migrate: ## Executa migrações do banco
	@echo "$(BLUE)🗄️  Executando migrações...$(NC)"
	@npm run migrate
	@echo "$(GREEN)✅ Migrações executadas!$(NC)"

migrate-rollback: ## Reverte última migração
	@echo "$(YELLOW)⚠️  Revertendo migração...$(NC)"
	@npm run migrate:rollback
	@echo "$(GREEN)✅ Migração revertida!$(NC)"

migrate-status: ## Verifica status das migrações
	@echo "$(BLUE)📊 Status das migrações:$(NC)"
	@npm run migrate:status

seed: ## Executa seed do banco
	@echo "$(BLUE)🌱 Executando seed...$(NC)"
	@npm run db:seed
	@echo "$(GREEN)✅ Seed executado!$(NC)"

# ============================================
# TESTES
# ============================================

test: ## Executa todos os testes
	@echo "$(BLUE)🧪 Executando testes...$(NC)"
	@npm run test

test-backend: ## Testa apenas o backend
	@echo "$(BLUE)🔧 Testando backend...$(NC)"
	@npm run test:backend

test-frontend: ## Testa apenas o frontend
	@echo "$(BLUE)🎨 Testando frontend...$(NC)"
	@npm run test:frontend

# ============================================
# QUALIDADE
# ============================================

lint: ## Verifica qualidade do código
	@echo "$(BLUE)🔍 Verificando código...$(NC)"
	@npm run lint

lint-backend: ## Lint apenas do backend
	@echo "$(BLUE)🔧 Lintando backend...$(NC)"
	@npm run lint:backend

lint-frontend: ## Lint apenas do frontend
	@echo "$(BLUE)🎨 Lintando frontend...$(NC)"
	@npm run lint:frontend

# ============================================
# PRODUÇÃO
# ============================================

start: ## Inicia aplicação em produção
	@echo "$(BLUE)🚀 Iniciando produção...$(NC)"
	@npm run start:prod

pm2-start: ## Inicia com PM2
	@echo "$(BLUE)📊 Iniciando com PM2...$(NC)"
	@npm run pm2:start
	@echo "$(GREEN)✅ Aplicação rodando com PM2!$(NC)"

pm2-stop: ## Para aplicação PM2
	@echo "$(YELLOW)🛑 Parando PM2...$(NC)"
	@npm run pm2:stop

pm2-restart: ## Reinicia aplicação PM2
	@echo "$(BLUE)🔄 Reiniciando PM2...$(NC)"
	@npm run pm2:restart

pm2-logs: ## Mostra logs do PM2
	@echo "$(BLUE)📋 Logs do PM2:$(NC)"
	@pm2 logs --lines 50

# ============================================
# DOCKER
# ============================================

docker-build: ## Constrói containers Docker
	@echo "$(BLUE)🐳 Construindo containers...$(NC)"
	@npm run docker:build
	@echo "$(GREEN)✅ Containers construídos!$(NC)"

docker-up: ## Inicia containers Docker
	@echo "$(BLUE)🐳 Iniciando containers...$(NC)"
	@npm run docker:up
	@echo "$(GREEN)✅ Containers iniciados!$(NC)"

docker-down: ## Para containers Docker
	@echo "$(YELLOW)🛑 Parando containers...$(NC)"
	@npm run docker:down

docker-logs: ## Mostra logs dos containers
	@echo "$(BLUE)🐳 Logs dos containers:$(NC)"
	@npm run docker:logs

# ============================================
# BACKUP
# ============================================

backup: ## Executa backup manual
	@echo "$(BLUE)💾 Executando backup...$(NC)"
	@curl -s -X POST http://localhost:3000/api/admin/backups \
		-H "Authorization: Bearer $$AUTH_TOKEN" \
		> /dev/null && echo "$(GREEN)✅ Backup executado!$(NC)" || echo "$(RED)❌ Erro no backup$(NC)"

backup-list: ## Lista backups disponíveis
	@echo "$(BLUE)📋 Backups disponíveis:$(NC)"
	@curl -s http://localhost:3000/api/admin/backups \
		-H "Authorization: Bearer $$AUTH_TOKEN" \
		| jq '.data[] | {id, type, status, created_at}' 2>/dev/null || echo "Erro ao listar backups"

# ============================================
# MONITORAMENTO
# ============================================

health: ## Verifica saúde da aplicação
	@echo "$(BLUE)💚 Verificando saúde:$(NC)"
	@curl -s http://localhost/health | jq . 2>/dev/null || echo "Aplicação não responde"

metrics: ## Mostra métricas da aplicação
	@echo "$(BLUE)📊 Métricas:$(NC)"
	@curl -s http://localhost/metrics | jq . 2>/dev/null || echo "Métricas não disponíveis"

logs: ## Mostra logs recentes
	@echo "$(BLUE)📋 Logs recentes:$(NC)"
	@tail -n 20 logs/*.log 2>/dev/null || echo "Nenhum log encontrado"

# ============================================
# LIMPEZA
# ============================================

clean: ## Limpa caches e dependências
	@echo "$(BLUE)🧹 Limpando...$(NC)"
	@npm run clean
	@rm -rf logs/*.log
	@echo "$(GREEN)✅ Limpeza concluída!$(NC)"

clean-all: ## Limpa tudo (incluindo node_modules)
	@echo "$(YELLOW)🧹 Limpando tudo...$(NC)"
	@npm run clean
	@rm -rf .env backend/.env frontend/.env
	@docker system prune -f 2>/dev/null || true
	@echo "$(GREEN)✅ Limpeza total concluída!$(NC)"

# ============================================
# UTILITÁRIOS
# ============================================

status: ## Mostra status geral
	@echo "$(BLUE)📊 Status do GalaxyPanel:$(NC)"
	@echo "========================================"
	@echo "🐳 Docker: $$(docker --version 2>/dev/null | cut -d' ' -f3 || echo 'Não instalado')"
	@echo "📊 PM2: $$(pm2 --version 2>/dev/null || echo 'Não instalado')"
	@echo "🗄️  MySQL: $$(mysql --version 2>/dev/null | cut -d' ' -f1-3 || echo 'Não encontrado')"
	@echo "🔴 Redis: $$(redis-cli --version 2>/dev/null | cut -d' ' -f1-2 || echo 'Não encontrado')"
	@echo ""
	@echo "🌐 Aplicação: $$(curl -s http://localhost/health > /dev/null && echo 'Online' || echo 'Offline')"
	@echo "🔧 Backend: $$(curl -s http://localhost:3000/health > /dev/null && echo 'Online' || echo 'Offline')"
	@echo "🎨 Frontend: $$(curl -s http://localhost:8080 > /dev/null && echo 'Online' || echo 'Offline')"

info: ## Mostra informações do projeto
	@echo "$(BLUE)ℹ️  GalaxyPanel v2 - Informações$(NC)"
	@echo "========================================"
	@echo "📁 Diretório: $$(pwd)"
	@echo "📦 Versão: $$(cat package.json | grep '"version"' | cut -d'"' -f4)"
	@echo "🔧 Node: $$(node --version)"
	@echo "📦 npm: $$(npm --version)"
	@echo "🎯 Ambiente: $$(cat .env 2>/dev/null | grep NODE_ENV | cut -d'=' -f2 || echo 'Não configurado')"
	@echo ""
	@echo "📋 Arquivos importantes:"
	@echo "  ✅ package.json: $$(test -f package.json && echo 'Presente' || echo 'Ausente')"
	@echo "  ✅ backend/package.json: $$(test -f backend/package.json && echo 'Presente' || echo 'Ausente')"
	@echo "  ✅ frontend/package.json: $$(test -f frontend/package.json && echo 'Presente' || echo 'Ausente')"
	@echo "  ✅ docker-compose.yml: $$(test -f docker-compose.yml && echo 'Presente' || echo 'Ausente')"
	@echo "  ✅ .env: $$(test -f .env && echo 'Presente' || echo 'Ausente')"

# ============================================
# DEPLOY
# ============================================

deploy-dev: ## Deploy para desenvolvimento
	@echo "$(BLUE)🚀 Deploy desenvolvimento...$(NC)"
	@make clean
	@make install
	@make migrate
	@make build
	@echo "$(GREEN)✅ Deploy desenvolvimento concluído!$(NC)"

deploy-prod: ## Deploy para produção
	@echo "$(BLUE)🚀 Deploy produção...$(NC)"
	@make build
	@make pm2-restart
	@echo "$(GREEN)✅ Deploy produção concluído!$(NC)"

# ============================================
# DEFAULT
# ============================================

.DEFAULT_GOAL := help
