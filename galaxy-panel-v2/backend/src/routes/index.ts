import { Router } from 'express'
import authRoutes from './auth'
import adminRoutes from './admin'
import serversRoutes from './servers'
import auditRoutes from './audit'
import cmsRoutes from './cms'
import emulatorRoutes from './emulator'
import userRoutes from './users'
import permissionRoutes from './permissions'
import logRoutes from './logs'
import backupRoutes from './backups'
import pluginRoutes from './plugins'
import catalogRoutes from './catalog'
import badgeRoutes from './badges'
import fileManagerRoutes from './file-manager'
import textRoutes from './texts'
import emulatorConfigRoutes from './emulator-config'
import filterRoutes from './filters'
import moderationRoutes from './moderation'
import userManagementRoutes from './user-management'
import mobisRoutes from './mobis'
import resellerRoutes from './resellers'
import userApiRoutes from './user-api'
import whmcsRoutes from './whmcs'

// Import servers routes
import serversRoutes from './servers'

const router = Router()

// API versioning
router.use('/auth', authRoutes)
router.use('/admin', adminRoutes)
router.use('/servers', serversRoutes)
router.use('/audit', auditRoutes)
router.use('/cms', cmsRoutes)
router.use('/emulator', emulatorRoutes)
router.use('/users', userRoutes)
router.use('/permissions', permissionRoutes)
router.use('/logs', logRoutes)
router.use('/backups', backupRoutes)
router.use('/plugins', pluginRoutes)
router.use('/catalog', catalogRoutes)
router.use('/badges', badgeRoutes)
router.use('/file-manager', fileManagerRoutes)
router.use('/texts', textRoutes)
router.use('/emulator-config', emulatorConfigRoutes)
router.use('/filters', filterRoutes)
router.use('/moderation', moderationRoutes)
router.use('/user-management', userManagementRoutes)
router.use('/mobis', mobisRoutes)
router.use('/resellers', resellerRoutes)
router.use('/user-api', userApiRoutes)
router.use('/whmcs', whmcsRoutes)

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '2.0.0'
  })
})

export default router
