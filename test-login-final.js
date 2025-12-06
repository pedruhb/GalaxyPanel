// Teste final para verificar se a rota /admin/login funciona
const axios = require('axios');

async function testLogin() {
  try {
    console.log('🧪 Testando login admin final...');

    const response = await axios.post('http://localhost:3000/admin/login', {
      username: 'admin',
      password: 'admin123'
    });

    console.log('✅ Sucesso!');
    console.log('Status:', response.status);
    console.log('Dados:', JSON.stringify(response.data, null, 2));

  } catch (error) {
    console.log('❌ Erro:');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Dados:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('Erro de conexão:', error.message);
    }
  }
}

testLogin();
