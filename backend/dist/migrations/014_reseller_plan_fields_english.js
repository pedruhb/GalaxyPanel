"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const logger_1 = __importDefault(require("../utils/logger"));
exports.default = {
    name: '014_reseller_plan_fields_english',
    async up(db) {
        logger_1.default.info('Renomeando campos da tabela reseller_plans para inglês...');
        // Renomear colunas
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL');
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL');
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL');
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL');
        logger_1.default.info('Campos da tabela reseller_plans renomeados com sucesso!');
    },
    async down(db) {
        logger_1.default.info('Revertendo renomeação de campos da tabela reseller_plans...');
        // Reverter renomeação
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL');
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN disk_space espaco INT NOT NULL');
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN ram_memory memoria_ram INT NOT NULL');
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_hotels max_servidores INT NOT NULL');
        logger_1.default.info('Renomeação de campos revertida com sucesso!');
    }
};
//# sourceMappingURL=014_reseller_plan_fields_english.js.map