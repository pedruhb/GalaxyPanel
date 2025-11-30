# 🪵 GalaxyPanel - Sistema de Logging Avançado

## Visão Geral

O GalaxyPanel possui um sistema de logging robusto e estruturado projetado para facilitar a depuração, monitoramento e análise de problemas em produção. O sistema salva logs em arquivos com rotação automática e fornece métricas detalhadas para diagnóstico preciso.

## Arquivos de Log

### Estrutura de Arquivos
```
logs/
├── all-2024-01-15.log          # Todos os logs (com rotação diária)
├── error-2024-01-15.log        # Apenas erros
├── http-2024-01-15.log         # Requisições HTTP
├── debug-2024-01-15.log        # Logs de debug detalhados
├── performance-2024-01-15.log  # Métricas de performance
└── trace-2024-01-15.log        # Logs de rastreamento mais detalhados
```

### Rotação Automática
- **Frequência**: Diária (à meia-noite)
- **Tamanho máximo**: 20MB por arquivo
- **Retenção**: 14 dias
- **Compressão**: Arquivos antigos são comprimidos automaticamente

## Níveis de Log

| Nível | Descrição | Uso |
|-------|-----------|-----|
| `error` | Erros críticos que precisam atenção imediata | Falhas de sistema, exceções não tratadas |
| `warn` | Avisos sobre situações potencialmente problemáticas | Circuit breaker ativado, resposta lenta |
| `info` | Informações gerais sobre operações | Usuário criado, backup concluído |
| `http` | Logs de requisições HTTP | Todas as requisições/respostas |
| `debug` | Informações detalhadas para desenvolvimento | Valores de variáveis, estados internos |
| `trace` | Rastreamento mais granular | Chamadas de função, loops |
| `performance` | Métricas de performance | Tempos de resposta, uso de memória |

## Configuração

### Variáveis de Ambiente

```bash
# Nível geral de logging
LOG_LEVEL=info

# Nível específico para console (desenvolvimento)
CONSOLE_LOG_LEVEL=debug

# Incluir dados de resposta nos logs (cuidado: pode conter dados sensíveis)
LOG_RESPONSE_DATA=false

# Configurações específicas por serviço
USER_LOG_LEVEL=info
CMS_LOG_LEVEL=info
EMULATOR_LOG_LEVEL=info
SERVER_LOG_LEVEL=info
BACKUP_LOG_LEVEL=info
```

### Circuit Breaker
```bash
# Threshold de falhas para ativar circuit breaker
USER_CIRCUIT_FAILURE_THRESHOLD=5
CMS_CIRCUIT_FAILURE_THRESHOLD=5
EMULATOR_CIRCUIT_FAILURE_THRESHOLD=5
SERVER_CIRCUIT_FAILURE_THRESHOLD=5
BACKUP_CIRCUIT_FAILURE_THRESHOLD=3

# Tempo de recuperação (ms)
USER_CIRCUIT_RECOVERY_TIMEOUT=30000
CMS_CIRCUIT_RECOVERY_TIMEOUT=60000

# Threshold de sucesso para reativar
USER_CIRCUIT_SUCCESS_THRESHOLD=3
```

### Cache
```bash
# Habilitar/desabilitar cache por serviço
USER_CACHE_ENABLED=true
CMS_CACHE_ENABLED=true
EMULATOR_CACHE_ENABLED=true

# TTL do cache (ms)
USER_CACHE_TTL=600000    # 10 minutos
CMS_CACHE_TTL=300000     # 5 minutos
EMULATOR_CACHE_TTL=60000 # 1 minuto
```

## Uso nos Serviços

### Importação
```typescript
import Logger from '@/utils/logger'
```

### Logs Básicos
```typescript
// Logs simples
Logger.error('Erro crítico', { userId: 123, error: new Error('Falha') })
Logger.warn('Aviso importante', { service: 'UserService' })
Logger.info('Operação concluída', { duration: 150 })

// Logs HTTP (automático via middleware)
Logger.http('Requisição processada', { statusCode: 200, duration: 150 })

// Logs de debug
Logger.debug('Valor da variável', { variable: 'value', context: 'auth' })

// Logs de performance
Logger.performance('Consulta lenta', {
  query: 'SELECT * FROM users',
  duration: 2500,
  rows: 1000
})

// Logs de trace
Logger.trace('Função chamada', {
  function: 'validateUser',
  parameters: { id: 123, email: 'user@example.com' }
})
```

### Context Logging
```typescript
// Criar logger com contexto
const userLogger = Logger.child({
  service: 'UserService',
  userId: 123,
  requestId: 'abc-123-def'
})

// Todos os logs terão o contexto automaticamente
userLogger.info('Usuário logado', { ip: '192.168.1.1' })
userLogger.error('Falha na autenticação', { reason: 'invalid_password' })
```

### Logs Estruturados
```typescript
// Logs com metadados ricos
Logger.info('Backup concluído', {
  service: 'BackupService',
  method: 'createBackup',
  serverId: 456,
  backupId: 'backup_001',
  size: '2.5GB',
  duration: 45000,
  compression: 'gzip',
  success: true
})
```

## Análise de Logs

### Comandos Úteis

