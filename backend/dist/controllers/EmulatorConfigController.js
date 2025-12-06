"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmulatorConfigController = void 0;
const EmulatorConfigService_1 = require("../services/EmulatorConfigService");
const logger_1 = require("../utils/logger");
class EmulatorConfigController {
    constructor() {
        this.configService = new EmulatorConfigService_1.EmulatorConfigService();
    }
    /**
     * Listar configurações do emulador
     */
    async index(req, res) {
        try {
            const search = req.query.search;
            const page = Math.max(1, parseInt(req.query.page) || 1);
            const limit = Math.min(100, Math.max(10, parseInt(req.query.limit) || 50));
            const offset = (page - 1) * limit;
            let settings;
            let total = 0;
            if (search && search.trim()) {
                // Validar tamanho da busca
                if (search.trim().length < 2) {
                    res.status(400).json({
                        success: false,
                        message: 'Termo de busca deve ter pelo menos 2 caracteres'
                    });
                    return;
                }
                settings = await this.configService.searchSettings(search.trim(), limit);
                total = settings.length;
            }
            else {
                const allSettings = await this.configService.findAll();
                total = allSettings.length;
                settings = allSettings.slice(offset, offset + limit);
            }
            const totalPages = Math.ceil(total / limit);
            const response = {
                success: true,
                data: settings,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: totalPages,
                    has_next: page < totalPages,
                    has_prev: page > 1
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar configurações do emulador:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar configuração por chave
     */
    async show(req, res) {
        try {
            const { key } = req.params;
            if (!key || !key.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Chave da configuração é obrigatória'
                });
                return;
            }
            const setting = await this.configService.findByKey(key.trim());
            if (!setting) {
                res.status(404).json({
                    success: false,
                    message: 'Configuração não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                data: setting
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar configuração:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar configuração
     */
    async update(req, res) {
        try {
            const { key } = req.params;
            const { value } = req.body;
            if (!key || !key.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Chave da configuração é obrigatória'
                });
                return;
            }
            // Validar valor
            const normalizedKey = key.trim();
            const validation = this.configService.validateSettingValue(normalizedKey, value);
            if (!validation.valid) {
                res.status(400).json({
                    success: false,
                    message: 'Valor inválido para esta configuração',
                    errors: { value: validation.errors.join(', ') }
                });
                return;
            }
            const updateRequest = {
                value: value
            };
            const setting = await this.configService.updateSetting(normalizedKey, updateRequest);
            if (!setting) {
                res.status(404).json({
                    success: false,
                    message: 'Configuração não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Configuração atualizada com sucesso',
                data: setting
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar configuração:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar múltiplas configurações
     */
    async bulkUpdate(req, res) {
        try {
            const settings = req.body;
            if (!settings || typeof settings !== 'object') {
                res.status(400).json({
                    success: false,
                    message: 'Dados das configurações são obrigatórios',
                    errors: { settings: 'Dados das configurações devem ser um objeto' }
                });
                return;
            }
            // Validar todas as configurações
            const validationErrors = {};
            Object.entries(settings).forEach(([key, value]) => {
                const validation = this.configService.validateSettingValue(key, value);
                if (!validation.valid) {
                    validationErrors[key] = validation.errors;
                }
            });
            if (Object.keys(validationErrors).length > 0) {
                res.status(400).json({
                    success: false,
                    message: 'Configurações inválidas encontradas',
                    errors: validationErrors
                });
                return;
            }
            const updatedCount = await this.configService.updateMultipleSettings(settings);
            const response = {
                success: true,
                message: `${updatedCount} configurações atualizadas com sucesso`,
                data: { updated_count: updatedCount }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar configurações em lote:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar nova configuração
     */
    async create(req, res) {
        try {
            const { key, value } = req.body;
            if (!key || !key.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Chave da configuração é obrigatória',
                    errors: { key: 'Chave da configuração é obrigatória' }
                });
                return;
            }
            // Validar chave (apenas letras, números, pontos e underscores)
            if (!/^[A-Za-z0-9._]+$/.test(key.trim())) {
                res.status(400).json({
                    success: false,
                    message: 'Chave inválida',
                    errors: { key: 'Chave deve conter apenas letras, números, pontos e underscores' }
                });
                return;
            }
            // Validar valor
            const validation = this.configService.validateSettingValue(key.trim(), value);
            if (!validation.valid) {
                res.status(400).json({
                    success: false,
                    message: 'Valor inválido para esta configuração',
                    errors: { value: validation.errors.join(', ') }
                });
                return;
            }
            const setting = await this.configService.createSetting(key.trim(), value);
            const response = {
                success: true,
                message: 'Configuração criada com sucesso',
                data: setting
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar configuração:', error);
            if (error.message === 'Configuração já existe') {
                res.status(409).json({
                    success: false,
                    message: error.message,
                    errors: { key: 'Já existe uma configuração com esta chave' }
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Deletar configuração
     */
    async destroy(req, res) {
        try {
            const { key } = req.params;
            if (!key || !key.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Chave da configuração é obrigatória'
                });
                return;
            }
            const success = await this.configService.deleteSetting(key.trim());
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Configuração não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Configuração removida com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar configuração:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Exportar configurações
     */
    async export(req, res) {
        try {
            const settings = await this.configService.exportSettings();
            const response = {
                success: true,
                data: settings
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar configurações:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Importar configurações
     */
    async import(req, res) {
        try {
            const { settings } = req.body;
            if (!settings || typeof settings !== 'object') {
                res.status(400).json({
                    success: false,
                    message: 'Dados das configurações são obrigatórios',
                    errors: { settings: 'Dados das configurações devem ser um objeto' }
                });
                return;
            }
            // Validar todas as configurações
            const validationErrors = {};
            Object.entries(settings).forEach(([key, value]) => {
                if (typeof key !== 'string' || key.trim().length === 0) {
                    validationErrors[key] = ['Chave inválida'];
                    return;
                }
                const validation = this.configService.validateSettingValue(key.trim(), value);
                if (!validation.valid) {
                    validationErrors[key] = validation.errors;
                }
            });
            if (Object.keys(validationErrors).length > 0) {
                res.status(400).json({
                    success: false,
                    message: 'Configurações inválidas encontradas',
                    errors: validationErrors
                });
                return;
            }
            const importedCount = await this.configService.importSettings(settings);
            const response = {
                success: true,
                message: `${importedCount} configurações importadas com sucesso`,
                data: { imported_count: importedCount }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao importar configurações:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Resetar configurações para padrão
     */
    async reset(req, res) {
        try {
            const resetCount = await this.configService.resetToDefaults();
            const response = {
                success: true,
                message: `${resetCount} configurações resetadas para valores padrão`,
                data: { reset_count: resetCount }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao resetar configurações:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Estatísticas das configurações
     */
    async stats(req, res) {
        try {
            const stats = await this.configService.getSettingsStats();
            const response = {
                success: true,
                data: stats
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas das configurações:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Configurações agrupadas por categoria
     */
    async getByCategory(req, res) {
        try {
            const categories = await this.configService.getSettingsByCategory();
            const response = {
                success: true,
                data: categories
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter configurações por categoria:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar configurações por categoria
     */
    async getCategory(req, res) {
        try {
            const { category } = req.params;
            if (!category || !category.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Categoria é obrigatória'
                });
                return;
            }
            const categories = await this.configService.getSettingsByCategory();
            const categorySettings = categories[category.trim()];
            if (!categorySettings) {
                res.status(404).json({
                    success: false,
                    message: 'Categoria não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                data: {
                    category: category.trim(),
                    settings: categorySettings
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar configurações por categoria:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Validação de configuração
     */
    async validate(req, res) {
        try {
            const { key, value } = req.body;
            if (!key || typeof key !== 'string') {
                res.status(400).json({
                    success: false,
                    message: 'Chave da configuração é obrigatória'
                });
                return;
            }
            const validation = this.configService.validateSettingValue(key.trim(), value);
            const response = {
                success: true,
                data: {
                    key: key.trim(),
                    value,
                    valid: validation.valid,
                    errors: validation.errors
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao validar configuração:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
}
exports.EmulatorConfigController = EmulatorConfigController;
//# sourceMappingURL=EmulatorConfigController.js.map