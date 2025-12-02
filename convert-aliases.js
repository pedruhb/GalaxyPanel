const fs = require('fs');
const path = require('path');

// Mapeamento de aliases para caminhos relativos
const aliasMap = {
  '@/config/': '../config/',
  '@/controllers/': '../controllers/',
  '@/models/': '../models/',
  '@/routes/': '../routes/',
  '@/services/': '../services/',
  '@/middleware/': '../middleware/',
  '@/utils/': '../utils/',
  '@/types': '../types',
  '@/': '../'
};

// Função para converter um arquivo
function convertFile(filePath) {
  console.log(`Convertendo: ${filePath}`);

  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  // Substituir imports
  Object.entries(aliasMap).forEach(([alias, relative]) => {
    const regex = new RegExp(`from ['"]${alias}`, 'g');
    if (regex.test(content)) {
      content = content.replace(regex, `from '${relative}`);
      changed = true;
    }
  });

  if (changed) {
    fs.writeFileSync(filePath, content);
    console.log(`✅ Convertido: ${filePath}`);
  } else {
    console.log(`⚪ Sem alterações: ${filePath}`);
  }
}

// Função recursiva para processar diretório
function processDirectory(dirPath, baseDir = '') {
  const items = fs.readdirSync(dirPath);

  for (const item of items) {
    const fullPath = path.join(dirPath, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules' && item !== 'dist') {
      processDirectory(fullPath, baseDir + item + '/');
    } else if (stat.isFile() && item.endsWith('.ts')) {
      convertFile(fullPath);
    }
  }
}

console.log('🔄 Iniciando conversão de aliases @/ para caminhos relativos...\n');

// Processar backend/src
const backendSrc = path.join(__dirname, 'backend', 'src');
if (fs.existsSync(backendSrc)) {
  processDirectory(backendSrc);
}

console.log('\n✅ Conversão concluída!');
console.log('📝 Arquivos TypeScript convertidos de @/ para caminhos relativos');
console.log('🚀 Agora o servidor deve funcionar sem problemas de aliases');
