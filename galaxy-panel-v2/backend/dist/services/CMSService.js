"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CMSService = void 0;
const database_1 = __importDefault(require("@/config/database"));
const logger_1 = require("@/utils/logger");
const path_1 = __importDefault(require("path"));
const promises_1 = __importDefault(require("fs/promises"));
class CMSService {
    constructor() {
        this.db = database_1.default.getInstance();
    }
    /**
     * Busca todas as CMS ativas
     */
    async findAll() {
        try {
            const sql = `
        SELECT id, tipo, nome, nome_arquivo, print1, print2, print3, plano_minimo,
               arquivo_path, config_path, config_content, ativo, created_at, updated_at
        FROM cms
        WHERE ativo = 1
        ORDER BY nome ASC
      `;
            const rows = await this.db.query(sql);
            return rows.map(row => ({
                id: row.id,
                tipo: row.tipo,
                nome: row.nome,
                nome_arquivo: row.nome_arquivo,
                print1: row.print1,
                print2: row.print2,
                print3: row.print3,
                plano_minimo: row.plano_minimo,
                arquivo_path: row.arquivo_path,
                config_path: row.config_path,
                config_content: row.config_content,
                ativo: Boolean(row.ativo),
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar CMS:', error);
            throw error;
        }
    }
    /**
     * Busca CMS por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT id, tipo, nome, nome_arquivo, print1, print2, print3, plano_minimo,
               arquivo_path, config_path, config_content, ativo, created_at, updated_at
        FROM cms
        WHERE id = ? AND ativo = 1
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                tipo: row.tipo,
                nome: row.nome,
                nome_arquivo: row.nome_arquivo,
                print1: row.print1,
                print2: row.print2,
                print3: row.print3,
                plano_minimo: row.plano_minimo,
                arquivo_path: row.arquivo_path,
                config_path: row.config_path,
                config_content: row.config_content,
                ativo: Boolean(row.ativo),
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar CMS por ID:', error);
            throw error;
        }
    }
    /**
     * Cria uma nova CMS
     */
    async create(data) {
        try {
            const sql = `
        INSERT INTO cms (tipo, nome, nome_arquivo, print1, print2, print3, plano_minimo,
                        arquivo_path, config_path, config_content, ativo, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                data.tipo,
                data.nome,
                data.nome_arquivo,
                data.print1 || null,
                data.print2 || null,
                data.print3 || null,
                data.plano_minimo,
                data.arquivo_path,
                data.config_path,
                data.config_content
            ]);
            const cmsId = result.insertId;
            return await this.findById(cmsId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar CMS:', error);
            throw error;
        }
    }
    /**
     * Atualiza uma CMS existente
     */
    async update(id, data) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (data.tipo !== undefined) {
                updateFields.push('tipo = ?');
                updateValues.push(data.tipo);
            }
            if (data.nome !== undefined) {
                updateFields.push('nome = ?');
                updateValues.push(data.nome);
            }
            if (data.nome_arquivo !== undefined) {
                updateFields.push('nome_arquivo = ?');
                updateValues.push(data.nome_arquivo);
            }
            if (data.print1 !== undefined) {
                updateFields.push('print1 = ?');
                updateValues.push(data.print1);
            }
            if (data.print2 !== undefined) {
                updateFields.push('print2 = ?');
                updateValues.push(data.print2);
            }
            if (data.print3 !== undefined) {
                updateFields.push('print3 = ?');
                updateValues.push(data.print3);
            }
            if (data.plano_minimo !== undefined) {
                updateFields.push('plano_minimo = ?');
                updateValues.push(data.plano_minimo);
            }
            if (data.arquivo_path !== undefined) {
                updateFields.push('arquivo_path = ?');
                updateValues.push(data.arquivo_path);
            }
            if (data.config_path !== undefined) {
                updateFields.push('config_path = ?');
                updateValues.push(data.config_path);
            }
            if (data.config_content !== undefined) {
                updateFields.push('config_content = ?');
                updateValues.push(data.config_content);
            }
            if (data.ativo !== undefined) {
                updateFields.push('ativo = ?');
                updateValues.push(data.ativo ? 1 : 0);
            }
            if (updateFields.length === 0) {
                return await this.findById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `
        UPDATE cms
        SET ${updateFields.join(', ')}
        WHERE id = ?
      `;
            await this.db.query(sql, updateValues);
            return await this.findById(id);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar CMS:', error);
            throw error;
        }
    }
    /**
     * Remove uma CMS (soft delete)
     */
    async delete(id) {
        try {
            const sql = 'UPDATE cms SET ativo = 0, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            return result.affectedRows > 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover CMS:', error);
            throw error;
        }
    }
    /**
     * Processa o conteúdo da configuração com variáveis
     */
    processConfigContent(configContent, variables) {
        let processed = configContent;
        // Substituir todas as variáveis {{variable}}
        Object.entries(variables).forEach(([key, value]) => {
            const regex = new RegExp(`{{${key}}}`, 'g');
            processed = processed.replace(regex, value);
        });
        return processed;
    }
    /**
     * Verifica se o arquivo da CMS existe
     */
    async checkCMSFile(cms) {
        try {
            const cmsDir = path_1.default.join(process.cwd(), 'uploads', 'cms');
            const filePath = path_1.default.join(cmsDir, cms.arquivo_path);
            await promises_1.default.access(filePath);
            return true;
        }
        catch (error) {
            return false;
        }
    }
    /**
     * Busca CMS por tipo e plano mínimo
     */
    async findByTypeAndPlan(tipo, planoMinimo) {
        try {
            const sql = `
        SELECT id, tipo, nome, nome_arquivo, print1, print2, print3, plano_minimo,
               arquivo_path, config_path, config_content, ativo, created_at, updated_at
        FROM cms
        WHERE tipo = ? AND plano_minimo <= ? AND ativo = 1
        ORDER BY nome ASC
      `;
            const rows = await this.db.query(sql, [tipo, planoMinimo]);
            return rows.map(row => ({
                id: row.id,
                tipo: row.tipo,
                nome: row.nome,
                nome_arquivo: row.nome_arquivo,
                print1: row.print1,
                print2: row.print2,
                print3: row.print3,
                plano_minimo: row.plano_minimo,
                arquivo_path: row.arquivo_path,
                config_path: row.config_path,
                config_content: row.config_content,
                ativo: Boolean(row.ativo),
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar CMS por tipo e plano:', error);
            throw error;
        }
    }
}
exports.CMSService = CMSService;
//# sourceMappingURL=CMSService.js.map