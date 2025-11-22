import { ValidationService } from '../services/ValidationService'

describe('ValidationService', () => {
  describe('validateLogin', () => {
    it('should validate correct login data', () => {
      const result = ValidationService.validateLogin({
        username: 'testuser',
        password: 'password123'
      })

      expect(result.isValid).toBe(true)
      expect(result.sanitizedData.username).toBe('testuser')
      expect(result.sanitizedData.password).toBe('password123')
    })

    it('should reject missing username', () => {
      const result = ValidationService.validateLogin({
        password: 'password123'
      })

      expect(result.isValid).toBe(false)
      expect(result.errors.username).toContain('Username é obrigatório')
    })

    it('should reject invalid username characters', () => {
      const result = ValidationService.validateLogin({
        username: 'user@#$%',
        password: 'password123'
      })

      expect(result.isValid).toBe(false)
      expect(result.errors.username).toContain('Username contém caracteres inválidos')
    })
  })

  describe('validateServerCreation', () => {
    it('should validate correct server data', () => {
      const result = ValidationService.validateServerCreation({
        hotel_nome: 'Test Hotel',
        usuario: 'testuser',
        cliente_email: 'test@example.com',
        hotel_url: 'https://test.com',
        senha: 'password123',
        plano: 1
      })

      expect(result.isValid).toBe(true)
      expect(result.sanitizedData.hotel_nome).toBe('Test Hotel')
    })

    it('should reject invalid email', () => {
      const result = ValidationService.validateServerCreation({
        hotel_nome: 'Test Hotel',
        usuario: 'testuser',
        cliente_email: 'invalid-email',
        hotel_url: 'https://test.com',
        senha: 'password123',
        plano: 1
      })

      expect(result.isValid).toBe(false)
      expect(result.errors.cliente_email).toContain('Email inválido')
    })
  })

  describe('validateId', () => {
    it('should validate correct ID', () => {
      const result = ValidationService.validateId(123, 'Test ID')

      expect(result.isValid).toBe(true)
      expect(result.sanitized).toBe(123)
    })

    it('should reject invalid ID', () => {
      const result = ValidationService.validateId('invalid', 'Test ID')

      expect(result.isValid).toBe(false)
      expect(result.error).toContain('deve ser um número positivo')
    })
  })

  describe('validateEmail', () => {
    it('should validate correct email', () => {
      const result = ValidationService.validateEmail('test@example.com')

      expect(result.isValid).toBe(true)
      expect(result.sanitized).toBe('test@example.com')
    })

    it('should reject invalid email', () => {
      const result = ValidationService.validateEmail('invalid-email')

      expect(result.isValid).toBe(false)
      expect(result.error).toContain('Email inválido')
    })
  })

  describe('validatePassword', () => {
    it('should validate strong password', () => {
      const result = ValidationService.validatePassword('StrongPass123!')

      expect(result.isValid).toBe(true)
      expect(result.strength).toBe('strong')
    })

    it('should reject weak password', () => {
      const result = ValidationService.validatePassword('123')

      expect(result.isValid).toBe(false)
      expect(result.error).toContain('pelo menos 8 caracteres')
    })
  })

  describe('validateGeneralInput', () => {
    it('should validate safe input', () => {
      const result = ValidationService.validateGeneralInput(
        'Hello World',
        'Test Field',
        { maxLength: 50 }
      )

      expect(result.isValid).toBe(true)
      expect(result.sanitized).toBe('Hello World')
    })

    it('should reject dangerous input', () => {
      const result = ValidationService.validateGeneralInput(
        '<script>alert("xss")</script>',
        'Test Field'
      )

      expect(result.isValid).toBe(false)
      expect(result.error).toContain('contém conteúdo perigoso')
    })
  })
})
