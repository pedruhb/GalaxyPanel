"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TextService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("./LogService");
const CacheService_1 = require("./CacheService");
class TextService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
        this.cache = CacheService_1.CacheService.getInstance();
    }
    /**
     * Listar todos os textos do emulador
     */
    async findAll() {
        try {
            const cacheKey = 'texts:all';
            return await this.cache.getOrSet(cacheKey, async () => {
                const sql = `
          SELECT id, \`key\`, \`value\`, created_at, updated_at
          FROM emulator_texts
          ORDER BY \`key\` ASC
        `;
                const rows = await this.db.query(sql);
                return rows.map(row => ({
                    id: row.id,
                    key: row.key,
                    value: row.value,
                    created_at: new Date(row.created_at),
                    updated_at: new Date(row.updated_at)
                }));
            }, 300); // Cache por 5 minutos
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar textos do emulador:', error);
            return [];
        }
    }
    /**
     * Buscar texto por chave
     */
    async findByKey(key) {
        try {
            const sql = `
        SELECT id, \`key\`, \`value\`, created_at, updated_at
        FROM emulator_texts
        WHERE \`key\` = ?
      `;
            const rows = await this.db.query(sql, [key]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                key: row.key,
                value: row.value,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar texto por chave:', error);
            return null;
        }
    }
    /**
     * Atualizar texto
     */
    async updateText(key, request, adminId) {
        try {
            // Buscar valor anterior para auditoria
            const previousText = await this.findByKey(key);
            const sql = `
        UPDATE emulator_texts
        SET \`value\` = ?, updated_at = NOW()
        WHERE \`key\` = ?
      `;
            const result = await this.db.query(sql, [request.value, key]);
            if (result.affectedRows === 0) {
                return null;
            }
            logger_1.Logger.info(`Texto do emulador atualizado: ${key} = "${request.value}"`);
            // Invalidar cache
            this.cache.del('texts:all');
            this.cache.del(`text:${key}`);
            // Registrar log detalhado de auditoria
            const oldValue = previousText?.value || 'N/A';
            const newValue = request.value;
            await this.logService.logAdminAction(adminId || 0, 'EMULATOR_TEXT_UPDATED', `Texto "${key}" alterado de "${oldValue.length > 50 ? oldValue.substring(0, 50) + '...' : oldValue}" para "${newValue.length > 50 ? newValue.substring(0, 50) + '...' : newValue}"`, undefined);
            return await this.findByKey(key);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar texto:', error);
            throw error;
        }
    }
    /**
     * Buscar textos por padrão
     */
    async searchTexts(search, limit = 50) {
        try {
            const sql = `
        SELECT id, \`key\`, \`value\`, created_at, updated_at
        FROM emulator_texts
        WHERE \`key\` LIKE ? OR \`value\` LIKE ?
        ORDER BY \`key\` ASC
        LIMIT ?
      `;
            const searchPattern = `%${search}%`;
            const rows = await this.db.query(sql, [searchPattern, searchPattern, limit]);
            return rows.map(row => ({
                id: row.id,
                key: row.key,
                value: row.value,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar textos:', error);
            return [];
        }
    }
    /**
     * Obter estatísticas dos textos
     */
    async getTextStats() {
        try {
            const allTexts = await this.findAll();
            if (allTexts.length === 0) {
                return {
                    total_texts: 0,
                    total_characters: 0,
                    average_length: 0,
                    longest_text: null,
                    shortest_text: null
                };
            }
            const totalCharacters = allTexts.reduce((sum, text) => sum + text.value.length, 0);
            const averageLength = Math.round(totalCharacters / allTexts.length);
            const longestText = allTexts.reduce((longest, current) => current.value.length > longest.value.length ? current : longest);
            const shortestText = allTexts.reduce((shortest, current) => current.value.length < shortest.value.length ? current : shortest);
            return {
                total_texts: allTexts.length,
                total_characters: totalCharacters,
                average_length: averageLength,
                longest_text: longestText,
                shortest_text: shortestText
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos textos:', error);
            return {
                total_texts: 0,
                total_characters: 0,
                average_length: 0,
                longest_text: null,
                shortest_text: null
            };
        }
    }
    /**
     * Exportar textos para backup
     */
    async exportTexts() {
        try {
            const texts = await this.findAll();
            const exportData = {};
            texts.forEach(text => {
                exportData[text.key] = text.value;
            });
            return exportData;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar textos:', error);
            return {};
        }
    }
    /**
     * Importar textos de backup
     */
    async importTexts(textData) {
        try {
            let importedCount = 0;
            for (const [key, value] of Object.entries(textData)) {
                const existing = await this.findByKey(key);
                if (existing) {
                    // Atualizar existente
                    await this.updateText(key, { value });
                }
                else {
                    // Inserir novo
                    const sql = `
            INSERT INTO emulator_texts (\`key\`, \`value\`, created_at, updated_at)
            VALUES (?, ?, NOW(), NOW())
          `;
                    await this.db.query(sql, [key, value]);
                }
                importedCount++;
            }
            logger_1.Logger.info(`${importedCount} textos importados`);
            // Registrar log
            await this.logService.logAdminAction(0, 'EMULATOR_TEXTS_IMPORTED', `${importedCount} textos do emulador importados`, undefined);
            return importedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao importar textos:', error);
            throw error;
        }
    }
    /**
     * Resetar textos para valores padrão
     */
    async resetToDefaults() {
        try {
            // Valores padrão comuns do Arcturus
            const defaultTexts = {
                'hotel.name': 'GalaxyPanel',
                'hotel.url': 'http://localhost',
                'welcome.message': 'Bem-vindo ao GalaxyPanel!',
                'navigator.featured.room': '1',
                'moderation.muted': 'Você foi silenciado por um moderador.',
                'moderation.banned': 'Você foi banido do hotel.',
                'catalog.alert.purchased': 'Item comprado com sucesso!',
                'room.full': 'Este quarto está cheio.',
                'user.offline': 'Usuário está offline.'
            };
            return await this.importTexts(defaultTexts);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao resetar textos:', error);
            throw error;
        }
    }
    /**
     * Validar formato do texto
     */
    validateTextValue(value) {
        const errors = [];
        // Verificar se não está vazio
        if (!value || value.trim().length === 0) {
            errors.push('Texto não pode estar vazio');
        }
        // Verificar tamanho máximo (prevenção de overflow)
        if (value.length > 10000) {
            errors.push('Texto muito longo (máximo 10000 caracteres)');
        }
        // Verificar caracteres especiais perigosos
        const dangerousPatterns = [
            /<script/i,
            /javascript:/i,
            /vbscript:/i,
            /on\w+\s*=/i,
            /<iframe/i,
            /<object/i,
            /<embed/i,
            /<form/i,
            /<input/i,
            /<meta/i
        ];
        dangerousPatterns.forEach(pattern => {
            if (pattern.test(value)) {
                errors.push('Texto contém código potencialmente perigoso');
            }
        });
        // Verificar encoding UTF-8 válido
        try {
            decodeURIComponent(encodeURIComponent(value));
        }
        catch {
            errors.push('Texto contém caracteres inválidos');
        }
        return {
            valid: errors.length === 0,
            errors
        };
    }
    /**
     * Verificar integridade dos dados
     */
    async checkDataIntegrity() {
        try {
            const allTexts = await this.findAll();
            const issues = [];
            const missingTexts = [];
            // Textos críticos que deveriam existir
            const criticalTexts = [
                'hotel.name',
                'hotel.url',
                'welcome.message'
            ];
            // Verificar textos críticos
            for (const criticalText of criticalTexts) {
                const exists = allTexts.find(t => t.key === criticalText);
                if (!exists) {
                    missingTexts.push(criticalText);
                }
            }
            // Verificar integridade dos dados
            let corruptedCount = 0;
            for (const text of allTexts) {
                // Verificar se tem chave válida
                if (!text.key || text.key.trim().length === 0) {
                    issues.push(`Texto ID ${text.id} tem chave vazia`);
                    corruptedCount++;
                }
                // Verificar se tem valor válido
                if (text.value === null || text.value === undefined) {
                    issues.push(`Texto "${text.key}" tem valor nulo`);
                    corruptedCount++;
                }
                // Verificar validação de segurança
                if (text.value) {
                    const validation = this.validateTextValue(text.value);
                    if (!validation.valid) {
                        issues.push(`Texto "${text.key}" falha na validação: ${validation.errors.join(', ')}`);
                        corruptedCount++;
                    }
                }
            }
            return {
                total_texts: allTexts.length,
                corrupted_texts: corruptedCount,
                missing_texts: missingTexts,
                issues
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar integridade dos dados:', error);
            throw error;
        }
    }
    /**
     * Limpar textos corrompidos
     */
    async cleanCorruptedTexts() {
        try {
            const integrity = await this.checkDataIntegrity();
            let cleanedCount = 0;
            // Para cada texto corrompido, tentar corrigir ou remover
            for (const issue of integrity.issues) {
                if (issue.includes('tem chave vazia')) {
                    // Remover textos com chave vazia
                    const textId = issue.match(/ID (\d+)/)?.[1];
                    if (textId) {
                        await this.db.query('DELETE FROM emulator_texts WHERE id = ?', [textId]);
                        cleanedCount++;
                    }
                }
                if (issue.includes('tem valor nulo')) {
                    // Definir valor padrão para textos com valor nulo
                    const textKey = issue.match(/"([^"]+)"/)?.[1];
                    if (textKey) {
                        await this.updateText(textKey, { value: '' });
                        cleanedCount++;
                    }
                }
            }
            if (cleanedCount > 0) {
                // Invalidar cache
                this.cache.del('texts:all');
                logger_1.Logger.info(`${cleanedCount} textos corrompidos foram limpos`);
            }
            return cleanedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar textos corrompidos:', error);
            throw error;
        }
    }
}
exports.TextService = TextService;
//# sourceMappingURL=TextService.js.map