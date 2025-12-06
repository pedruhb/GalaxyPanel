// Teste rápido do middleware
const express = require('express');
const app = express();

app.use(express.json());

// Simular o middleware condicional do admin.ts
app.use((req, res, next) => {
  console.log(`[${req.method}] ${req.path}`);

  // Se for POST /login, pula autenticação
  if (req.method === 'POST' && req.path === '/login') {
    console.log('🎯 ADMIN LOGIN - PULANDO AUTENTICAÇÃO');
    console.log('   Headers keys:', Object.keys(req.headers));
    console.log('   Authorization header:', req.headers.authorization);
    console.log('   Body:', JSON.stringify(req.body, null, 2));
    return next();
  }

  // Simular autenticação falhando
  console.log('🔐 AUTHENTICATE TOKEN MIDDLEWARE:');
  console.log('   Authorization header exists:', !!req.headers.authorization);
  console.log('   Token extracted: false');
  console.log('❌ AUTH FAILED: Token de autenticação não fornecido');

  return res.status(401).json({
    success: false,
    message: 'Token de autenticação não fornecido'
  });
});

// Rota de login
app.post('/login', (req, res) => {
  console.log('🎯 ADMIN LOGIN ROUTE EXECUTING:');
  console.log('   Body:', JSON.stringify(req.body, null, 2));

  res.json({
    success: true,
    message: 'Login realizado com sucesso',
    data: {
      tokens: { access_token: 'fake_token' },
      user: { id: 1, username: 'admin' }
    }
  });
});

// Rota protegida
app.get('/dashboard', (req, res) => {
  res.json({ success: true, message: 'Dashboard' });
});

app.listen(3002, () => {
  console.log('🧪 Test server running on port 3002');
  console.log('📡 Test endpoints:');
  console.log('   POST http://localhost:3002/login - Deve funcionar');
  console.log('   GET http://localhost:3002/dashboard - Deve falhar com 401');
});
