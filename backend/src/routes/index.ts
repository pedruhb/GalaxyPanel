import { Router } from 'express'
import authRoutes from './auth'
import adminRoutes from './admin'
import serversRoutes from './servers'
import auditRoutes from './audit'
import cmsRoutes from './cms'
import databaseRoutes from './database'
import emulatorRoutes from './emulator'
import userRoutes from './users'
import logRoutes from './logs'
import backupRoutes from './backups'
import pluginRoutes from './plugins'
import badgeRoutes from './badges'
import fileManagerRoutes from './file-manager'
import textRoutes from './texts'
import emulatorConfigRoutes from './emulator-config'
import userManagementRoutes from './user-management'
import mobisRoutes from './mobis'
import resellerRoutes from './resellers'
import userApiRoutes from './user-api'
import whmcsRoutes from './whmcs'
import plansRoutes from './plans'
import messagesRoutes from './messages'
import reinstallRoutes from './reinstall'

const router = Router()

// API versioning
router.use('/auth', authRoutes)
router.use('/admin', adminRoutes)
router.use('/servers', serversRoutes)
router.use('/audit', auditRoutes)
router.use('/cms', cmsRoutes)
router.use('/database', databaseRoutes)
router.use('/emulator', emulatorRoutes)
router.use('/users', userRoutes)
router.use('/logs', logRoutes)
router.use('/backups', backupRoutes)
router.use('/plugins', pluginRoutes)
router.use('/badges', badgeRoutes)
router.use('/file-manager', fileManagerRoutes)
router.use('/texts', textRoutes)
router.use('/emulator-config', emulatorConfigRoutes)
router.use('/user-management', userManagementRoutes)
router.use('/mobis', mobisRoutes)
router.use('/resellers', resellerRoutes)
router.use('/user-api', userApiRoutes)
router.use('/whmcs', whmcsRoutes)
router.use('/plans', plansRoutes)
router.use('/messages', messagesRoutes)
router.use('/reinstall', reinstallRoutes)

// Version endpoint
router.get('/version', (req, res) => {
  res.json({
    version: '2.0.0',
    name: 'Galaxy Panel API',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  })
})

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '2.0.0'
  })
})

export default router
