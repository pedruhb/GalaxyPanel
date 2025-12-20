# Fluxo Completo de Criação de Servidor

## 📋 Resumo do Fluxo

O processo de criação de servidor segue uma sequência ordenada de passos, garantindo que todos os componentes sejam configurados corretamente.

## 🔄 Passos do Fluxo

### 0. **Normalização de Domínio**
- Remove `http://` e `https://` do início da URL
- Remove barra final (`/`) se houver
- Remove path após o domínio (mantém apenas o domínio)
- **Exemplo**: `https://hotel.com/path` → `hotel.com`

### 1. **Validação de CMS Padrão** ✅ OBRIGATÓRIA
- Busca CMS padrão ativa no sistema
- Se não encontrada, **FALHA FATAL** - não permite criar hotel
- Se encontrada, usa a CMS padrão para instalação

### 2. **Validação de Database Release** ✅ OBRIGATÓRIA
- Busca última release de database ativa
- Verifica se possui arquivo SQL válido
- Se não encontrada ou sem arquivo, **FALHA FATAL** - não permite criar hotel

### 3. **Alocação de Portas**
- Aloca porta TCP (emulador)
- Aloca porta MUS (Mus Socket)
- Aloca porta Nitro (WebSocket)

### 4. **Buscar Informações do Plano**
- Busca código HestiaCP do plano selecionado
- Valida se o plano existe

### 5. **Criar Conta no HestiaCP**
- Cria usuário no HestiaCP com:
  - Username: `data.username`
  - Password: `data.password`
  - Email: `data.client_email`
  - Domain: `cleanDomain` (sem http/https)
  - Package: código do plano

### 6. **Adicionar Domínio no HestiaCP**
- Adiciona domínio à conta criada
- Se falhar, tenta reverter criação da conta

### 7. **Criar Banco de Dados no HestiaCP**
- Cria banco de dados: `{username}_h`
- Usuário do banco: `{username}`
- Senha do banco: `{password}`

### 8. **Popular Banco de Dados**
- Importa arquivo SQL da release ativa
- Popula todas as tabelas do banco

### 9. **Inserir Servidor no Banco de Dados**
- Insere registro na tabela `servers` com:
  - Informações do cliente
  - Portas alocadas
  - CMS ID
  - Tipo de proprietário (`dono_tipo`)
  - Revendedor ID (se aplicável)

### 10. **Instalar CMS**
- Limpa conteúdo existente de `public_html`
- Extrai ZIP da CMS para `public_html`
- Cria arquivo de configuração com variáveis:
  - `{HOST}` - domínio do hotel
  - `{DOMAIN}` - domínio do hotel
  - `{USERNAME}` - username do servidor
  - `{HOTELNAME}` - nome do hotel
  - `{USERAPIKEY}` - API key do usuário (cria se não existir)
  - `{DB_NAME}` - nome do banco (`{username}_h`)
  - `{DB_USER}` - usuário do banco
  - `{DB_PASSWORD}` - senha do banco
  - `{DB_HOST}` - host do banco (localhost)
- Executa `composer install` se ativo
- Ajusta permissões dos arquivos

### 11. **Preparar Emulador**
- Cria estrutura de diretórios:
  - `/emulator/default` (se não existir)
  - `/emulator/clients/{username}`
- Copia arquivos de `default` para `clients/{username}`
- Cria instância do emulador no banco
- Gera arquivo de configuração do emulador com:
  - Configurações de banco de dados
  - Portas TCP, MUS e Nitro
  - Nome e URL do hotel

### 12. **Atualizar RAM do Revendedor** (se aplicável)
- Se `reseller_id` estiver definido:
  - Busca RAM do plano
  - Incrementa `used_memory` do revendedor

## ⚠️ Pontos de Falha Fatal

1. **CMS padrão não encontrada** - Não permite criar hotel
2. **Database release ativa não encontrada** - Não permite criar hotel
3. **Database release sem arquivo SQL** - Não permite criar hotel
4. **Falha ao criar conta no HestiaCP** - Rollback completo
5. **Falha ao adicionar domínio** - Tenta reverter criação da conta

## 🔄 Rollback em Caso de Erro

Se qualquer passo falhar após a criação da conta no HestiaCP:
1. Faz rollback da transação do banco
2. Tenta deletar conta do HestiaCP
3. Loga todos os erros para debug

## ✅ Status Atual

- ✅ Normalização de domínio implementada
- ✅ Validação de CMS e DB como fatal
- ✅ Instalação de CMS completa
- ✅ Preparação de emulador completa
- ✅ Campos padronizados em inglês
- ✅ Validação de revendedor implementada
- ✅ Correção de campos em português no EmulatorService

## 📝 Campos Padronizados

Todos os campos estão em inglês:
- `hotel_name` (não `nome`)
- `username` (não `usuario`)
- `password` (não `senha`)
- `client_email` (não `email`)
- `hotel_url` (não `url`)
- `plan_id` (não `plano`)
- `owner_type` (não `dono_tipo`)
- `reseller_id`

## 🎯 Próximos Passos (se necessário)

- [ ] Testar fluxo completo em ambiente de desenvolvimento
- [ ] Adicionar logs mais detalhados em cada etapa
- [ ] Implementar retry para operações do HestiaCP
- [ ] Adicionar validação de limites de recursos antes de criar

