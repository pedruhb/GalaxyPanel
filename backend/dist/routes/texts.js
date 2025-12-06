"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const TextController_1 = require("../controllers/TextController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const textController = new TextController_1.TextController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Textos do emulador (visualização básica)
router.get('/', textController.index.bind(textController));
router.get('/:key', textController.show.bind(textController));
router.get('/category/:category', textController.getByCategory.bind(textController));
router.post('/validate', textController.validate.bind(textController));
exports.default = router;
//# sourceMappingURL=texts.js.map