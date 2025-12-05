import { Router } from 'express'
import { WHMCSController } from '@/controllers/WHMCSController'
import { authenticateToken, loadPermissions, requirePermission } from '@/middleware/auth'

const router = Router()
const whmcsController = new WHMCSController()

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'WHMCS API is healthy',
    timestamp: new Date().toISOString()
  })
})

// WHMCS API endpoints (authenticated via API key)
router.use(whmcsController.authenticateAPI.bind(whmcsController))

// Account management
router.post('/accounts', whmcsController.createAccount.bind(whmcsController))
router.get('/accounts/:accountId/status', whmcsController.getAccountStatus.bind(whmcsController))
router.post('/accounts/:accountId/suspend', whmcsController.suspendAccount.bind(whmcsController))
router.post('/accounts/:accountId/unsuspend', whmcsController.unsuspendAccount.bind(whmcsController))
router.post('/accounts/:accountId/terminate', whmcsController.terminateAccount.bind(whmcsController))
router.put('/accounts/:accountId/package', whmcsController.changePackage.bind(whmcsController))
router.get('/accounts/:accountId/usage', whmcsController.getUsageStats.bind(whmcsController))
router.post('/accounts/:accountId/login-token', whmcsController.generateLoginToken.bind(whmcsController))

// Admin endpoints
router.post('/admin/login-token', whmcsController.generateAdminLoginToken.bind(whmcsController))

export default router

