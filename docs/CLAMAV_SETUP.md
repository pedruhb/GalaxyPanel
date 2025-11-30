# Configuração do ClamAV para Verificação de Vírus

Este documento explica como configurar o ClamAV para verificação de vírus em uploads de plugins no GalaxyPanel v2.

## Instalação do ClamAV

### Ubuntu/Debian
```bash
sudo apt update
sudo apt install clamav clamav-daemon
```

### CentOS/RHEL
```bash
sudo yum install clamav-server clamav-data clamav-update clamav-filesystem clamav clamav-scanner-systemd clamav-devel clamav-lib clamav-server-systemd
```

### Docker
```yaml
# Adicionar ao docker-compose.yml
services:
  clamav:
    image: clamav/clamav:latest
    container_name: galaxy_clamav
    volumes:
      - clamav_data:/var/lib/clamav
    ports:
      - "3310:3310"
    restart: unless-stopped

volumes:
  clamav_data:
```

## Configuração

### 1. Configurar ClamAV Daemon

Edite o arquivo `/etc/clamav/clamd.conf`:

```bash
# Configurações básicas
LogFile /var/log/clamav/clamav.log
LogTime yes
LogVerbose yes
ExtendedDetectionInfo yes

# Configurações de rede (para acesso remoto)
TCPSocket 3310
TCPAddr 127.0.0.1

# Configurações de performance
MaxThreads 10
MaxConnectionQueueLength 15
MaxScanSize 100M
MaxFileSize 25M
MaxRecursion 16
MaxFiles 10000

# Configurações de segurança
StreamMaxLength 25M
ReadTimeout 180
CommandReadTimeout 5
SendBufTimeout 200
```

### 2. Configurar Freshclam (atualização de banco de dados)

Edite o arquivo `/etc/clamav/freshclam.conf`:

```bash
# Configurações básicas
LogFile /var/log/clamav/freshclam.log
LogTime yes
LogVerbose yes

# Configurações de atualização
DatabaseMirror database.clamav.net
ScriptedUpdates yes
CompressLocalDatabase yes

# Configurações de proxy (se necessário)
# HTTPProxyServer proxy.example.com
# HTTPProxyPort 3128
```

### 3. Configurar permissões

```bash
sudo chown -R clamav:clamav /var/log/clamav
sudo chown -R clamav:clamav /var/lib/clamav
```

### 4. Iniciar serviços

```bash
# Ubuntu/Debian
sudo systemctl enable clamav-daemon
sudo systemctl start clamav-daemon
sudo systemctl enable clamav-freshclam
sudo systemctl start clamav-freshclam

# CentOS/RHEL
sudo systemctl enable clamd@scan
sudo systemctl start clamd@scan
```

### 5. Atualizar banco de dados

```bash
sudo freshclam
```

## Configuração no GalaxyPanel

### Variáveis de Ambiente

Adicione ao seu arquivo `.env`:

```env
# Configurações de segurança de plugins
PLUGIN_SECURITY_MAX_FILE_SIZE=52428800
PLUGIN_SECURITY_ALLOWED_EXTENSIONS=.jar
PLUGIN_SECURITY_ENABLE_VIRUS_SCAN=true
PLUGIN_SECURITY_CLAMAV_SOCKET=/var/run/clamav/clamd.ctl
PLUGIN_SECURITY_CLAMAV_HOST=localhost
PLUGIN_SECURITY_CLAMAV_PORT=3310
PLUGIN_SECURITY_ENABLE_CONTENT_VALIDATION=true
PLUGIN_SECURITY_ENABLE_METADATA_EXTRACTION=true
```

### Verificação da Configuração

Para testar se o ClamAV está funcionando:

```bash
# Teste básico
clamdscan --version

# Teste de conexão via socket
echo "PING" | nc -U /var/run/clamav/clamd.ctl

# Teste de conexão via TCP
echo "PING" | nc localhost 3310

# Teste de varredura
clamdscan /path/to/test/file
```

### Logs

Os logs do ClamAV ficam em:
- `/var/log/clamav/clamav.log` - Logs do daemon
- `/var/log/clamav/freshclam.log` - Logs de atualização

### Monitoramento

Para monitorar o status do ClamAV:

```bash
# Verificar status do serviço
sudo systemctl status clamav-daemon

# Verificar conexões ativas
netstat -tlnp | grep 3310

# Verificar versão do banco de dados
clamscan --version | grep "Database version"
```

## Fallback sem ClamAV

Se o ClamAV não estiver disponível, o sistema continuará funcionando mas:
- A verificação de vírus será pulada
- Um aviso será registrado nos logs
- O plugin ainda será validado por outros critérios de segurança

## Resolução de Problemas

### Erro: "ClamAV socket not found"
- Verifique se o caminho do socket está correto
- Certifique-se de que o serviço está rodando
- Verifique permissões do arquivo de socket

### Erro: "Connection refused on TCP"
- Verifique se a porta 3310 está aberta
- Certifique-se de que o ClamAV está configurado para aceitar conexões TCP
- Verifique configurações de firewall

### Erro: "Database outdated"
- Execute `sudo freshclam` para atualizar o banco de dados
- Verifique conectividade com a internet
- Configure proxy se necessário

### Performance
- Ajuste `MaxThreads` baseado na carga do servidor
- Configure `MaxScanSize` baseado no tamanho máximo de plugins
- Considere usar múltiplas instâncias do ClamAV em servidores de alta carga

## Segurança Adicional

Além do ClamAV, o GalaxyPanel implementa várias camadas de segurança:

1. **Validação de extensão**: Apenas arquivos `.jar` são aceitos
2. **Verificação de assinatura JAR**: Arquivos devem ter assinatura ZIP válida
3. **Análise de conteúdo**: Detecção de arquivos suspeitos dentro do JAR
4. **Limitação de tamanho**: Controle do tamanho máximo de arquivos
5. **Metadados**: Extração e validação de informações do MANIFEST.MF
6. **Logs detalhados**: Registro completo de todas as operações

## Atualizações Automáticas

Configure um cron job para atualizações automáticas:

```bash
# Edite crontab
sudo crontab -e

# Adicione esta linha para atualizar diariamente às 2:00 AM
0 2 * * * /usr/bin/freshclam --quiet
```
