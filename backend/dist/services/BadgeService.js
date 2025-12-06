"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BadgeService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("./LogService");
const ServerService_1 = require("./ServerService");
const promise_1 = __importDefault(require("mysql2/promise"));
const FileService_1 = require("./FileService");
const BadgeSecurityService_1 = require("./BadgeSecurityService");
const config_1 = require("../config");
class BadgeService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
        this.serverService = new ServerService_1.ServerService();
        this.fileService = new FileService_1.FileService();
        this.securityService = new BadgeSecurityService_1.BadgeSecurityService();
        this.badgesImagesDir = config_1.config.badges?.uploadPath || './uploads/badges';
    }
    /**
     * Inicializar diretório de imagens de emblemas
     */
    async initialize() {
        try {
            await this.fileService.ensureDirectory(this.badgesImagesDir);
            logger_1.Logger.info(`Diretório de imagens de emblemas inicializado: ${this.badgesImagesDir}`);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao inicializar diretório de imagens de emblemas:', error);
            throw error;
        }
    }
    /**
     * Listar emblemas
     */
    async findAll(activeOnly = false) {
        try {
            let sql = `
        SELECT id, user_id, code, name, description, image_path, is_active, created_by, created_at, updated_at
        FROM badges
        WHERE 1=1
      `;
            const params = [];
            if (activeOnly) {
                sql += ' AND (is_active IS NULL OR is_active = TRUE)';
            }
            sql += ' ORDER BY name ASC';
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                user_id: row.user_id,
                code: row.code,
                name: row.name,
                description: row.description,
                image_path: row.image_path,
                is_active: row.is_active !== 0, // NULL ou TRUE = ativo
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: row.updated_at ? new Date(row.updated_at) : undefined
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar emblemas:', error);
            return [];
        }
    }
    /**
     * Buscar emblema por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT id, user_id, code, name, description, image_path, is_active, created_by, created_at, updated_at
        FROM badges
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                code: row.code,
                name: row.name,
                description: row.description,
                image_path: row.image_path,
                is_active: row.is_active !== 0, // NULL ou TRUE = ativo
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: row.updated_at ? new Date(row.updated_at) : undefined
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar emblema:', error);
            return null;
        }
    }
    /**
     * Buscar emblema por código
     */
    async findByCode(code) {
        try {
            const sql = `
        SELECT id, user_id, code, name, description, image_path, is_active, created_by, created_at, updated_at
        FROM badges
        WHERE code = ?
      `;
            const rows = await this.db.query(sql, [code]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                code: row.code,
                name: row.name,
                description: row.description,
                image_path: row.image_path,
                is_active: row.is_active !== 0, // NULL ou TRUE = ativo
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: row.updated_at ? new Date(row.updated_at) : undefined
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar emblema por código:', error);
            return null;
        }
    }
    /**
     * Buscar emblema por nome
     */
    async findByName(name) {
        try {
            const sql = `
        SELECT id, user_id, code, name, description, image_path, is_active, created_by, created_at, updated_at
        FROM badges
        WHERE name = ?
      `;
            const rows = await this.db.query(sql, [name]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                code: row.code,
                name: row.name,
                description: row.description,
                image_path: row.image_path,
                is_active: row.is_active !== 0, // NULL ou TRUE = ativo
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: row.updated_at ? new Date(row.updated_at) : undefined
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar emblema por nome:', error);
            return null;
        }
    }
    /**
     * Criar emblema
     */
    async create(request, createdBy, userId) {
        try {
            // Garantir que o nome seja sempre em maiúsculo
            request.name = request.name.toUpperCase();
            // Verificar duplicatas por nome se habilitado
            if (config_1.config.badges?.enableDuplicateCheck) {
                const existingByName = await this.findByName(request.name);
                if (existingByName) {
                    throw new Error('Emblema com este nome já existe');
                }
            }
            // Gerar código baseado no username se não fornecido
            let badgeCode = request.code;
            if (!badgeCode) {
                badgeCode = await this.generateUniqueCode(request.name, request.username);
            }
            else {
                // Converter código para maiúsculo se fornecido manualmente
                badgeCode = badgeCode.toUpperCase();
            }
            // Verificar se código já existe
            const existing = await this.findByCode(badgeCode);
            if (existing) {
                throw new Error('Emblema com este código já existe');
            }
            // Validar código (apenas letras, números e underscore)
            if (!/^[A-Z0-9_]+$/.test(badgeCode)) {
                throw new Error('Código do emblema deve conter apenas letras maiúsculas, números e underscore');
            }
            const sql = `
        INSERT INTO badges (user_id, code, name, description, is_active, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, TRUE, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                userId || createdBy, // Usar userId se fornecido, senão usar createdBy
                badgeCode,
                request.name,
                request.description || null,
                createdBy
            ]);
            const badgeId = result.insertId;
            logger_1.Logger.info(`Emblema criado: ${request.name} (${badgeCode}) (ID: ${badgeId})`);
            // Registrar log
            await this.logService.logAdminAction(createdBy, 'BADGE_CREATED', `Emblema ${request.name} (${badgeCode}) criado`, undefined);
            return await this.findById(badgeId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar emblema:', error);
            throw error;
        }
    }
    /**
     * Atualizar emblema
     */
    async update(id, request) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (request.code !== undefined) {
                // Verificar se código já existe (exceto para este emblema)
                const existing = await this.findByCode(request.code);
                if (existing && existing.id !== id) {
                    throw new Error('Emblema com este código já existe');
                }
                // Validar código
                if (!/^[A-Za-z0-9_]+$/.test(request.code)) {
                    throw new Error('Código do emblema deve conter apenas letras, números e underscore');
                }
                updateFields.push('code = ?');
                updateValues.push(request.code);
            }
            if (request.name !== undefined) {
                updateFields.push('name = ?');
                updateValues.push(request.name);
            }
            if (request.description !== undefined) {
                updateFields.push('description = ?');
                updateValues.push(request.description);
            }
            if (request.is_active !== undefined) {
                updateFields.push('is_active = ?');
                updateValues.push(request.is_active ? 1 : 0);
            }
            if (updateFields.length === 0) {
                return await this.findById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE badges SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            const badge = await this.findById(id);
            if (badge) {
                // Registrar log
                await this.logService.logAdminAction(0, 'BADGE_UPDATED', `Emblema ${badge.name} (${badge.code}) atualizado`, undefined);
            }
            return badge;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar emblema:', error);
            throw error;
        }
    }
    /**
     * Deletar emblema
     */
    async delete(id) {
        try {
            const badge = await this.findById(id);
            if (!badge) {
                return false;
            }
            // Verificar se há usuários com este emblema
            const userCount = await this.countUsersWithBadge(badge.code);
            if (userCount > 0) {
                throw new Error('Não é possível deletar emblema que está atribuído a usuários');
            }
            // Remover imagem se existir
            if (badge.image_path) {
                try {
                    await this.fileService.deleteFile(badge.image_path);
                }
                catch (error) {
                    logger_1.Logger.warn(`Erro ao remover imagem do emblema ${id}:`, error);
                }
            }
            const sql = 'DELETE FROM badges WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Emblema removido: ${badge.name} (${badge.code}) (ID: ${id})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'BADGE_DELETED', `Emblema ${badge.name} (${badge.code}) removido`, undefined);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar emblema:', error);
            throw error;
        }
    }
    /**
     * Deletar emblema de um usuário específico
     */
    async deleteBadge(serverId, code) {
        try {
            // Primeiro encontrar o servidor para obter o username
            const server = await this.serverService.findById(serverId);
            if (!server) {
                return false;
            }
            // Conectar ao banco do hotel
            const hotelDb = await this.getHotelConnection(server.username);
            if (!hotelDb) {
                return false;
            }
            // Remover o emblema do usuário
            const deleteSql = 'DELETE FROM user_badges WHERE badge_code = ?';
            await hotelDb.query(deleteSql, [code]);
            logger_1.Logger.info(`Emblema ${code} removido do servidor ${server.username} (ID: ${serverId})`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar emblema do usuário:', error);
            throw error;
        }
    }
    /**
     * Conectar ao banco do hotel
     */
    async getHotelConnection(username) {
        try {
            const connection = await promise_1.default.createConnection({
                host: process.env.DB_HOST || 'localhost',
                user: process.env.DB_USER || 'root',
                password: process.env.DB_PASSWORD || '',
                database: `hotel_${username}`,
                connectTimeout: 5000
            });
            return connection;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao conectar ao banco hotel_${username}:`, error);
            return null;
        }
    }
    /**
     * Contar usuários com um emblema específico
     */
    async countUsersWithBadge(badgeCode) {
        try {
            const sql = 'SELECT COUNT(*) as count FROM user_badges WHERE badge_code = ?';
            const rows = await this.db.query(sql, [badgeCode]);
            return rows[0].count || 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao contar usuários com emblema:', error);
            return 0;
        }
    }
    /**
     * Gerar código único para emblema baseado no username do cliente
     */
    async generateUniqueCode(name, username) {
        // Usar username como prefixo, ou gerar um genérico se não fornecido
        const prefix = username ? username.toUpperCase() : 'SYS';
        // Normalizar nome: remover caracteres especiais, converter para maiúsculo, limitar tamanho
        const normalizedName = name
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '_')
            .substring(0, 8); // Reduzido para dar espaço ao prefixo
        // Combinar prefixo com nome normalizado
        let baseCode = `${prefix}_${normalizedName}`;
        // Garantir unicidade verificando no banco
        let counter = 1;
        let uniqueCode = baseCode;
        while (await this.findByCode(uniqueCode)) {
            uniqueCode = `${baseCode}_${counter}`;
            counter++;
            // Prevenir loop infinito
            if (counter > 1000) {
                uniqueCode = `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
                break;
            }
        }
        return uniqueCode;
    }
    /**
     * Upload completo de emblema (criação + imagem)
     */
    async uploadBadge(request, uploadedBy) {
        try {
            // Criar emblema primeiro
            const createRequest = {
                code: request.code,
                name: request.name,
                description: request.description,
                username: request.username
            };
            const badge = await this.create(createRequest, uploadedBy);
            // Fazer upload da imagem
            const imagePath = await this.uploadBadgeImage(badge.id, request.file.path, request.file.originalname);
            // Retornar badge atualizado com imagem
            return await this.findById(badge.id);
        }
        catch (error) {
            logger_1.Logger.error('Erro no upload completo do emblema:', error);
            throw error;
        }
    }
    /**
     * Upload de imagem para emblema
     */
    async uploadBadgeImage(id, filePath, filename) {
        try {
            const badge = await this.findById(id);
            if (!badge) {
                throw new Error('Emblema não encontrado');
            }
            // Validar arquivo com BadgeSecurityService
            const validation = await this.securityService.validateBadgeFile(filePath, filename);
            if (!validation.isValid) {
                throw new Error(`Arquivo inválido: ${validation.errors.join(', ')}`);
            }
            if (!validation.isSafe) {
                throw new Error('Arquivo não passou na verificação de segurança');
            }
            // Gerar nome único para a imagem (sempre em maiúsculo)
            const extension = filename.split('.').pop();
            const imageName = `BADGE_${badge.code}_${Date.now()}.${extension}`.toUpperCase();
            const imagePath = `${this.badgesImagesDir}/${imageName}`;
            // Mover arquivo para diretório de imagens
            await this.fileService.copyFile(filePath, imagePath);
            // Remover imagem antiga se existir
            if (badge.image_path && badge.image_path !== imagePath) {
                try {
                    await this.fileService.deleteFile(badge.image_path);
                }
                catch (error) {
                    logger_1.Logger.warn('Erro ao remover imagem antiga:', error);
                }
            }
            // Atualizar caminho da imagem no banco
            await this.db.query('UPDATE badges SET image_path = ?, updated_at = NOW() WHERE id = ?', [imagePath, id]);
            logger_1.Logger.info(`Imagem atualizada para emblema ${badge.name} - Validação: ${validation.warnings.length > 0 ? 'Com avisos' : 'OK'}`);
            return imagePath;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao fazer upload de imagem do emblema:', error);
            throw error;
        }
    }
    /**
     * Atribuir emblema a usuário
     */
    async assignBadgeToUser(request, assignedBy) {
        try {
            // Verificar se emblema existe e está ativo
            const badge = await this.findByCode(request.badge_code);
            if (!badge || !badge.is_active) {
                throw new Error('Emblema não encontrado ou inativo');
            }
            // Verificar se usuário já possui este emblema
            const existingBadge = await this.findUserBadge(request.user_id, request.badge_code);
            if (existingBadge) {
                throw new Error('Usuário já possui este emblema');
            }
            const sql = `
        INSERT INTO user_badges (
          user_id, badge_code, badge_name, badge_description, badge_image,
          assigned_by, assigned_at, expires_at, is_permanent
        ) VALUES (?, ?, ?, ?, ?, ?, NOW(), ?, ?)
      `;
            const result = await this.db.query(sql, [
                request.user_id,
                badge.code,
                badge.name,
                badge.description || null,
                badge.image_path || null,
                assignedBy,
                request.expires_at || null,
                request.is_permanent ? 1 : 0
            ]);
            const userBadgeId = result.insertId;
            logger_1.Logger.info(`Emblema ${badge.name} atribuído ao usuário ${request.user_id}`);
            // Registrar log
            await this.logService.logAdminAction(assignedBy, 'BADGE_ASSIGNED', `Emblema ${badge.name} atribuído ao usuário ${request.user_id}`, undefined);
            return await this.findUserBadgeById(userBadgeId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atribuir emblema:', error);
            throw error;
        }
    }
    /**
     * Remover emblema de usuário
     */
    async removeBadgeFromUser(userId, badgeCode, removedBy) {
        try {
            const userBadge = await this.findUserBadge(userId, badgeCode);
            if (!userBadge) {
                return false;
            }
            const sql = 'DELETE FROM user_badges WHERE user_id = ? AND badge_code = ?';
            const result = await this.db.query(sql, [userId, badgeCode]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Emblema ${badgeCode} removido do usuário ${userId}`);
                // Registrar log
                await this.logService.logAdminAction(removedBy, 'BADGE_REMOVED', `Emblema ${badgeCode} removido do usuário ${userId}`, undefined);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover emblema do usuário:', error);
            throw error;
        }
    }
    /**
     * Listar emblemas de um usuário
     */
    async findUserBadges(userId, includeExpired = false) {
        try {
            let sql = `
        SELECT id, user_id, badge_code, badge_name, badge_description, badge_image,
               assigned_by, assigned_at, expires_at, is_permanent
        FROM user_badges
        WHERE user_id = ?
      `;
            const params = [userId];
            if (!includeExpired) {
                sql += ' AND (expires_at IS NULL OR expires_at > NOW() OR is_permanent = TRUE)';
            }
            sql += ' ORDER BY assigned_at DESC';
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                user_id: row.user_id,
                badge_code: row.badge_code,
                badge_name: row.badge_name || row.name,
                badge_description: row.badge_description,
                badge_image: row.badge_image,
                assigned_by: row.assigned_by,
                assigned_at: new Date(row.assigned_at),
                expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
                is_permanent: row.is_permanent === 1
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar emblemas do usuário:', error);
            return [];
        }
    }
    /**
     * Buscar emblema específico de usuário
     */
    async findUserBadge(userId, badgeCode) {
        try {
            const sql = `
        SELECT id, user_id, badge_code, badge_name, badge_description, badge_image,
               assigned_by, assigned_at, expires_at, is_permanent
        FROM user_badges
        WHERE user_id = ? AND badge_code = ?
      `;
            const rows = await this.db.query(sql, [userId, badgeCode]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                badge_code: row.badge_code,
                badge_name: row.badge_name || row.name,
                badge_description: row.badge_description,
                badge_image: row.badge_image,
                assigned_by: row.assigned_by,
                assigned_at: new Date(row.assigned_at),
                expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
                is_permanent: row.is_permanent === 1
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar emblema do usuário:', error);
            return null;
        }
    }
    /**
     * Buscar emblema de usuário por ID
     */
    async findUserBadgeById(id) {
        try {
            const sql = `
        SELECT id, user_id, badge_code, badge_name, badge_description, badge_image,
               assigned_by, assigned_at, expires_at, is_permanent
        FROM user_badges
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                badge_code: row.badge_code,
                badge_name: row.badge_name || row.name,
                badge_description: row.badge_description,
                badge_image: row.badge_image,
                assigned_by: row.assigned_by,
                assigned_at: new Date(row.assigned_at),
                expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
                is_permanent: row.is_permanent === 1
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar emblema de usuário por ID:', error);
            return null;
        }
    }
    /**
     * Limpar emblemas expirados
     */
    async cleanExpiredBadges() {
        try {
            const sql = 'DELETE FROM user_badges WHERE expires_at IS NOT NULL AND expires_at < NOW() AND is_permanent = FALSE';
            const result = await this.db.query(sql);
            const deletedCount = result.affectedRows || 0;
            if (deletedCount > 0) {
                logger_1.Logger.info(`${deletedCount} emblemas expirados removidos`);
                // Registrar log
                await this.logService.logSystemAction('EXPIRED_BADGES_CLEANED', `${deletedCount} emblemas expirados removidos`);
            }
            return deletedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar emblemas expirados:', error);
            return 0;
        }
    }
    /**
     * Obter estatísticas dos emblemas
     */
    async getBadgeStats() {
        try {
            // Contagens básicas
            const [totalBadgesResult] = await this.db.query('SELECT COUNT(*) as count FROM badges');
            const [activeBadgesResult] = await this.db.query('SELECT COUNT(*) as count FROM badges WHERE is_active = TRUE');
            const [totalAssignmentsResult] = await this.db.query('SELECT COUNT(*) as count FROM user_badges');
            const [expiredAssignmentsResult] = await this.db.query('SELECT COUNT(*) as count FROM user_badges WHERE expires_at IS NOT NULL AND expires_at < NOW() AND is_permanent = FALSE');
            // Emblema mais popular
            const [popularBadgeResult] = await this.db.query(`
        SELECT badge_code, COUNT(*) as count
        FROM user_badges
        GROUP BY badge_code
        ORDER BY count DESC
        LIMIT 1
      `);
            return {
                total_badges: totalBadgesResult.count || 0,
                active_badges: activeBadgesResult.count || 0,
                total_assignments: totalAssignmentsResult.count || 0,
                expired_assignments: expiredAssignmentsResult.count || 0,
                most_popular_badge: popularBadgeResult?.badge_code
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos emblemas:', error);
            return {
                total_badges: 0,
                active_badges: 0,
                total_assignments: 0,
                expired_assignments: 0
            };
        }
    }
    /**
     * Importar emblemas do emulador
     */
    async importBadgesFromEmulator(serverId) {
        try {
            // Aqui seria implementada a lógica para importar emblemas
            // do banco de dados do emulador para o painel
            // Por enquanto, apenas retorna 0
            logger_1.Logger.info(`Importação de emblemas do servidor ${serverId} concluída`);
            return 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao importar emblemas do emulador:', error);
            return 0;
        }
    }
}
exports.BadgeService = BadgeService;
//# sourceMappingURL=BadgeService.js.map