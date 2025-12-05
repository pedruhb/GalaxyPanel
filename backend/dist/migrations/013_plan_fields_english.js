"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const logger_1 = __importDefault(require("../utils/logger"));
exports.default = {
    name: '013_plan_fields_english',
    async up(db) {
        logger_1.default.info('Renomeando campos da tabela plans para inglês...');
        // Renomear colunas
        await db.query('ALTER TABLE plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL');
        await db.query('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL');
        await db.query('ALTER TABLE plans CHANGE COLUMN espaco disk_space INT NOT NULL');
        await db.query('ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL');
        logger_1.default.info('Campos da tabela plans renomeados com sucesso!');
    },
    async down(db) {
        logger_1.default.info('Revertendo renomeação de campos da tabela plans...');
        // Reverter renomeação
        await db.query('ALTER TABLE plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL');
        await db.query('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL');
        await db.query('ALTER TABLE plans CHANGE COLUMN disk_space espaco INT NOT NULL');
        await db.query('ALTER TABLE plans CHANGE COLUMN emulator_ram memoria_ram_emulador INT NOT NULL');
        logger_1.default.info('Renomeação de campos revertida com sucesso!');
    }
};
//# sourceMappingURL=013_plan_fields_english.js.map