"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
// Load environment variables
dotenv_1.default.config({ path: '.env' });
// Set test environment
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.DB_NAME = 'galaxypanel_test';
// Mock external services if needed
jest.mock('../config/database', () => ({
    getInstance: jest.fn(() => ({
        query: jest.fn(),
        execute: jest.fn(),
        connect: jest.fn(),
        end: jest.fn()
    }))
}));
// Global test utilities
global.testUtils = {
    wait: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
    generateId: () => Math.random().toString(36).substr(2, 9),
    generateEmail: () => `test${Date.now()}@example.com`
};
// Cleanup after each test
afterEach(() => {
    jest.clearAllMocks();
});
// Cleanup after all tests
afterAll(async () => {
    // Close database connections, etc.
});
//# sourceMappingURL=setup.js.map