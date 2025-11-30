"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutoBackupService = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const database_1 = __importDefault(require("@/config/database"));
const logger_1 = require("@/utils/logger");
const LogService_1 = require("./LogService");
const config_1 = require("@/config");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class AutoBackupService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
        this.activeBackups = new Map();
        this.backupQueue = [];
        this.backupConfig = this.loadBackupConfig();
        this.initializeBackupSystem();
    }
    /**
     * Carrega configuração de backup
     */
    loadBackupConfig() {
        // Em produção, isso viria de um arquivo de configuração ou banco
        return {
            enabled: true,
            schedule: {
                daily: true,
                weekly: true,
                monthly: true
            },
            retention: {
                daily: 7, // 7 dias
                weekly: 4, // 4 semanas
                monthly: 12 // 12 meses
            },
            destinations: {
                local: true,
                remote: config_1.config.backup?.remote || undefined
            },
            compression: true,
            encryption: config_1.config.backup?.encryption || { enabled: false }
        };
    }
    /**
     * Inicializa o sistema de backup
     */
    initializeBackupSystem() {
        if (!this.backupConfig.enabled) {
            logger_1.Logger.info('Sistema de backup automático desabilitado');
            return;
        }
        // Criar diretório de backups se não existir
        this.ensureBackupDirectory();
        // Agendar backups automáticos
        this.scheduleBackups();
        // Limpar backups antigos na inicialização
        this.cleanupOldBackups();
        logger_1.Logger.info('Sistema de backup automático inicializado');
    }
    /**
     * Garante que o diretório de backups existe
     */
    async ensureBackupDirectory() {
        try {
            const backupDir = path.join(process.cwd(), 'backups');
            await fs.mkdir(backupDir, { recursive: true });
            // Criar subdiretórios
            const subdirs = ['daily', 'weekly', 'monthly', 'manual', 'emergency'];
            for (const subdir of subdirs) {
                await fs.mkdir(path.join(backupDir, subdir), { recursive: true });
            }
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar diretório de backups:', error);
        }
    }
    /**
     * Agenda backups automáticos
     */
    scheduleBackups() {
        const scheduleBackup = (type, cronExpression) => {
            // Em produção, use node-cron ou similar
            // Por enquanto, apenas log
            logger_1.Logger.info(`Backup ${type} agendado: ${cronExpression}`);
        };
        if (this.backupConfig.schedule.daily) {
            scheduleBackup('daily', '0 2 * * *'); // 2:00 AM todos os dias
        }
        if (this.backupConfig.schedule.weekly) {
            scheduleBackup('weekly', '0 2 * * 1'); // 2:00 AM todas as segundas
        }
        if (this.backupConfig.schedule.monthly) {
            scheduleBackup('monthly', '0 2 1 * *'); // 2:00 AM no primeiro dia do mês
        }
        if (this.backupConfig.schedule.custom_cron) {
            logger_1.Logger.info(`Backup customizado agendado: ${this.backupConfig.schedule.custom_cron}`);
        }
    }
    /**
     * Executa backup completo do banco
     */
    async createFullBackup(type = 'manual') {
        const backupId = this.generateBackupId();
        const startTime = new Date();
        const backupResult = {
            id: backupId,
            type,
            status: 'in_progress',
            start_time: startTime,
            tables_backed_up: [],
            records_count: 0
        };
        this.activeBackups.set(backupId, backupResult);
        try {
            logger_1.Logger.info(`Iniciando backup ${type}: ${backupId}`);
            // Obter lista de tabelas
            const tables = await this.getAllTables();
            // Criar backup de cada tabela
            const tableBackups = [];
            let totalRecords = 0;
            for (const table of tables) {
                const tableBackup = await this.backupTable(table);
                tableBackups.push(tableBackup);
                totalRecords += tableBackup.records_count;
            }
            // Criar arquivo de backup consolidado
            const backupFile = await this.createBackupFile(backupResult, tableBackups);
            // Comprimir se configurado
            const finalFile = this.backupConfig.compression
                ? await this.compressBackup(backupFile)
                : backupFile;
            // Encriptar se configurado
            const finalFileEncrypted = this.backupConfig.encryption?.enabled
                ? await this.encryptBackup(finalFile)
                : finalFile;
            // Copiar para destinos remotos se configurado
            if (this.backupConfig.destinations.remote) {
                await this.uploadToRemote(finalFileEncrypted);
            }
            // Finalizar backup
            backupResult.status = 'success';
            backupResult.end_time = new Date();
            backupResult.duration_ms = backupResult.end_time.getTime() - startTime.getTime();
            backupResult.file_path = finalFileEncrypted;
            backupResult.tables_backed_up = tables;
            backupResult.records_count = totalRecords;
            // Calcular tamanho do arquivo
            const stats = await fs.stat(finalFileEncrypted);
            backupResult.size_bytes = stats.size;
            // Salvar resultado no banco
            await this.saveBackupResult(backupResult);
            logger_1.Logger.info(`Backup ${type} concluído com sucesso: ${backupId} (${totalRecords} registros, ${this.formatBytes(stats.size)})`);
            // Registrar log
            await this.logService.logAdminAction(0, 'BACKUP_COMPLETED', `Backup ${type} concluído: ${backupId}`, undefined);
        }
        catch (error) {
            backupResult.status = 'failed';
            backupResult.end_time = new Date();
            backupResult.duration_ms = backupResult.end_time.getTime() - startTime.getTime();
            backupResult.error_message = error.message;
            logger_1.Logger.error(`Backup ${type} falhou: ${backupId}`, error);
            // Salvar resultado de falha
            await this.saveBackupResult(backupResult);
            // Registrar log de erro
            await this.logService.logAdminAction(0, 'BACKUP_FAILED', `Backup ${type} falhou: ${backupId} - ${error.message}`, undefined);
        }
        this.activeBackups.delete(backupId);
        return backupResult;
    }
    /**
     * Faz backup de uma tabela específica
     */
    async backupTable(tableName) {
        try {
            // Obter estrutura da tabela
            const structure = await this.db.query('DESCRIBE ??', [tableName]);
            // Obter dados (em lotes para tabelas grandes)
            const data = await this.db.query('SELECT * FROM ??', [tableName]);
            const recordsCount = data.length;
            return {
                table: tableName,
                records_count: recordsCount,
                data: data
            };
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao fazer backup da tabela ${tableName}:`, error);
            throw error;
        }
    }
    /**
     * Cria arquivo de backup consolidado
     */
    async createBackupFile(backupResult, tableBackups) {
        const backupDir = path.join(process.cwd(), 'backups', backupResult.type);
        const filename = `backup_${backupResult.id}_${backupResult.start_time.toISOString().slice(0, 19).replace(/:/g, '-')}.sql`;
        const filepath = path.join(backupDir, filename);
        const backupContent = {
            metadata: {
                id: backupResult.id,
                type: backupResult.type,
                timestamp: backupResult.start_time.toISOString(),
                version: '1.0',
                tables: tableBackups.map(tb => ({ name: tb.table, records: tb.records_count }))
            },
            data: tableBackups
        };
        await fs.writeFile(filepath, JSON.stringify(backupContent, null, 2), 'utf8');
        return filepath;
    }
    /**
     * Comprime arquivo de backup
     */
    async compressBackup(filepath) {
        try {
            const compressedPath = filepath + '.gz';
            // Usar gzip para compressão
            await execAsync(`gzip -c "${filepath}" > "${compressedPath}"`);
            // Remover arquivo original
            await fs.unlink(filepath);
            return compressedPath;
        }
        catch (error) {
            logger_1.Logger.warn('Erro ao comprimir backup, mantendo arquivo original:', error);
            return filepath;
        }
    }
    /**
     * Encripta arquivo de backup
     */
    async encryptBackup(filepath) {
        try {
            if (!this.backupConfig.encryption?.key) {
                return filepath;
            }
            const encryptedPath = filepath + '.enc';
            // Usar openssl para encriptação AES-256
            await execAsync(`openssl enc -aes-256-cbc -salt -in "${filepath}" -out "${encryptedPath}" -k "${this.backupConfig.encryption.key}"`);
            // Remover arquivo original
            await fs.unlink(filepath);
            return encryptedPath;
        }
        catch (error) {
            logger_1.Logger.warn('Erro ao encriptar backup, mantendo arquivo original:', error);
            return filepath;
        }
    }
    /**
     * Upload para destino remoto
     */
    async uploadToRemote(filepath) {
        try {
            const remote = this.backupConfig.destinations.remote;
            if (!remote)
                return;
            const filename = path.basename(filepath);
            // Usar scp ou similar para upload
            await execAsync(`scp -P ${remote.port} "${filepath}" "${remote.username}@${remote.host}:${remote.path}/${filename}"`);
            logger_1.Logger.info(`Backup enviado para destino remoto: ${remote.host}`);
        }
        catch (error) {
            logger_1.Logger.warn('Erro ao enviar backup para destino remoto:', error);
            // Não falhar o backup por causa do upload remoto
        }
    }
    /**
     * Obtém lista de todas as tabelas
     */
    async getAllTables() {
        try {
            const result = await this.db.query('SHOW TABLES');
            return result.map((row) => Object.values(row)[0]);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter lista de tabelas:', error);
            return [];
        }
    }
    /**
     * Salva resultado do backup no banco
     */
    async saveBackupResult(result) {
        try {
            await this.db.query(`
        INSERT INTO backup_history
        (backup_id, type, status, start_time, end_time, duration_ms, size_bytes, file_path, error_message, tables_backed_up, records_count)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
                result.id,
                result.type,
                result.status,
                result.start_time,
                result.end_time,
                result.duration_ms,
                result.size_bytes,
                result.file_path,
                result.error_message,
                JSON.stringify(result.tables_backed_up),
                result.records_count
            ]);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao salvar resultado do backup:', error);
        }
    }
    /**
     * Limpa backups antigos baseado na retenção
     */
    async cleanupOldBackups() {
        try {
            const now = new Date();
            // Limpar backups diários
            if (this.backupConfig.retention.daily > 0) {
                const dailyCutoff = new Date(now);
                dailyCutoff.setDate(now.getDate() - this.backupConfig.retention.daily);
                await this.deleteOldBackups('daily', dailyCutoff);
            }
            // Limpar backups semanais
            if (this.backupConfig.retention.weekly > 0) {
                const weeklyCutoff = new Date(now);
                weeklyCutoff.setDate(now.getDate() - (this.backupConfig.retention.weekly * 7));
                await this.deleteOldBackups('weekly', weeklyCutoff);
            }
            // Limpar backups mensais
            if (this.backupConfig.retention.monthly > 0) {
                const monthlyCutoff = new Date(now);
                monthlyCutoff.setMonth(now.getMonth() - this.backupConfig.retention.monthly);
                await this.deleteOldBackups('monthly', monthlyCutoff);
            }
            logger_1.Logger.info('Limpeza de backups antigos concluída');
        }
        catch (error) {
            logger_1.Logger.error('Erro na limpeza de backups antigos:', error);
        }
    }
    /**
     * Deleta backups antigos de um tipo específico
     */
    async deleteOldBackups(type, cutoffDate) {
        try {
            const backupDir = path.join(process.cwd(), 'backups', type);
            // Listar arquivos no diretório
            const files = await fs.readdir(backupDir);
            for (const file of files) {
                const filePath = path.join(backupDir, file);
                const stats = await fs.stat(filePath);
                if (stats.mtime < cutoffDate) {
                    await fs.unlink(filePath);
                    logger_1.Logger.debug(`Backup antigo removido: ${filePath}`);
                }
            }
        }
        catch (error) {
            logger_1.Logger.warn(`Erro ao deletar backups antigos do tipo ${type}:`, error);
        }
    }
    /**
     * Lista histórico de backups
     */
    async getBackupHistory(limit = 50) {
        try {
            const results = await this.db.query(`
        SELECT * FROM backup_history
        ORDER BY start_time DESC
        LIMIT ?
      `, [limit]);
            return results.map(row => ({
                id: row.backup_id,
                type: row.type,
                status: row.status,
                start_time: new Date(row.start_time),
                end_time: row.end_time ? new Date(row.end_time) : undefined,
                duration_ms: row.duration_ms,
                size_bytes: row.size_bytes,
                file_path: row.file_path,
                error_message: row.error_message,
                tables_backed_up: JSON.parse(row.tables_backed_up || '[]'),
                records_count: row.records_count
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter histórico de backups:', error);
            return [];
        }
    }
    /**
     * Restaura backup
     */
    async restoreBackup(backupId) {
        try {
            logger_1.Logger.info(`Iniciando restauração do backup: ${backupId}`);
            // Buscar informações do backup
            const backups = await this.db.query('SELECT * FROM backup_history WHERE backup_id = ?', [backupId]);
            if (backups.length === 0) {
                throw new Error('Backup não encontrado');
            }
            const backup = backups[0];
            if (!backup.file_path || !await this.fileExists(backup.file_path)) {
                throw new Error('Arquivo de backup não encontrado');
            }
            // Ler arquivo de backup
            const backupContent = JSON.parse(await fs.readFile(backup.file_path, 'utf8'));
            // Restaurar cada tabela
            for (const tableBackup of backupContent.data) {
                await this.restoreTable(tableBackup.table, tableBackup.data);
            }
            logger_1.Logger.info(`Restauração do backup ${backupId} concluída com sucesso`);
            // Registrar log
            await this.logService.logAdminAction(0, 'BACKUP_RESTORED', `Backup restaurado: ${backupId}`, undefined);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao restaurar backup ${backupId}:`, error);
            throw error;
        }
    }
    /**
     * Restaura dados de uma tabela
     */
    async restoreTable(tableName, data) {
        try {
            if (data.length === 0)
                return;
            // Limpar tabela
            await this.db.query('TRUNCATE TABLE ??', [tableName]);
            // Inserir dados em lotes
            const batchSize = 100;
            for (let i = 0; i < data.length; i += batchSize) {
                const batch = data.slice(i, i + batchSize);
                await this.db.query(`INSERT INTO ?? VALUES ?`, [tableName, batch.map(row => Object.values(row))]);
            }
            logger_1.Logger.debug(`Tabela ${tableName} restaurada com ${data.length} registros`);
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao restaurar tabela ${tableName}:`, error);
            throw error;
        }
    }
    /**
     * Verifica se arquivo existe
     */
    async fileExists(filepath) {
        try {
            await fs.access(filepath);
            return true;
        }
        catch {
            return false;
        }
    }
    /**
     * Gera ID único para backup
     */
    generateBackupId() {
        return `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * Formata bytes para leitura humana
     */
    formatBytes(bytes) {
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        if (bytes === 0)
            return '0 Bytes';
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    }
    /**
     * Obtém estatísticas de backup
     */
    async getBackupStats() {
        try {
            const stats = await this.db.query(`
        SELECT
          COUNT(*) as total_backups,
          SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successful_backups,
          SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_backups,
          SUM(size_bytes) as total_size,
          MAX(start_time) as last_backup
        FROM backup_history
      `);
            const typeStats = await this.db.query(`
        SELECT type, COUNT(*) as count
        FROM backup_history
        GROUP BY type
      `);
            const backupsByType = {};
            typeStats.forEach(row => {
                backupsByType[row.type] = row.count;
            });
            return {
                total_backups: stats[0].total_backups || 0,
                successful_backups: stats[0].successful_backups || 0,
                failed_backups: stats[0].failed_backups || 0,
                total_size: stats[0].total_size || 0,
                last_backup: stats[0].last_backup ? new Date(stats[0].last_backup) : undefined,
                backups_by_type: backupsByType
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas de backup:', error);
            return {
                total_backups: 0,
                successful_backups: 0,
                failed_backups: 0,
                total_size: 0,
                backups_by_type: {}
            };
        }
    }
}
exports.AutoBackupService = AutoBackupService;
//# sourceMappingURL=AutoBackupService.js.map