#!/usr/bin/env node

// Script para testar se as permissões estão funcionando
const mysql = require('mysql2/promise')

async function testPermissions() {
  let connection

  try {
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'galaxy_root',
      password: '',
      database: 'galaxypanel',
      port: 3306
    })

    console.log('✅ Conectado ao banco')

    // Verificar se há administradores
    const [admins] = await connection.execute('SELECT id, username, email, role FROM administrators LIMIT 5')
    console.log('👥 Administradores encontrados:', admins.length)

    if (admins.length > 0) {
      console.log('📋 Primeiro admin:', {
        id: admins[0].id,
        username: admins[0].username,
        role: admins[0].role
      })
    }

    // Verificar se há entradas de auditoria
    const [audit] = await connection.execute('SELECT COUNT(*) as total FROM audit_logs')
    console.log('📊 Entradas de auditoria:', audit[0].total)

    // Verificar estrutura das tabelas
    const [tables] = await connection.execute('SHOW TABLES LIKE "audit_logs"')
    console.log('📋 Tabela audit_logs existe:', tables.length > 0)

  } catch (error) {
    console.error('❌ Erro:', error.message)
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}

if (require.main === module) {
  testPermissions()
}

module.exports = { testPermissions }