```bash
# Ver logs em tempo real
npm run logs:tail

# Ver apenas erros
npm run logs:errors

# Ver métricas de performance
npm run logs:performance

# Análise detalhada dos logs
npm run logs:analyze
npm run logs:analyze -- --file=logs/error.log --since=1h
npm run logs:analyze -- --filter=ERROR --since=24h
```

### Analisador de Logs

O script `analyze-logs.js` fornece estatísticas detalhadas:

- **Contagem por nível**: Quantidade de logs por tipo
- **Taxas de erro**: Percentual de erros vs. total
- **Requisições lentas**: Operações que demoraram mais de 5 segundos
- **Eventos do Circuit Breaker**: Quando serviços entraram em modo de proteção
- **Avaliação de saúde**: Status geral do sistema

### Exemplo de Output

```
🔍 Analyzing logs: logs/all.log
📅 Since: 2024-01-15T10:00:00.000Z
🎯 Filter: ERROR

📊 STATISTICS
Total lines processed: 15420
Filtered lines: 234
Time period: 60 minutes

📈 LOG LEVELS:
  error: 45 (19.2%)
  warn: 89 (38.0%)
  info: 78 (33.3%)
  debug: 22 (9.4%)

🚨 ERRORS (45):
  2024-01-15T10:15:23.456Z [UserService] Authentication failed
    └─ Invalid password for user 123
  2024-01-15T10:32:11.789Z [CMService] File upload failed
    └─ Disk quota exceeded

🏥 HEALTH ASSESSMENT:
  ❌ CRITICAL: High error rate (19.2%)
  🐌 WARNING: High number of slow requests (23)
```

## Monitoramento em Tempo Real

### Métricas dos Serviços

Cada serviço expõe métricas detalhadas via `getMetrics()`:

```typescript
const metrics = userService.getMetrics()
// {
//   totalRequests: 1250,
//   successfulRequests: 1180,
//   failedRequests: 70,
//   successRate: 94.4,
//   errorRate: 5.6,
//   averageResponseTime: 245,
//   circuitBreaker: { state: 'closed', failures: 2 },
//   cache: { size: 45, enabled: true },
//   health: { status: true, lastCheck: '2024-01-15T...' }
// }
```

### Alertas Automáticos

Cada serviço gera alertas baseados em thresholds:

```typescript
const alerts = cmsService.getAlerts()
// {
//   critical: ['Circuit breaker is OPEN'],
//   warnings: ['Elevated error rate: 8.5%'],
//   info: []
// }
```

## Boas Práticas

### 1. Use Context Apropriado
```typescript
// ✅ BOM
Logger.info('Usuário criado', {
  service: 'UserService',
  userId: 123,
  email: 'user@example.com',
  duration: 150
})

// ❌ RUIM
Logger.info('User 123 created with email user@example.com in 150ms')
```

### 2. Evite Dados Sensíveis
```typescript
// ✅ BOM - dados sanitizados
Logger.info('Login attempt', {
  userId: 123,
  ip: '192.168.1.1',
  success: false,
  reason: 'invalid_password'
})

// ❌ RUIM - senha em log
Logger.info('Login failed', { password: 'secret123' })
```

### 3. Use Níveis Apropriados
- `error`: Problemas que precisam intervenção
- `warn`: Situações que podem causar problemas
- `info`: Operações normais importantes
- `debug`: Detalhes para desenvolvimento
- `trace`: Informações muito granulares

### 4. Performance Considerations
```typescript
// ✅ BOM - log assíncrono
Logger.info('Operation completed', { duration, result })

// ❌ RUIM - operações custosas em logs
Logger.debug('Full object dump', { hugeObject: massiveData })
```

## Troubleshooting

### Problemas Comuns

#### 1. Logs não aparecem
- Verifique `LOG_LEVEL` nas variáveis de ambiente
- Confirme que o diretório `logs/` tem permissões de escrita

#### 2. Arquivos de log muito grandes
- Ajuste `LOG_LEVEL` para reduzir verbosidade
- Configure rotação mais frequente se necessário

#### 3. Circuit Breaker ativando frequentemente
- Verifique conectividade com banco de dados
- Ajuste `CIRCUIT_FAILURE_THRESHOLD`
- Monitore `getMetrics()` para identificar gargalos

#### 4. Performance de logging
- Use `LOG_LEVEL=error` em produção se necessário
- Desative `LOG_RESPONSE_DATA=true` para reduzir I/O

### Debug Commands

```bash
# Ver logs em tempo real filtrados
tail -f logs/all.log | grep "UserService"

# Contar erros por serviço
grep '"level":"error"' logs/error.log | grep -o '"service":"[^"]*"' | sort | uniq -c

# Ver requisições mais lentas
grep '"duration":[5-9][0-9][0-9][0-9]' logs/performance.log | jq -r '.timestamp + " " + .service + " " + (.duration|tostring) + "ms"'

# Monitorar circuit breaker
grep "Circuit Breaker" logs/all.log
```

## Conclusão

O sistema de logging do GalaxyPanel fornece visibilidade completa sobre:
- **Performance**: Tempos de resposta, gargalos
- **Confiabilidade**: Taxas de erro, circuit breakers
- **Segurança**: Tentativas de acesso, ataques detectados
- **Disponibilidade**: Health checks, uptime

Use os logs para **diagnosticar problemas rapidamente** e **monitorar a saúde do sistema continuamente**.
