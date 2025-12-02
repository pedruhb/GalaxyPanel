import { Router } from 'express'
import { ReinstallController } from '../controllers/ReinstallController'
import { authenticateToken } from '../middleware/auth'

const router = Router()
const reinstallController = new ReinstallController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Reinicialização de CMS
router.post('/cms', reinstallController.reinstallCMS.bind(reinstallController))

// Reinicialização de banco de dados
router.post('/database', reinstallController.reinstallDatabase.bind(reinstallController))

// Reinicialização de emulador
router.post('/emulator', reinstallController.reinstallEmulator.bind(reinstallController))

// Listar versões disponíveis
router.get('/cms/versions', reinstallController.listAvailableCMS.bind(reinstallController))
router.get('/emulator/versions', reinstallController.listAvailableEmulators.bind(reinstallController))

export default router
