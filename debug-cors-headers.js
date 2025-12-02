// Script para testar headers CORS em diferentes cenários
const axios = require('axios');

async function testCORS() {
  const baseURL = 'https://api.galaxyservers.com.br';

  console.log('🧪 Testando Headers CORS - GalaxyPanel');
  console.log('=====================================\n');

  // Teste 1: Login com credenciais inválidas (deve dar 401)
  console.log('📍 Teste 1: Login INVÁLIDO (esperado: 401)');
  try {
    const response1 = await axios.post(`${baseURL}/admin/login`, {
      username: 'invalid',
      password: 'invalid'
    }, {
      headers: {
        'Origin': 'https://panel.galaxyservers.com.br',
        'Content-Type': 'application/json'
      }
    });

    console.log('Status:', response1.status);
    console.log('Headers CORS:');
    Object.entries(response1.headers).forEach(([key, value]) => {
      if (key.toLowerCase().includes('access-control')) {
        console.log(`   ${key}: ${value}`);
      }
    });
  } catch (error) {
    console.log('Status:', error.response?.status || 'ERRO');
    console.log('Headers CORS:');
    if (error.response?.headers) {
      Object.entries(error.response.headers).forEach(([key, value]) => {
        if (key.toLowerCase().includes('access-control')) {
          console.log(`   ${key}: ${value}`);
        }
      });
    }
  }

  console.log('\n' + '='.repeat(50) + '\n');

  // Teste 2: Login com credenciais válidas (deve dar 200)
  console.log('📍 Teste 2: Login VÁLIDO (esperado: 200)');
  try {
    const response2 = await axios.post(`${baseURL}/admin/login`, {
      username: process.argv[2] || 'admin', // Passe username como argumento
      password: process.argv[3] || 'admin123' // Passe password como argumento
    }, {
      headers: {
        'Origin': 'https://panel.galaxyservers.com.br',
        'Content-Type': 'application/json'
      }
    });

    console.log('Status:', response2.status);
    console.log('Headers CORS:');
    Object.entries(response2.headers).forEach(([key, value]) => {
      if (key.toLowerCase().includes('access-control')) {
        console.log(`   ${key}: ${value}`);
      }
    });
  } catch (error) {
    console.log('Status:', error.response?.status || 'ERRO');
    console.log('Headers CORS:');
    if (error.response?.headers) {
      Object.entries(error.response.headers).forEach(([key, value]) => {
        if (key.toLowerCase().includes('access-control')) {
          console.log(`   ${key}: ${value}`);
        }
      });
    }
  }

  console.log('\n💡 Análise:');
  console.log('   - Se headers duplicados apenas no 200: problema no servidor/proxy');
  console.log('   - Se headers duplicados em ambos: problema no backend');
  console.log('   - Use: node debug-cors-headers.js [username] [password]');
}

// Executar apenas se chamado diretamente
if (require.main === module) {
  testCORS().catch(console.error);
}

module.exports = { testCORS };
