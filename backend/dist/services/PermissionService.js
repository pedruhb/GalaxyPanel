"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
class PermissionService {
    constructor() {
        this.db = database_1.default.getInstance();
    }
    /**
     * Busca permissões de um plano
     */
    async findByPlanId(planId) {
        try {
            const sql = 'SELECT * FROM plan_permissions WHERE id = ?';
            const rows = await this.db.query(sql, [planId]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            const permissions = { id: row.id };
            // Converter valores 0/1 para boolean
            Object.keys(row).forEach(key => {
                if (key !== 'id') {
                    permissions[key] = row[key] === 1 || row[key] === '1';
                }
            });
            return permissions;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar permissões do plano:', error);
            throw error;
        }
    }
    /**
     * Atualiza permissões de um plano
     */
    async updatePlanPermissions(planId, permissions) {
        try {
            const updateFields = [];
            const updateValues = [];
            Object.entries(permissions).forEach(([key, value]) => {
                updateFields.push(`${key} = ?`);
                updateValues.push(value ? 1 : 0);
            });
            if (updateFields.length === 0) {
                return await this.findByPlanId(planId);
            }
            updateValues.push(planId);
            const sql = `UPDATE plan_permissions SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            logger_1.Logger.info(`Permissões atualizadas para o plano: ${planId}`);
            return await this.findByPlanId(planId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar permissões do plano:', error);
            throw error;
        }
    }
    /**
     * Cria permissões padrão para um novo plano
     */
    async createDefaultPermissions(planId) {
        try {
            // Verificar se já existe
            const existing = await this.findByPlanId(planId);
            if (existing) {
                return existing;
            }
            // Inserir permissões padrão (básicas)
            const defaultPermissions = {
                id: planId,
                login: 1,
                // Permissões básicas
                domains_management: 1,
                dns_management: 1,
                dns_add: 1,
                password_change: 1,
                // Emblemas básicos
                badges_create: 1,
                badges_view: 1,
                badges_edit: 1,
                badges_delete: 1,
                // Filtros básicos
                filter_management: 1,
                filter_add: 1,
                filter_delete: 1,
                // Usuários básicos
                users_search: 1,
                users_info: 1,
                users_online: 1,
                // Relatórios básicos
                online_reports: 1,
                // Todas as outras permissões como 0 (false)
            };
            // Adicionar todas as permissões como 0 por padrão
            const allPermissions = this.getAllPermissionKeys();
            allPermissions.forEach(permission => {
                if (!(permission in defaultPermissions)) {
                    defaultPermissions[permission] = 0;
                }
            });
            const columns = Object.keys(defaultPermissions);
            const values = Object.values(defaultPermissions);
            const placeholders = columns.map(() => '?').join(', ');
            const sql = `INSERT INTO plan_permissions (${columns.join(', ')}) VALUES (${placeholders})`;
            await this.db.query(sql, values);
            logger_1.Logger.info(`Permissões padrão criadas para o plano: ${planId}`);
            return await this.findByPlanId(planId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar permissões padrão:', error);
            throw error;
        }
    }
    /**
     * Copia permissões de um plano para outro
     */
    async copyPermissions(fromPlanId, toPlanId) {
        try {
            const sourcePermissions = await this.findByPlanId(fromPlanId);
            if (!sourcePermissions) {
                throw new Error('Plano de origem não encontrado');
            }
            // Remover o ID para copiar apenas as permissões
            const { id, ...permissions } = sourcePermissions;
            await this.updatePlanPermissions(toPlanId, permissions);
            logger_1.Logger.info(`Permissões copiadas do plano ${fromPlanId} para ${toPlanId}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao copiar permissões:', error);
            throw error;
        }
    }
    /**
     * Lista todas as permissões disponíveis
     */
    getAllPermissions() {
        return this.getAllPermissionKeys();
    }
    /**
     * Obtém todas as chaves de permissão
     */
    getAllPermissionKeys() {
        return [
            // Login
            'login',
            // Logs
            'logs_conversations', 'logs_console', 'logs_login', 'logs_room_purchases',
            'logs_pay', 'logs_staff', 'logs_trades', 'logs_rares', 'logs_panel',
            'logs_marketplace', 'logs_chooser_mobis', 'logs_name_changes', 'logs_events',
            // Gerenciamento de catálogo
            'catalog_pages_management', 'catalog_items_management', 'catalog_pages_delete',
            'image_upload', 'catalog_pages_edit', 'catalog_items_edit', 'catalog_items_delete',
            'catalog_icon_upload',
            // Emblemas
            'badges_create', 'badges_view', 'badges_edit', 'badges_delete',
            // Filtros e bans
            'filter_management', 'filter_add', 'filter_delete',
            'bans_management', 'bans_delete', 'ip_management', 'ip_accounts_management',
            // Usuários
            'users_search', 'users_badges', 'users_badges_delete', 'users_rooms',
            'users_edit', 'users_info', 'users_rank_edit', 'users_credits_edit',
            'users_online', 'users_staff', 'users_inventory', 'users_items',
            'users_groups', 'users_ltds', 'users_fakes', 'users_credits_give',
            // Raros
            'rares_add', 'rares_view', 'rares_delete', 'rares_edit', 'rares_delete_added',
            // Relatórios
            'online_reports', 'event_reports',
            // VIP
            'vip_add', 'vip_users', 'vip_users_edit', 'vip_logs', 'vip_users_remove',
            // Staff
            'staff_alert_send', 'texts_management', 'texts_edit', 'mobis_add',
            // Emulador
            'emulator_management', 'emulator_config_management', 'emulator_plugins_management',
            // Sistema
            'files_management', 'database_management', 'permissions_management',
            'permissions_edit', 'panel_permissions_management', 'panel_permissions_edit',
            'panel_config_management', 'backups_management', 'plugins_management',
            'plugins_add', 'hk_config', 'hk_reinstall',
            // Domínios
            'domains_management', 'dns_management', 'dns_add', 'password_change', 'domain_add',
            // Reinstalações
            'cms_reinstall', 'database_reinstall', 'player_reinstall', 'emulator_reinstall',
            'catalog_reinstall', 'cms_config', 'cms_config_panel'
        ];
    }
    /**
     * Agrupa permissões por categoria
     */
    groupPermissionsByCategory() {
        const permissions = this.getAllPermissions();
        return {
            login: permissions.filter(p => p === 'login'),
            logs: permissions.filter(p => p.startsWith('logs_')),
            catalog: permissions.filter(p => p.includes('catalog_') || p.includes('image_upload')),
            badges: permissions.filter(p => p.includes('badge')),
            moderation: permissions.filter(p => p.includes('filter_') || p.includes('ban') || p.includes('ip_')),
            users: permissions.filter(p => p.startsWith('users_')),
            rares: permissions.filter(p => p.startsWith('rares_')),
            reports: permissions.filter(p => p.includes('reports')),
            vip: permissions.filter(p => p.startsWith('vip_')),
            staff: permissions.filter(p => p.includes('staff_') || p.includes('texts_') || p.includes('mobis_')),
            emulator: permissions.filter(p => p.includes('emulator_')),
            system: permissions.filter(p => p.includes('files_') || p.includes('database_') || p.includes('permissions_') ||
                p.includes('panel_') || p.includes('backup') || p.includes('plugin') ||
                p.includes('hk_')),
            domains: permissions.filter(p => p.includes('domain') || p.includes('dns_') || p.includes('password_change')),
            reinstall: permissions.filter(p => p.includes('reinstall') || p.includes('cms_config'))
        };
    }
    /**
     * Valida se uma permissão existe
     */
    isValidPermission(permission) {
        return this.getAllPermissions().includes(permission);
    }
    /**
     * Conta planos com permissões específicas
     */
    async countPlansWithPermission(permission) {
        try {
            if (!this.isValidPermission(permission)) {
                return 0;
            }
            const sql = `SELECT COUNT(*) as count FROM plan_permissions WHERE ${permission} = 1`;
            const rows = await this.db.query(sql);
            return rows[0].count || 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao contar planos com permissão:', error);
            return 0;
        }
    }
    /**
     * Reseta permissões de um plano para padrão
     */
    async resetPlanPermissions(planId) {
        try {
            // Remover permissões existentes
            const deleteSql = 'DELETE FROM plan_permissions WHERE id = ?';
            await this.db.query(deleteSql, [planId]);
            // Criar permissões padrão
            return await this.createDefaultPermissions(planId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao resetar permissões:', error);
            throw error;
        }
    }
    /**
     * Exporta permissões de um plano
     */
    async exportPlanPermissions(planId) {
        try {
            const permissions = await this.findByPlanId(planId);
            if (!permissions) {
                return null;
            }
            // Remover campos internos
            const { id, ...exportData } = permissions;
            return {
                id: planId,
                ...exportData
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar permissões:', error);
            throw error;
        }
    }
    /**
     * Importa permissões para um plano
     */
    async importPlanPermissions(planId, permissions) {
        try {
            // Filtrar apenas permissões válidas
            const validPermissions = {};
            Object.entries(permissions).forEach(([key, value]) => {
                if (this.isValidPermission(key)) {
                    validPermissions[key] = value;
                }
            });
            return await this.updatePlanPermissions(planId, validPermissions);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao importar permissões:', error);
            throw error;
        }
    }
}
exports.PermissionService = PermissionService;
//# sourceMappingURL=PermissionService.js.map