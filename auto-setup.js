#!/usr/bin/env node

const { execSync, spawn } = require('child_process')
const fs = require('fs')
const path = require('path')
const mysql = require('mysql2/promise')

console.log('🚀 GalaxyPanel v2 - Configuração Automática Completa')
console.log('==================================================\n')

async function setupDatabase() {
  console.log('🗄️  Configurando banco de dados...\n')

  let connection

  try {
    // Tentar conectar como root (sem senha primeiro)
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      port: 3306
    })

    console.log('✅ Conectado ao MySQL como root')

    // Criar banco se não existir
    await connection.execute('CREATE DATABASE IF NOT EXISTS `galaxypanel` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
    console.log('✅ Banco galaxypanel criado/verificado')

    // Criar usuário da aplicação
    try {
      await connection.execute("CREATE USER IF NOT EXISTS 'galaxy_root'@'localhost' IDENTIFIED BY ''")
      await connection.execute("GRANT ALL PRIVILEGES ON *.* TO 'galaxy_root'@'localhost' WITH GRANT OPTION")
      await connection.execute('FLUSH PRIVILEGES')
      console.log('✅ Usuário galaxy_root criado com permissões')
    } catch (error) {
      console.log('⚠️  Usuário galaxy_root já existe ou erro na criação (continuando...)')
    }

    // Configurações do MySQL
    try {
      await connection.execute("SET GLOBAL sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION'")
      await connection.execute('SET GLOBAL max_connections = 1000')
      console.log('✅ Configurações do MySQL aplicadas')
    } catch (error) {
      console.log('⚠️  Erro ao aplicar configurações MySQL (continuando...)')
    }

  } catch (error) {
    console.error('❌ Erro na configuração do banco:', error.message)
    console.log('🔧 Certifique-se de que o MySQL/MariaDB está rodando na porta 3306')
    console.log('🔧 Execute: sudo systemctl start mysql (Linux) ou inicie o XAMPP (Windows)')
    process.exit(1)
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}

function createEnvFile() {
  console.log('\n📝 Criando arquivo .env...\n')

  const envPath = 'backend/.env'
  const examplePath = 'backend/env.example'

  if (!fs.existsSync(examplePath)) {
    console.error('❌ Arquivo env.example não encontrado')
    return false
  }

  const exampleContent = fs.readFileSync(examplePath, 'utf8')

  // Substituir valores para desenvolvimento automático
  const envContent = exampleContent
    .replace('DB_ROOT_USER=galaxy_root', 'DB_ROOT_USER=galaxy_root')
    .replace('DB_ROOT_PASSWORD=your_secure_root_password', 'DB_ROOT_PASSWORD=')
    .replace('DB_PANEL_DATABASE=galaxy_panel', 'DB_PANEL_DATABASE=galaxypanel')
    .replace('JWT_SECRET=your-super-secret-jwt-key-change-this-in-production', `JWT_SECRET=${generateSecret()}`)
    .replace('JWT_RESET_SECRET=your-reset-secret-key-change-this-in-production', `JWT_RESET_SECRET=${generateSecret()}`)
    .replace('NODE_ENV=development', 'NODE_ENV=development')
    .replace('PORT=3000', 'PORT=3000')
    .replace('HOST=localhost', 'HOST=localhost')

  fs.writeFileSync(envPath, envContent)
  console.log('✅ Arquivo .env criado automaticamente')
  return true
}

function generateSecret() {
  return require('crypto').randomBytes(64).toString('hex')
}

async function runMigrations() {
  console.log('\n🏗️  Executando migrações...\n')

  try {
    execSync('cd backend && npm run migrate', { stdio: 'inherit' })
    console.log('✅ Migrações executadas com sucesso')
    return true
  } catch (error) {
    console.error('❌ Erro ao executar migrações:', error.message)
    return false
  }
}

