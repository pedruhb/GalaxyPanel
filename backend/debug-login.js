// Script para debugar o problema do login admin
const express = require('express');
const { AuthController } = require('./dist/controllers/AuthController');

const app = express();
app.use(express.json());

const authController = new AuthController();

// Teste direto da rota /admin/login
app.post('/admin/login', async (req, res) => {
  console.log('=== RECEBIDA REQUISIÇÃO /admin/login ===');
  console.log('Headers:', JSON.stringify(req.headers, null, 2));
  console.log('Body:', JSON.stringify(req.body, null, 2));
  console.log('Path:', req.path);
  console.log('Method:', req.method);

  // Chamar o método adminLogin diretamente
  try {
    await authController.adminLogin(req, res);
  } catch (error) {
    console.error('Erro no adminLogin:', error);
    res.status(500).json({ success: false, message: 'Erro interno', error: error.message });
  }
});

// Middleware de debug para todas as rotas
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  if (req.path.includes('login')) {
    console.log('Headers Authorization:', req.headers.authorization);
    console.log('Body:', req.body);
  }
  next();
});

// Teste de conectividade
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`🚀 Debug server running on port ${PORT}`);
  console.log(`📡 Test endpoints:`);
  console.log(`   GET  http://localhost:${PORT}/health`);
  console.log(`   POST http://localhost:${PORT}/admin/login`);
  console.log(`\n💡 Example curl:`);
  console.log(`curl -X POST http://localhost:${PORT}/admin/login \\
  -H "Content-Type: application/json" \\
  -d '{"username":"admin","password":"admin123"}'`);
});
