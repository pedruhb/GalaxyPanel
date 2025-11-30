"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.down = exports.up = void 0;
const logger_1 = require("../utils/logger");
const up = async (db) => {
    try {
        logger_1.Logger.info('Criando tabela admin_messages...');
        await db.query(`
      CREATE TABLE IF NOT EXISTS admin_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        target ENUM('resellers', 'servers', 'all') NOT NULL DEFAULT 'all',
        active BOOLEAN NOT NULL DEFAULT true,
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        FOREIGN KEY (created_by) REFERENCES administrators(id) ON DELETE CASCADE,
        INDEX idx_target (target),
        INDEX idx_active (active),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Inserir algumas mensagens de exemplo
        await db.query(`
      INSERT INTO admin_messages (title, content, target, active, created_by) VALUES
      ('Bem-vindo ao GalaxyPanel', 'Bem-vindo ao novo painel de controle Galaxy! Estamos sempre trabalhando para melhorar sua experiência.', 'all', true, 1),
      ('Manutenção Programada', 'Informamos que haverá manutenção programada no próximo domingo às 02:00. O serviço ficará indisponível por aproximadamente 1 hora.', 'all', false, 1),
      ('Novos Recursos Disponíveis', 'Novos recursos foram adicionados ao painel. Verifique as atualizações em seu dashboard.', 'servers', true, 1)
    `);
        logger_1.Logger.info('Tabela admin_messages criada com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao criar tabela admin_messages:', error);
        throw error;
    }
};
exports.up = up;
const down = async (db) => {
    try {
        logger_1.Logger.info('Removendo tabela admin_messages...');
        await db.query('DROP TABLE IF EXISTS admin_messages');
        logger_1.Logger.info('Tabela admin_messages removida com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao remover tabela admin_messages:', error);
        throw error;
    }
};
exports.down = down;
//# sourceMappingURL=010_admin_messages.js.map