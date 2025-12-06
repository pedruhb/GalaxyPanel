"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TextController = void 0;
const TextService_1 = require("../services/TextService");
const logger_1 = require("../utils/logger");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
class TextController {
    constructor() {
        // Rate limiter para operações de escrita
        this.writeLimiter = (0, express_rate_limit_1.default)({
            windowMs: 15 * 60 * 1000, // 15 minutos
            max: 50, // limite de 50 requests por janela
            message: {
                success: false,
                message: 'Muitas solicitações. Tente novamente em 15 minutos.',
                error: 'RATE_LIMIT_EXCEEDED'
            },
            standardHeaders: true,
            legacyHeaders: false,
        });
        // Rate limiter para operações de leitura
        this.readLimiter = (0, express_rate_limit_1.default)({
            windowMs: 15 * 60 * 1000, // 15 minutos
            max: 200, // limite de 200 requests por janela
            message: {
                success: false,
                message: 'Muitas solicitações. Tente novamente em 15 minutos.',
                error: 'RATE_LIMIT_EXCEEDED'
            },
            standardHeaders: true,
            legacyHeaders: false,
        });
        this.textService = new TextService_1.TextService();
    }
    /**
     * Listar textos do emulador
     */
    async index(req, res) {
        try {
            const search = req.query.search;
            const page = Math.max(1, parseInt(req.query.page) || 1);
            const limit = Math.min(100, Math.max(10, parseInt(req.query.limit) || 50));
            const offset = (page - 1) * limit;
            let texts;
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
                texts = await this.textService.searchTexts(search.trim(), limit);
                total = texts.length; // Para busca, retornamos todos os resultados encontrados
            }
            else {
                // Para listagem completa, implementaríamos paginação no service
                texts = await this.textService.findAll();
                total = texts.length;
                texts = texts.slice(offset, offset + limit);
            }
            const totalPages = Math.ceil(total / limit);
            const response = {
                success: true,
                data: texts,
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
            logger_1.Logger.error('Erro ao listar textos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined,
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Buscar texto por chave
     */
    async show(req, res) {
        try {
            const { key } = req.params;
            if (!key || !key.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Chave do texto é obrigatória'
                });
                return;
            }
            const text = await this.textService.findByKey(key.trim());
            if (!text) {
                res.status(404).json({
                    success: false,
                    message: 'Texto não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                data: text
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar texto:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar texto
     */
    async update(req, res) {
        try {
            const { key } = req.params;
            const { value } = req.body;
            // Sanitizar entrada
            const sanitizedKey = key?.toString().trim();
            const sanitizedValue = value?.toString().trim();
            // Validações de entrada
            if (!sanitizedKey) {
                res.status(400).json({
                    success: false,
                    message: 'Chave do texto é obrigatória',
                    errors: { key: 'Chave do texto é obrigatória' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Validar formato da chave (apenas letras, números, pontos e underscores)
            if (!/^[a-zA-Z0-9._]+$/.test(sanitizedKey)) {
                res.status(400).json({
                    success: false,
                    message: 'Formato da chave inválido',
                    errors: { key: 'Chave deve conter apenas letras, números, pontos e underscores' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (sanitizedKey.length > 100) {
                res.status(400).json({
                    success: false,
                    message: 'Chave do texto muito longa',
                    errors: { key: 'Chave deve ter no máximo 100 caracteres' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!sanitizedValue) {
                res.status(400).json({
                    success: false,
                    message: 'Valor do texto é obrigatório',
                    errors: { value: 'Valor do texto é obrigatório' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Verificar tamanho mínimo do valor
            if (sanitizedValue.length < 1) {
                res.status(400).json({
                    success: false,
                    message: 'Valor do texto não pode estar vazio',
                    errors: { value: 'Valor do texto não pode estar vazio' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Validar o texto
            const validation = this.textService.validateTextValue(sanitizedValue);
            if (!validation.valid) {
                res.status(400).json({
                    success: false,
                    message: 'Texto inválido',
                    errors: { value: validation.errors.join(', ') }
                });
                return;
            }
            const updateRequest = {
                value: sanitizedValue
            };
            const currentUser = req.user;
            const text = await this.textService.updateText(sanitizedKey, updateRequest, currentUser?.id);
            if (!text) {
                res.status(404).json({
                    success: false,
                    message: 'Texto não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Texto atualizado com sucesso',
                data: text
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar texto:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Exportar textos
     */
    async export(req, res) {
        try {
            const texts = await this.textService.exportTexts();
            const response = {
                success: true,
                data: texts
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar textos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Importar textos
     */
    async import(req, res) {
        try {
            const { texts } = req.body;
            if (!texts || typeof texts !== 'object') {
                res.status(400).json({
                    success: false,
                    message: 'Dados de textos são obrigatórios',
                    errors: { texts: 'Dados de textos devem ser um objeto' }
                });
                return;
            }
            // Validar todos os textos
            const validationErrors = {};
            Object.entries(texts).forEach(([key, value]) => {
                if (typeof value !== 'string') {
                    validationErrors[key] = ['Valor deve ser uma string'];
                    return;
                }
                const validation = this.textService.validateTextValue(value);
                if (!validation.valid) {
                    validationErrors[key] = validation.errors;
                }
            });
            if (Object.keys(validationErrors).length > 0) {
                res.status(400).json({
                    success: false,
                    message: 'Textos inválidos encontrados',
                    errors: validationErrors
                });
                return;
            }
            const importedCount = await this.textService.importTexts(texts);
            const response = {
                success: true,
                message: `${importedCount} textos importados com sucesso`,
                data: { imported_count: importedCount }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao importar textos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Resetar textos para padrão
     */
    async reset(req, res) {
        try {
            const resetCount = await this.textService.resetToDefaults();
            const response = {
                success: true,
                message: `${resetCount} textos resetados para valores padrão`,
                data: { reset_count: resetCount }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao resetar textos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Estatísticas dos textos
     */
    async stats(req, res) {
        try {
            const stats = await this.textService.getTextStats();
            const response = {
                success: true,
                data: stats
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos textos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar textos por categoria/prefixo
     */
    async getByCategory(req, res) {
        try {
            const { category } = req.params;
            const limit = req.query.limit ? parseInt(req.query.limit) : 100;
            if (!category || !category.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Categoria é obrigatória'
                });
                return;
            }
            const texts = await this.textService.searchTexts(`${category}.`, limit);
            const response = {
                success: true,
                data: {
                    category: category.trim(),
                    texts
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar textos por categoria:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Validação de texto
     */
    async validate(req, res) {
        try {
            const { value } = req.body;
            if (!value || typeof value !== 'string') {
                res.status(400).json({
                    success: false,
                    message: 'Valor do texto é obrigatório',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const validation = this.textService.validateTextValue(value);
            const response = {
                success: true,
                data: {
                    value,
                    valid: validation.valid,
                    errors: validation.errors
                },
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao validar texto:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Verificar integridade dos dados
     */
    async checkIntegrity(req, res) {
        try {
            const integrity = await this.textService.checkDataIntegrity();
            const response = {
                success: true,
                data: integrity,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar integridade:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Limpar dados corrompidos
     */
    async cleanCorrupted(req, res) {
        try {
            const cleanedCount = await this.textService.cleanCorruptedTexts();
            const response = {
                success: true,
                message: `${cleanedCount} textos corrompidos foram limpos`,
                data: { cleaned_count: cleanedCount },
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar dados corrompidos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
}
exports.TextController = TextController;
//# sourceMappingURL=TextController.js.map