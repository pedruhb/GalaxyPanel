// Teste simples para verificar se a rota /admin/login funciona
const axios = require('axios');

async function testLogin() {
  try {
    console.log('🧪 Testando login admin...');

    const response = await axios.post('http://localhost:3000/admin/login', {
      username: 'admin',
      password: 'admin123'
    });

    console.log('✅ Sucesso:', response.data);
  } catch (error) {
    console.log('❌ Erro:', error.response?.data || error.message);
    console.log('Status:', error.response?.status);
    console.log('URL:', error.config?.url);
  }
}

testLogin();
