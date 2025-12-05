import dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: '.env' })

// Set test environment
process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-jwt-secret'
process.env.DB_NAME = 'galaxypanel_test'

// Mock external services if needed
jest.mock('../config/database', () => ({
  getInstance: jest.fn(() => ({
    query: jest.fn(),
    execute: jest.fn(),
    connect: jest.fn(),
    end: jest.fn()
  }))
}))

// Global test utilities
global.testUtils = {
  wait: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
  generateId: () => Math.random().toString(36).substr(2, 9),
  generateEmail: () => `test${Date.now()}@example.com`
}

// Cleanup after each test
afterEach(() => {
  jest.clearAllMocks()
})

// Cleanup after all tests
afterAll(async () => {
  // Close database connections, etc.
})
