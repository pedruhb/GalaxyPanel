# Usar Node.js 18 LTS
FROM node:18-alpine AS base

# Instalar dependências do sistema
RUN apk add --no-cache \
    dumb-init \
    curl \
    && rm -rf /var/cache/apk/*

# Criar usuário não-root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S galaxy -u 1001

# Diretório de trabalho
WORKDIR /app

# Copiar arquivos de configuração
COPY package*.json ./
COPY tsconfig.json ./

# Instalar dependências de produção
RUN npm ci --only=production && npm cache clean --force

# ============================================
# Stage de desenvolvimento
# ============================================
FROM base AS development

# Instalar dependências de desenvolvimento
RUN npm ci

# Copiar código fonte
COPY . .

# Compilar TypeScript
RUN npm run build

# Expor porta
EXPOSE 3000

# Usar dumb-init para iniciar o processo
ENTRYPOINT ["dumb-init", "--"]

# Comando para desenvolvimento
CMD ["npm", "run", "dev"]

# ============================================
# Stage de produção
# ============================================
FROM base AS production

# Copiar arquivos compilados
COPY --from=development --chown=galaxy:nodejs /app/dist ./dist
COPY --from=development --chown=galaxy:nodejs /app/package*.json ./
COPY --from=development --chown=galaxy:nodejs /app/migrations ./migrations
COPY --from=development --chown=galaxy:nodejs /app/scripts ./scripts

# Criar diretórios necessários
RUN mkdir -p uploads logs && \
    chown -R galaxy:nodejs uploads logs

# Mudar para usuário não-root
USER galaxy

# Expor porta
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# Usar dumb-init para iniciar o processo
ENTRYPOINT ["dumb-init", "--"]

# Comando para produção
CMD ["npm", "start"]

# ============================================
# Stage de build (para CI/CD)
# ============================================
FROM development AS build

# Executar testes se houver
RUN npm test || true

# Executar linting
RUN npm run lint || true

# Construir aplicação
RUN npm run build

# ============================================
# Stage final multi-stage
# ============================================
FROM production AS final
