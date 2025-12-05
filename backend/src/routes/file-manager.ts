import { Router } from 'express'
import { FileManagerController } from '@/controllers/FileManagerController'
import { authenticateToken, requireAdmin } from '@/middleware/auth'

const router = Router()
const fileManagerController = new FileManagerController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// elFinder connector (compatível com elFinder client)
router.post('/connector', fileManagerController.processElfinder.bind(fileManagerController))

// Criar sessão de gerenciador de arquivos (legado)
router.post('/session', fileManagerController.createSession.bind(fileManagerController))

// Listar arquivos/diretórios
router.get('/files/:sessionId', fileManagerController.listFiles.bind(fileManagerController))

// Ler conteúdo de arquivo
router.get('/files/:sessionId/*', fileManagerController.readFile.bind(fileManagerController))

// Criar diretório
router.post('/directory/:sessionId', fileManagerController.createDirectory.bind(fileManagerController))

// Upload de arquivo
router.post('/upload/:sessionId', fileManagerController.uploadFile.bind(fileManagerController))

// Download de arquivo
router.get('/download/:sessionId/*', fileManagerController.downloadFile.bind(fileManagerController))

// Salvar conteúdo de arquivo
router.put('/files/:sessionId/*', fileManagerController.saveFile.bind(fileManagerController))

// Renomear arquivo/diretório
router.patch('/files/:sessionId/*', fileManagerController.renameFile.bind(fileManagerController))

// Deletar arquivo/diretório
router.delete('/files/:sessionId/*', fileManagerController.deleteFile.bind(fileManagerController))

// Manutenção
router.post('/clean-sessions', requireAdmin, fileManagerController.cleanExpiredSessions.bind(fileManagerController))

// Estatísticas
router.get('/stats', requireAdmin, fileManagerController.stats.bind(fileManagerController))

export default router
