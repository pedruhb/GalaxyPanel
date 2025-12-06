"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FilterService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("./LogService");
class FilterService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
    }
    /**
     * Listar filtros de palavras
     */
    async findAll(activeOnly = false) {
        try {
            let sql = `
        SELECT id, word, replacement, severity, is_active, is_regex, created_by, created_at, updated_at
        FROM word_filters
        WHERE 1=1
      `;
            const params = [];
            if (activeOnly) {
                sql += ' AND is_active = TRUE';
            }
            sql += ' ORDER BY severity DESC, word ASC';
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                word: row.word,
                replacement: row.replacement,
                severity: row.severity,
                is_active: row.is_active === 1,
                is_regex: row.is_regex === 1,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar filtros de palavras:', error);
            return [];
        }
    }
    /**
     * Buscar filtro por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT id, word, replacement, severity, is_active, is_regex, created_by, created_at, updated_at
        FROM word_filters
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                word: row.word,
                replacement: row.replacement,
                severity: row.severity,
                is_active: row.is_active === 1,
                is_regex: row.is_regex === 1,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar filtro de palavra:', error);
            return null;
        }
    }
    /**
     * Criar filtro de palavra
     */
    async create(request, createdBy) {
        try {
            // Verificar se palavra já existe
            const existing = await this.findByWord(request.word);
            if (existing) {
                throw new Error('Filtro para esta palavra já existe');
            }
            // Validar palavra
            if (!request.word || request.word.trim().length === 0) {
                throw new Error('Palavra é obrigatória');
            }
            // Validar regex se necessário
            if (request.is_regex) {
                try {
                    new RegExp(request.word);
                }
                catch (error) {
                    throw new Error('Expressão regular inválida');
                }
            }
            const sql = `
        INSERT INTO word_filters (word, replacement, severity, is_active, is_regex, created_by, created_at, updated_at)
        VALUES (?, ?, ?, TRUE, ?, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                request.word.trim(),
                request.replacement?.trim() || null,
                request.severity,
                request.is_regex ? 1 : 0,
                createdBy
            ]);
            const filterId = result.insertId;
            logger_1.Logger.info(`Filtro de palavra criado: ${request.word} (ID: ${filterId})`);
            // Registrar log
            await this.logService.logAdminAction(createdBy, 'FILTER_CREATED', `Filtro criado para palavra: ${request.word} (severidade: ${request.severity})`, undefined);
            return await this.findById(filterId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar filtro de palavra:', error);
            throw error;
        }
    }
    /**
     * Atualizar filtro de palavra
     */
    async update(id, request) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (request.word !== undefined) {
                if (!request.word || request.word.trim().length === 0) {
                    throw new Error('Palavra é obrigatória');
                }
                // Verificar se palavra já existe (exceto para este filtro)
                const existing = await this.findByWord(request.word);
                if (existing && existing.id !== id) {
                    throw new Error('Filtro para esta palavra já existe');
                }
                updateFields.push('word = ?');
                updateValues.push(request.word.trim());
            }
            if (request.replacement !== undefined) {
                updateFields.push('replacement = ?');
                updateValues.push(request.replacement?.trim() || null);
            }
            if (request.severity !== undefined) {
                updateFields.push('severity = ?');
                updateValues.push(request.severity);
            }
            if (request.is_regex !== undefined) {
                // Validar regex se necessário
                if (request.is_regex && request.word) {
                    try {
                        new RegExp(request.word);
                    }
                    catch (error) {
                        throw new Error('Expressão regular inválida');
                    }
                }
                updateFields.push('is_regex = ?');
                updateValues.push(request.is_regex ? 1 : 0);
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
            const sql = `UPDATE word_filters SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            const filter = await this.findById(id);
            if (filter) {
                // Registrar log
                await this.logService.logAdminAction(0, 'FILTER_UPDATED', `Filtro atualizado: ${filter.word}`, undefined);
            }
            return filter;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar filtro de palavra:', error);
            throw error;
        }
    }
    /**
     * Deletar filtro de palavra
     */
    async delete(id) {
        try {
            const filter = await this.findById(id);
            if (!filter) {
                return false;
            }
            const sql = 'DELETE FROM word_filters WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Filtro de palavra removido: ${filter.word} (ID: ${id})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'FILTER_DELETED', `Filtro removido: ${filter.word}`, undefined);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar filtro de palavra:', error);
            return false;
        }
    }
    /**
     * Buscar filtro por palavra
     */
    async findByWord(word) {
        try {
            const sql = 'SELECT id FROM word_filters WHERE word = ?';
            const rows = await this.db.query(sql, [word]);
            if (rows.length === 0) {
                return null;
            }
            return await this.findById(rows[0].id);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar filtro por palavra:', error);
            return null;
        }
    }
    /**
     * Verificar texto contra filtros
     */
    async checkText(text) {
        try {
            if (!text || text.trim().length === 0) {
                return {
                    filtered: false,
                    original: text,
                    filtered_text: text,
                    violations: [],
                    severity: null
                };
            }
            const filters = await this.findAll(true); // Apenas filtros ativos
            const violations = [];
            let filteredText = text;
            let highestSeverity = null;
            for (const filter of filters) {
                let matchFound = false;
                if (filter.is_regex) {
                    try {
                        const regex = new RegExp(filter.word, 'gi');
                        if (regex.test(text)) {
                            matchFound = true;
                            if (filter.replacement) {
                                filteredText = filteredText.replace(regex, filter.replacement);
                            }
                        }
                    }
                    catch (error) {
                        logger_1.Logger.warn(`Erro na regex do filtro ${filter.id}:`, error);
                        continue;
                    }
                }
                else {
                    const lowerText = text.toLowerCase();
                    const lowerWord = filter.word.toLowerCase();
                    if (lowerText.includes(lowerWord)) {
                        matchFound = true;
                        if (filter.replacement) {
                            const regex = new RegExp(filter.word, 'gi');
                            filteredText = filteredText.replace(regex, filter.replacement);
                        }
                    }
                }
                if (matchFound) {
                    violations.push(filter);
                    // Determinar severidade mais alta
                    const severityOrder = { warning: 1, mute: 2, kick: 3, ban: 4 };
                    if (!highestSeverity || severityOrder[filter.severity] > severityOrder[highestSeverity]) {
                        highestSeverity = filter.severity;
                    }
                }
            }
            return {
                filtered: violations.length > 0,
                original: text,
                filtered_text: filteredText,
                violations,
                severity: highestSeverity
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar texto contra filtros:', error);
            return {
                filtered: false,
                original: text,
                filtered_text: text,
                violations: [],
                severity: null
            };
        }
    }
    /**
     * Importar filtros de arquivo
     */
    async importFilters(filtersData, importedBy) {
        try {
            let importedCount = 0;
            for (const filterData of filtersData) {
                try {
                    const existing = await this.findByWord(filterData.word);
                    if (existing) {
                        // Atualizar existente
                        await this.update(existing.id, filterData);
                    }
                    else {
                        // Criar novo
                        await this.create({ ...filterData, created_by: importedBy }, importedBy);
                    }
                    importedCount++;
                }
                catch (error) {
                    logger_1.Logger.warn(`Erro ao importar filtro "${filterData.word}":`, error);
                }
            }
            logger_1.Logger.info(`${importedCount} filtros importados`);
            // Registrar log
            await this.logService.logAdminAction(importedBy, 'FILTERS_IMPORTED', `${importedCount} filtros importados`, undefined);
            return importedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao importar filtros:', error);
            throw error;
        }
    }
    /**
     * Exportar filtros
     */
    async exportFilters() {
        try {
            const filters = await this.findAll();
            return filters.map(filter => ({
                word: filter.word,
                replacement: filter.replacement,
                severity: filter.severity,
                is_active: filter.is_active,
                is_regex: filter.is_regex,
                created_by: filter.created_by
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar filtros:', error);
            return [];
        }
    }
    /**
     * Obter estatísticas dos filtros
     */
    async getFilterStats() {
        try {
            const allFilters = await this.findAll();
            if (allFilters.length === 0) {
                return {
                    total_filters: 0,
                    active_filters: 0,
                    filters_by_severity: {},
                    regex_filters: 0,
                    replacement_filters: 0
                };
            }
            const activeFilters = allFilters.filter(f => f.is_active).length;
            const regexFilters = allFilters.filter(f => f.is_regex).length;
            const replacementFilters = allFilters.filter(f => f.replacement).length;
            const filtersBySeverity = {};
            allFilters.forEach(filter => {
                filtersBySeverity[filter.severity] = (filtersBySeverity[filter.severity] || 0) + 1;
            });
            return {
                total_filters: allFilters.length,
                active_filters: activeFilters,
                filters_by_severity: filtersBySeverity,
                regex_filters: regexFilters,
                replacement_filters: replacementFilters
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos filtros:', error);
            return {
                total_filters: 0,
                active_filters: 0,
                filters_by_severity: {},
                regex_filters: 0,
                replacement_filters: 0
            };
        }
    }
    /**
     * Limpar filtros inativos antigos
     */
    async cleanOldInactiveFilters(daysToKeep = 90) {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
            const sql = 'DELETE FROM word_filters WHERE is_active = FALSE AND updated_at < ?';
            const result = await this.db.query(sql, [cutoffDate]);
            const deletedCount = result.affectedRows || 0;
            if (deletedCount > 0) {
                logger_1.Logger.info(`${deletedCount} filtros inativos antigos removidos`);
                // Registrar log
                await this.logService.logSystemAction('OLD_FILTERS_CLEANED', `${deletedCount} filtros inativos antigos removidos`);
            }
            return deletedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar filtros antigos:', error);
            return 0;
        }
    }
}
exports.FilterService = FilterService;
//# sourceMappingURL=FilterService.js.map