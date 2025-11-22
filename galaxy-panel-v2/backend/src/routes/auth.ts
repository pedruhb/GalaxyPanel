import { Router } from 'express'
import { AuthController } from '@/controllers/AuthController'
import { authenticateToken } from '@/middleware/auth'

const router = Router()
const authController = new AuthController()

// Login
router.post('/login', authController.login.bind(authController))

// Refresh token
router.post('/refresh', authController.refreshToken.bind(authController))

// Verificar token (requer autenticação)
router.get('/verify', authenticateToken, authController.verifyToken.bind(authController))

// Logout (requer autenticação)
router.post('/logout', authenticateToken, authController.logout.bind(authController))

export default router
