"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.down = exports.up = void 0;
const logger_1 = require("../utils/logger");
const up = async (db) => {
    try {
        logger_1.Logger.info('Criando tabela admin_api_keys...');
        await db.query(`
      CREATE TABLE IF NOT EXISTS admin_api_keys (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        api_key VARCHAR(255) NOT NULL UNIQUE,
        permissions JSON DEFAULT ('[]'),
        is_active BOOLEAN DEFAULT TRUE,
        last_used_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_api_key (api_key),
        INDEX idx_active (is_active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Criar chave API principal se não existir
        const [existingKeys] = await db.getPool().execute('SELECT id FROM admin_api_keys WHERE name = ? AND is_active = TRUE', ['Principal']);
        if (existingKeys.length === 0) {
            // Gerar chave API
            const apiKey = generateApiKey();
            await db.getPool().execute(`
        INSERT INTO admin_api_keys (name, api_key, permissions, is_active, created_at, updated_at)
        VALUES (?, ?, ?, TRUE, NOW(), NOW())
      `, [
                'Principal',
                apiKey,
                JSON.stringify([
                    'admin.full_access',
                    'servers.manage',
                    'resellers.manage',
                    'users.manage',
                    'plans.manage',
                    'audit.view',
                    'system.monitor'
                ])
            ]);
            logger_1.Logger.info('✅ Chave API principal criada para admin');
        }
    }
    catch (error) {
        logger_1.Logger.error('Erro ao criar tabela admin_api_keys:', error);
        throw error;
    }
};
exports.up = up;
const down = async (db) => {
    try {
        logger_1.Logger.info('Removendo tabela admin_api_keys...');
        await db.query('DROP TABLE IF EXISTS admin_api_keys');
        logger_1.Logger.info('✅ Tabela admin_api_keys removida');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao remover tabela admin_api_keys:', error);
        throw error;
    }
};
exports.down = down;
function generateApiKey() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = 'galaxy_api_key_';
    for (let i = 0; i < 32; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}
//# sourceMappingURL=011_admin_api_keys.js.map