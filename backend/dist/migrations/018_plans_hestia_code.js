"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const logger_1 = __importDefault(require("../utils/logger"));
exports.default = {
    name: '018_plans_hestia_code',
    async up(db) {
        logger_1.default.info('Ensuring plans table hestia_code column is correctly named...');
        // Check if column exists with old name and rename it
        try {
            await db.query('DESCRIBE plans codigo_hestiacp');
            logger_1.default.info('Found codigo_hestiacp column, renaming to hestia_code...');
            await db.query('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL');
        }
        catch (error) {
            logger_1.default.info('codigo_hestiacp column not found or already renamed');
        }
        // Verify the column exists with correct name
        try {
            await db.query('DESCRIBE plans hestia_code');
            logger_1.default.info('hestia_code column verified successfully');
        }
        catch (error) {
            logger_1.default.error('hestia_code column missing after migration attempt');
            throw error;
        }
        logger_1.default.info('Plans table hestia_code column migration completed successfully!');
    },
    async down(db) {
        logger_1.default.info('Reverting plans table hestia_code column...');
        // Check if column exists with new name and rename it back
        try {
            await db.query('DESCRIBE plans hestia_code');
            logger_1.default.info('Found hestia_code column, reverting to codigo_hestiacp...');
            await db.query('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL');
        }
        catch (error) {
            logger_1.default.info('hestia_code column not found or already reverted');
        }
        logger_1.default.info('Plans table hestia_code column reverted successfully!');
    }
};
//# sourceMappingURL=018_plans_hestia_code.js.map