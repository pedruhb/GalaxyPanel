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
exports.PluginService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const FileService_1 = require("./FileService");
const EmulatorService_1 = require("./EmulatorService");
const LogService_1 = require("./LogService");
const PluginSecurityService_1 = require("./PluginSecurityService");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const util_1 = require("util");
const readFile = (0, util_1.promisify)(fs.readFile);
const writeFile = (0, util_1.promisify)(fs.writeFile);
const readdir = (0, util_1.promisify)(fs.readdir);
const stat = (0, util_1.promisify)(fs.stat);
class PluginService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.fileService = new FileService_1.FileService();
        this.emulatorService = new EmulatorService_1.EmulatorService();
        this.logService = new LogService_1.LogService();
        this.securityService = new PluginSecurityService_1.PluginSecurityService();
        this.pluginsDir = process.env.PLUGINS_DIR || './plugins';
    }
    /**
     * Inicializar diretório de plugins
     */
    async initialize() {
        try {
            await this.fileService.ensureDirectory(this.pluginsDir);
            logger_1.Logger.info(`Diretório de plugins inicializado: ${this.pluginsDir}`);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao inicializar diretório de plugins:', error);
            throw error;
        }
    }
    /**
     * Listar plugins
     */
    async findAll(serverId) {
        try {
            let sql = `
        SELECT id, name, description, version, author, enabled, server_id, file_path, config_path, created_at, updated_at
        FROM emulator_plugins
        WHERE 1=1
      `;
            const params = [];
            if (serverId) {
                sql += ' AND server_id = ?';
                params.push(serverId);
            }
            sql += ' ORDER BY name ASC';
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                name: row.name,
                description: row.description,
                version: row.version,
                author: row.author,
                enabled: row.enabled === 1,
                server_id: row.server_id,
                file_path: row.file_path,
                config_path: row.config_path,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar plugins:', error);
            return [];
        }
    }
    /**
     * Buscar plugin por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT id, name, description, version, author, enabled, server_id, file_path, config_path, created_at, updated_at
        FROM emulator_plugins
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                name: row.name,
                description: row.description,
                version: row.version,
                author: row.author,
                enabled: row.enabled === 1,
                server_id: row.server_id,
                file_path: row.file_path,
                config_path: row.config_path,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar plugin:', error);
            return null;
        }
    }
    /**
     * Criar plugin
     */
    async create(request) {
        try {
            // Verificar se já existe
            const existing = await this.findByNameAndServer(request.name, request.server_id);
            if (existing) {
                throw new Error('Plugin já existe para este servidor');
            }
            // Verificar se arquivo existe
            const fileExists = await this.fileService.fileExists(request.file_path);
            if (!fileExists) {
                throw new Error('Arquivo do plugin não encontrado');
            }
            // VALIDAR SEGURANÇA DO PLUGIN
            logger_1.Logger.info(`Validando segurança do plugin: ${request.file_path}`);
            const validation = await this.securityService.validatePluginFile(request.file_path);
            if (!validation.isValid) {
                const errorMessage = `Plugin rejeitado por motivos de segurança: ${validation.errors.join(', ')}`;
                logger_1.Logger.warn(`Plugin rejeitado: ${request.name}`, {
                    errors: validation.errors,
                    warnings: validation.warnings,
                    hasVirus: validation.hasVirus
                });
                throw new Error(errorMessage);
            }
            if (validation.warnings.length > 0) {
                logger_1.Logger.warn(`Plugin aprovado com avisos: ${request.name}`, {
                    warnings: validation.warnings
                });
            }
            // Extrair metadados se disponíveis
            if (validation.metadata) {
                if (validation.metadata.version && !request.version) {
                    request.version = validation.metadata.version;
                }
                // Outros metadados podem ser extraídos aqui
            }
            const sql = `
        INSERT INTO emulator_plugins (name, description, version, author, enabled, server_id, file_path, config_path, created_at, updated_at)
        VALUES (?, ?, ?, ?, FALSE, ?, ?, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                request.name,
                request.description || null,
                request.version || null,
                request.author || null,
                request.server_id,
                request.file_path,
                request.config_path || null
            ]);
            const pluginId = result.insertId;
            logger_1.Logger.info(`Plugin criado: ${request.name} (ID: ${pluginId})`);
            // Registrar log
            await this.logService.logAdminAction(0, // admin_id - será definido pelo contexto
            'PLUGIN_CREATED', `Plugin ${request.name} criado`, request.server_id);
            return await this.findById(pluginId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar plugin:', error);
            throw error;
        }
    }
    /**
     * Atualizar plugin
     */
    async update(id, request) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (request.name !== undefined) {
                updateFields.push('name = ?');
                updateValues.push(request.name);
            }
            if (request.description !== undefined) {
                updateFields.push('description = ?');
                updateValues.push(request.description);
            }
            if (request.version !== undefined) {
                updateFields.push('version = ?');
                updateValues.push(request.version);
            }
            if (request.author !== undefined) {
                updateFields.push('author = ?');
                updateValues.push(request.author);
            }
            if (request.enabled !== undefined) {
                updateFields.push('enabled = ?');
                updateValues.push(request.enabled ? 1 : 0);
            }
            if (request.config_path !== undefined) {
                updateFields.push('config_path = ?');
                updateValues.push(request.config_path);
            }
            if (updateFields.length === 0) {
                return await this.findById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE emulator_plugins SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            const plugin = await this.findById(id);
            if (plugin) {
                // Registrar log
                await this.logService.logAdminAction(0, 'PLUGIN_UPDATED', `Plugin ${plugin.name} atualizado`, plugin.server_id);
            }
            return plugin;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar plugin:', error);
            throw error;
        }
    }
    /**
     * Deletar plugin
     */
    async delete(id) {
        try {
            const plugin = await this.findById(id);
            if (!plugin) {
                return false;
            }
            // Remover arquivo físico se existir
            try {
                await this.fileService.deleteFile(plugin.file_path);
                if (plugin.config_path) {
                    await this.fileService.deleteFile(plugin.config_path);
                }
            }
            catch (error) {
                logger_1.Logger.warn(`Erro ao remover arquivos do plugin ${id}:`, error);
            }
            // Remover do banco
            const sql = 'DELETE FROM emulator_plugins WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Plugin removido: ${plugin.name} (ID: ${id})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'PLUGIN_DELETED', `Plugin ${plugin.name} removido`, plugin.server_id);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar plugin:', error);
            return false;
        }
    }
    /**
     * Habilitar plugin
     */
    async enablePlugin(id) {
        try {
            const plugin = await this.findById(id);
            if (!plugin) {
                return false;
            }
            // Verificar se arquivo existe
            const fileExists = await this.fileService.fileExists(plugin.file_path);
            if (!fileExists) {
                throw new Error('Arquivo do plugin não encontrado');
            }
            // Copiar para servidor se necessário
            await this.deployPluginToServer(plugin);
            // Atualizar status
            const success = await this.updatePluginStatus(id, true);
            if (success) {
                // Registrar log
                await this.logService.logAdminAction(0, 'PLUGIN_ENABLED', `Plugin ${plugin.name} habilitado`, plugin.server_id);
                // Reiniciar emulador se estiver rodando
                await this.restartEmulatorIfRunning(plugin.server_id);
            }
            return success;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao habilitar plugin:', error);
            throw error;
        }
    }
    /**
     * Desabilitar plugin
     */
    async disablePlugin(id) {
        try {
            const plugin = await this.findById(id);
            if (!plugin) {
                return false;
            }
            // Remover do servidor
            await this.undeployPluginFromServer(plugin);
            // Atualizar status
            const success = await this.updatePluginStatus(id, false);
            if (success) {
                // Registrar log
                await this.logService.logAdminAction(0, 'PLUGIN_DISABLED', `Plugin ${plugin.name} desabilitado`, plugin.server_id);
                // Reiniciar emulador se estiver rodando
                await this.restartEmulatorIfRunning(plugin.server_id);
            }
            return success;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao desabilitar plugin:', error);
            throw error;
        }
    }
    /**
     * Buscar plugin por nome e servidor
     */
    async findByNameAndServer(name, serverId) {
        try {
            const sql = `
        SELECT id, name, description, version, author, enabled, server_id, file_path, config_path, created_at, updated_at
        FROM emulator_plugins
        WHERE name = ? AND server_id = ?
      `;
            const rows = await this.db.query(sql, [name, serverId]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                name: row.name,
                description: row.description,
                version: row.version,
                author: row.author,
                enabled: row.enabled === 1,
                server_id: row.server_id,
                file_path: row.file_path,
                config_path: row.config_path,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar plugin por nome e servidor:', error);
            return null;
        }
    }
    /**
     * Atualizar status do plugin
     */
    async updatePluginStatus(id, enabled) {
        try {
            const sql = 'UPDATE emulator_plugins SET enabled = ?, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [enabled ? 1 : 0, id]);
            return result.affectedRows > 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar status do plugin:', error);
            return false;
        }
    }
    /**
     * Deploy plugin para servidor
     */
    async deployPluginToServer(plugin) {
        try {
            // Lógica para copiar plugin para o diretório do emulador no servidor
            // Isso dependerá da estrutura específica do emulador
            logger_1.Logger.info(`Plugin ${plugin.name} deployado para servidor ${plugin.server_id}`);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao fazer deploy do plugin:', error);
            throw error;
        }
    }
    /**
     * Undeploy plugin do servidor
     */
    async undeployPluginFromServer(plugin) {
        try {
            // Lógica para remover plugin do diretório do emulador no servidor
            logger_1.Logger.info(`Plugin ${plugin.name} removido do servidor ${plugin.server_id}`);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover plugin do servidor:', error);
            throw error;
        }
    }
    /**
     * Reiniciar emulador se estiver rodando
     */
    async restartEmulatorIfRunning(serverId) {
        try {
            const emulatorStatus = await this.emulatorService.getStatus(serverId);
            if (emulatorStatus === 'running') {
                await this.emulatorService.restartEmulator(serverId);
                logger_1.Logger.info(`Emulador reiniciado após mudança de plugin no servidor ${serverId}`);
            }
        }
        catch (error) {
            logger_1.Logger.warn('Erro ao verificar status do emulador para reinício:', error);
        }
    }
    /**
     * Obter configuração do plugin
     */
    async getPluginConfig(id) {
        try {
            const plugin = await this.findById(id);
            if (!plugin || !plugin.config_path) {
                return null;
            }
            const configExists = await this.fileService.fileExists(plugin.config_path);
            if (!configExists) {
                return {};
            }
            const configContent = await readFile(plugin.config_path, 'utf-8');
            try {
                return JSON.parse(configContent);
            }
            catch (error) {
                logger_1.Logger.warn(`Erro ao parsear configuração do plugin ${id}:`, error);
                return null;
            }
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter configuração do plugin:', error);
            return null;
        }
    }
    /**
     * Atualizar configuração do plugin
     */
    async updatePluginConfig(id, config) {
        try {
            const plugin = await this.findById(id);
            if (!plugin) {
                return false;
            }
            let configPath = plugin.config_path;
            if (!configPath) {
                // Criar caminho de configuração se não existir
                configPath = path.join(this.pluginsDir, `config_${plugin.id}.json`);
                await this.update(id, { config_path: configPath });
            }
            // Garantir que o diretório existe
            await this.fileService.ensureDirectory(path.dirname(configPath));
            // Salvar configuração
            await writeFile(configPath, JSON.stringify(config, null, 2), 'utf-8');
            logger_1.Logger.info(`Configuração do plugin ${plugin.name} atualizada`);
            // Registrar log
            await this.logService.logAdminAction(0, 'PLUGIN_CONFIG_UPDATED', `Configuração do plugin ${plugin.name} atualizada`, plugin.server_id);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar configuração do plugin:', error);
            return false;
        }
    }
    /**
     * Listar plugins disponíveis no diretório (apenas JAR)
     */
    async listAvailablePlugins() {
        try {
            const files = await readdir(this.pluginsDir);
            const pluginFiles = files.filter(file => file.endsWith('.jar'));
            return pluginFiles;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar plugins disponíveis:', error);
            return [];
        }
    }
    /**
     * Validar arquivo de plugin antes do upload
     */
    async validatePluginForUpload(filePath) {
        return await this.securityService.validatePluginFile(filePath);
    }
    /**
     * Instalar plugin do arquivo
     */
    async installPluginFromFile(filePath, serverId) {
        try {
            // VALIDAR SEGURANÇA ANTES DE QUALQUER PROCESSAMENTO
            logger_1.Logger.info(`Iniciando instalação de plugin: ${filePath}`);
            const validation = await this.securityService.validatePluginFile(filePath);
            if (!validation.isValid) {
                const errorMessage = `Plugin rejeitado por motivos de segurança: ${validation.errors.join(', ')}`;
                logger_1.Logger.warn(`Plugin rejeitado durante instalação: ${path.basename(filePath)}`, {
                    errors: validation.errors,
                    warnings: validation.warnings,
                    hasVirus: validation.hasVirus
                });
                // Tentar remover arquivo temporário se existir
                try {
                    await this.fileService.deleteFile(filePath);
                }
                catch (error) {
                    logger_1.Logger.warn('Erro ao remover arquivo rejeitado:', error);
                }
                throw new Error(errorMessage);
            }
            // Aceitar apenas arquivos JAR
            if (!validation.isJarFile) {
                throw new Error('Apenas arquivos JAR são permitidos para plugins');
            }
            const fileName = path.basename(filePath);
            const pluginName = fileName.replace(/\.jar$/, '');
            // Mover arquivo para diretório de plugins
            const pluginFilePath = path.join(this.pluginsDir, fileName);
            await this.fileService.copyFile(filePath, pluginFilePath);
            // Criar registro do plugin com metadados extraídos
            const pluginRequest = {
                name: pluginName,
                server_id: serverId,
                file_path: pluginFilePath
            };
            // Adicionar versão se disponível
            if (validation.metadata?.version) {
                pluginRequest.version = validation.metadata.version;
            }
            logger_1.Logger.info(`Plugin validado e instalado com sucesso: ${pluginName}`, {
                warnings: validation.warnings.length,
                metadata: !!validation.metadata
            });
            return await this.create(pluginRequest);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao instalar plugin do arquivo:', error);
            throw error;
        }
    }
    /**
     * Obter estatísticas dos plugins
     */
    async getPluginStats() {
        try {
            const [totalResult] = await this.db.query('SELECT COUNT(*) as count FROM emulator_plugins');
            const [enabledResult] = await this.db.query('SELECT COUNT(*) as count FROM emulator_plugins WHERE enabled = 1');
            const total = totalResult.count || 0;
            const enabled = enabledResult.count || 0;
            const disabled = total - enabled;
            const serverResult = await this.db.query('SELECT server_id, COUNT(*) as count FROM emulator_plugins GROUP BY server_id');
            const pluginsByServer = {};
            serverResult.forEach((row) => {
                pluginsByServer[row.server_id] = row.count;
            });
            return {
                total_plugins: total,
                enabled_plugins: enabled,
                disabled_plugins: disabled,
                plugins_by_server: pluginsByServer
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos plugins:', error);
            return {
                total_plugins: 0,
                enabled_plugins: 0,
                disabled_plugins: 0,
                plugins_by_server: {}
            };
        }
    }
    /**
     * Sincronizar plugins com servidor
     */
    async syncPluginsWithServer(serverId) {
        try {
            const plugins = await this.findAll(serverId);
            for (const plugin of plugins) {
                if (plugin.enabled) {
                    await this.deployPluginToServer(plugin);
                }
                else {
                    await this.undeployPluginFromServer(plugin);
                }
            }
            logger_1.Logger.info(`Plugins sincronizados para servidor ${serverId}`);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao sincronizar plugins:', error);
            throw error;
        }
    }
}
exports.PluginService = PluginService;
//# sourceMappingURL=PluginService.js.map