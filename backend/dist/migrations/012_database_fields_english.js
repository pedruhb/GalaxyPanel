"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const logger_1 = require("../utils/logger");
async function up(db) {
    logger_1.Logger.info('Renomeando campos da tabela database_releases para inglês...');
    // Renomear colunas
    await db.query('ALTER TABLE database_releases CHANGE COLUMN nome name VARCHAR(100) NOT NULL');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN versao version VARCHAR(20) NOT NULL');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN descricao description TEXT NOT NULL');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN tamanho size BIGINT NOT NULL');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN data_upload upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN arquivo_path file_path VARCHAR(500) NOT NULL');
    logger_1.Logger.info('Campos da tabela database_releases renomeados com sucesso!');
}
async function down(db) {
    logger_1.Logger.info('Revertendo renomeação de campos da tabela database_releases...');
    // Reverter renomeação
    await db.query('ALTER TABLE database_releases CHANGE COLUMN name nome VARCHAR(100) NOT NULL');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN version versao VARCHAR(20) NOT NULL');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN description descricao TEXT NOT NULL');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN size tamanho BIGINT NOT NULL');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN upload_date data_upload TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
    await db.query('ALTER TABLE database_releases CHANGE COLUMN file_path arquivo_path VARCHAR(500) NOT NULL');
    logger_1.Logger.info('Renomeação de campos revertida com sucesso!');
}
//# sourceMappingURL=012_database_fields_english.js.map