async function insertInitialData() {
  console.log('\n📊 Inserindo dados iniciais...\n')

  let connection

  try {
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'galaxy_root',
      password: '',
      database: 'galaxypanel',
      port: 3306
    })

    console.log('✅ Conectado ao banco galaxypanel')

    // Verificar se já existem dados
    const [adminCheck] = await connection.execute('SELECT COUNT(*) as total FROM administrators')
    const [planCheck] = await connection.execute('SELECT COUNT(*) as total FROM plans')

    if (adminCheck[0].total === 0) {
      // Criar admin inicial
      const bcrypt = require('bcrypt')
      const hashedPassword = await bcrypt.hash('admin123', 12)

      await connection.execute(`
        INSERT INTO administrators (username, email, password, role, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, NOW(), NOW())
      `, ['admin', 'admin@galaxypanel.com', hashedPassword, 'admin', 1])

      console.log('✅ Administrador inicial criado (admin/admin123)')
    } else {
      console.log('✅ Administrador já existe')
    }

    if (planCheck[0].total === 0) {
      // Inserir planos iniciais
      await connection.execute(`
        INSERT INTO plans (name, description, disk_space, emulator_ram, status, price, created_at, updated_at)
        VALUES
        (?, ?, ?, ?, 'active', ?, NOW(), NOW()),
        (?, ?, ?, ?, 'active', ?, NOW(), NOW()),
        (?, ?, ?, ?, 'active', ?, NOW(), NOW())
      `, [
        'Starter', 'Plano básico para iniciantes', 1024, 512, 9.99,
        'Professional', 'Plano profissional', 2048, 1024, 19.99,
        'Enterprise', 'Plano empresarial', 5120, 2048, 39.99
      ])

      console.log('✅ Planos iniciais criados')
    } else {
      console.log('✅ Planos já existem')
    }

  } catch (error) {
    console.error('❌ Erro ao inserir dados iniciais:', error.message)
    return false
  } finally {
    if (connection) {
      await connection.end()
    }
  }

  return true
}

async function main() {
  try {
    // Verificar Node.js
    const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim()
    console.log(`✅ Node.js: ${nodeVersion}`)

    // Verificar npm
    const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim()
    console.log(`✅ npm: ${npmVersion}`)

    // Verificar diretório
    if (!fs.existsSync('package.json') || !fs.existsSync('backend') || !fs.existsSync('frontend')) {
      console.error('❌ Execute este script na raiz do projeto GalaxyPanel v2')
      process.exit(1)
    }

    // 1. Instalar dependências
    console.log('\n📦 Instalando dependências...\n')
    execSync('npm install', { stdio: 'inherit' })
    execSync('npm run install:backend', { stdio: 'inherit' })
    execSync('npm run install:frontend', { stdio: 'inherit' })
    console.log('✅ Dependências instaladas')

    // 2. Configurar banco de dados
    await setupDatabase()

    // 3. Criar arquivo .env
    createEnvFile()

    // 4. Executar migrações
    const migrationsSuccess = await runMigrations()
    if (!migrationsSuccess) {
      console.log('⚠️  Migrações falharam, mas continuando...')
    }

    // 5. Inserir dados iniciais
    await insertInitialData()

    // 6. Construir frontend (opcional)
    console.log('\n🏗️  Construindo frontend...\n')
    try {
      execSync('npm run build:frontend', { stdio: 'inherit' })
      console.log('✅ Frontend construído')
    } catch (error) {
      console.log('⚠️  Erro no build do frontend (continuando...)')
    }

    console.log('\n🎉 INSTALAÇÃO COMPLETA!\n')
    console.log('==================================================')
    console.log('🌟 GalaxyPanel v2 está pronto para uso!')
    console.log('')
    console.log('📊 Credenciais de acesso:')
    console.log('   Admin: admin / admin123')
    console.log('')
    console.log('🚀 Comandos para iniciar:')
    console.log('   npm run start:dev     - Desenvolvimento')
    console.log('   npm run start:prod    - Produção')
    console.log('')
    console.log('🌐 URLs:')
    console.log('   Frontend: http://localhost:5173')
    console.log('   API:      http://localhost:3000')
    console.log('   Health:   http://localhost:3000/health')
    console.log('')
    console.log('📚 Leia o README.md para mais informações!')
    console.log('==================================================')

  } catch (error) {
    console.error('\n❌ ERRO NA INSTALAÇÃO:', error.message)
    console.log('\n🔧 Verifique:')
    console.log('   - MySQL/MariaDB está rodando?')
    console.log('   - Porta 3306 está livre?')
    console.log('   - Usuário root tem permissões?')
    process.exit(1)
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main()
}

module.exports = { setupDatabase, createEnvFile, runMigrations, insertInitialData }
