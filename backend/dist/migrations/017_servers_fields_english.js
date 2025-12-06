"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const logger_1 = __importDefault(require("../utils/logger"));
exports.default = {
    name: '017_servers_fields_english',
    async up(db) {
        logger_1.default.info('Renaming server table fields to English...');
        // Rename columns in servers table
        await db.query('ALTER TABLE servers CHANGE COLUMN cliente_email client_email VARCHAR(255) NOT NULL');
        await db.query('ALTER TABLE servers CHANGE COLUMN porta_tcp tcp_port INT NOT NULL');
        await db.query('ALTER TABLE servers CHANGE COLUMN porta_mus mus_port INT NOT NULL');
        await db.query('ALTER TABLE servers CHANGE COLUMN porta_nitro nitro_port INT NOT NULL');
        logger_1.default.info('Server table fields renamed to English successfully!');
    },
    async down(db) {
        logger_1.default.info('Reverting server table fields to Portuguese...');
        // Revert column names
        await db.query('ALTER TABLE servers CHANGE COLUMN client_email cliente_email VARCHAR(255) NOT NULL');
        await db.query('ALTER TABLE servers CHANGE COLUMN tcp_port porta_tcp INT NOT NULL');
        await db.query('ALTER TABLE servers CHANGE COLUMN mus_port porta_mus INT NOT NULL');
        await db.query('ALTER TABLE servers CHANGE COLUMN nitro_port porta_nitro INT NOT NULL');
        logger_1.default.info('Server table fields reverted to Portuguese successfully!');
    }
};
//# sourceMappingURL=017_servers_fields_english.js.map