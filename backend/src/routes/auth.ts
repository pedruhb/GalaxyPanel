import { Router } from 'express'
import { AuthController } from '@/controllers/AuthController'
import { authenticateToken } from '@/middleware/auth'

const router = Router()
const authController = new AuthController()

// Login geral (cliente)
router.post('/login', authController.login.bind(authController))

// Login específico para admin
router.post('/admin/login', authController.adminLogin.bind(authController))

// Login específico para revendedor
router.post('/reseller/login', authController.resellerLogin.bind(authController))

// Refresh token
router.post('/refresh', authController.refreshToken.bind(authController))

// Verificar token (requer autenticação)
router.get('/verify', authenticateToken, authController.verifyToken.bind(authController))

// Logout (requer autenticação)
router.post('/logout', authenticateToken, authController.logout.bind(authController))

// Recuperação de senha
router.post('/forgot-password', authController.forgotPassword.bind(authController))
router.post('/reset-password', authController.resetPassword.bind(authController))

export default router
