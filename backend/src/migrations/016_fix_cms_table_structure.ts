import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Executando migração 016: Verificando e corrigindo estrutura da tabela cms')

    // Verificar se a tabela cms existe
    const tableCheck = await db.queryPanel(`
      SELECT TABLE_NAME
      FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cms'
    `)

    if (tableCheck.length === 0) {
      Logger.info('Tabela cms não existe, criando...')
      await db.queryPanel(`
        CREATE TABLE cms (
          id INT AUTO_INCREMENT PRIMARY KEY,
          type ENUM('cosmic', 'brain') DEFAULT 'cosmic',
          name VARCHAR(255) NOT NULL,
          filename VARCHAR(255),
          version VARCHAR(50),
          size BIGINT DEFAULT 0,
          is_default BOOLEAN DEFAULT FALSE,
          screenshot1 VARCHAR(500),
          screenshot2 VARCHAR(500),
          screenshot3 VARCHAR(500),
          min_plan_id INT,
          file_path VARCHAR(500),
          config_path VARCHAR(500),
          config_content TEXT,
          run_composer_install BOOLEAN DEFAULT FALSE,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

          INDEX idx_is_active (is_active),
          INDEX idx_is_default (is_default),
          INDEX idx_type (type),
          INDEX idx_min_plan (min_plan_id),

          FOREIGN KEY (min_plan_id) REFERENCES plans(id) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `)
      Logger.info('Tabela cms criada com sucesso')
    } else {
      Logger.info('Tabela cms já existe, verificando estrutura...')

      // Verificar e adicionar colunas que podem estar faltando
      const columnsToCheck = [
        'type',
        'name',
        'filename',
        'version',
        'size',
        'is_default',
        'screenshot1',
        'screenshot2',
        'screenshot3',
        'min_plan_id',
        'file_path',
        'config_path',
        'config_content',
        'run_composer_install',
        'is_active'
      ]

      for (const column of columnsToCheck) {
        try {
          const columnCheck = await db.queryPanel(`
            SELECT COLUMN_NAME
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'cms'
            AND COLUMN_NAME = ?
          `, [column])

          if (columnCheck.length === 0) {
            Logger.info(`Adicionando coluna ${column} à tabela cms`)

            let columnDefinition = ''
            switch (column) {
              case 'type':
                columnDefinition = "ADD COLUMN type ENUM('cosmic', 'brain') DEFAULT 'cosmic'"
                break
              case 'name':
                columnDefinition = 'ADD COLUMN name VARCHAR(255) NOT NULL'
                break
              case 'filename':
                columnDefinition = 'ADD COLUMN filename VARCHAR(255)'
                break
              case 'version':
                columnDefinition = 'ADD COLUMN version VARCHAR(50)'
                break
              case 'size':
                columnDefinition = 'ADD COLUMN size BIGINT DEFAULT 0'
                break
              case 'is_default':
                columnDefinition = 'ADD COLUMN is_default BOOLEAN DEFAULT FALSE'
                break
              case 'screenshot1':
              case 'screenshot2':
              case 'screenshot3':
                columnDefinition = `ADD COLUMN ${column} VARCHAR(500)`
                break
              case 'min_plan_id':
                columnDefinition = 'ADD COLUMN min_plan_id INT'
                break
              case 'file_path':
                columnDefinition = 'ADD COLUMN file_path VARCHAR(500)'
                break
              case 'config_path':
                columnDefinition = 'ADD COLUMN config_path VARCHAR(500)'
                break
              case 'config_content':
                columnDefinition = 'ADD COLUMN config_content TEXT'
                break
              case 'run_composer_install':
                columnDefinition = 'ADD COLUMN run_composer_install BOOLEAN DEFAULT FALSE'
                break
              case 'is_active':
                columnDefinition = 'ADD COLUMN is_active BOOLEAN DEFAULT TRUE'
                break
            }

            if (columnDefinition) {
              await db.queryPanel(`ALTER TABLE cms ${columnDefinition}`)
              Logger.info(`Coluna ${column} adicionada`)
            }
          }
        } catch (error) {
          Logger.warn(`Erro ao verificar/adicionar coluna ${column}:`, error.message)
        }
      }

      // Verificar se há índices necessários
      try {
        await db.queryPanel('CREATE INDEX IF NOT EXISTS idx_is_active ON cms (is_active)')
        await db.queryPanel('CREATE INDEX IF NOT EXISTS idx_is_default ON cms (is_default)')
        await db.queryPanel('CREATE INDEX IF NOT EXISTS idx_type ON cms (type)')
        await db.queryPanel('CREATE INDEX IF NOT EXISTS idx_min_plan ON cms (min_plan_id)')
      } catch (error) {
        Logger.warn('Erro ao criar índices:', error.message)
      }
    }

    // Verificar se há dados na tabela
    const dataCheck = await db.queryPanel('SELECT COUNT(*) as total FROM cms')
    Logger.info(`Tabela cms contém ${dataCheck[0].total} registros`)

    // Se não há dados, inserir alguns dados de exemplo
    if (dataCheck[0].total === 0) {
      Logger.info('Inserindo dados de exemplo na tabela cms...')

      try {
        await db.queryPanel(`
          INSERT INTO cms (
            type, name, filename, version, size, is_default,
            run_composer_install, is_active, created_at, updated_at
          ) VALUES
          ('cosmic', 'Cosmic CMS', 'cosmic-v1.0.0.zip', '1.0.0', 5242880, TRUE, TRUE, TRUE, NOW(), NOW()),
          ('brain', 'Brain CMS', 'brain-v1.0.0.zip', '1.0.0', 4194304, FALSE, TRUE, TRUE, NOW(), NOW())
        `)
        Logger.info('Dados de exemplo inseridos na tabela cms')
      } catch (error) {
        Logger.warn('Erro ao inserir dados de exemplo:', error.message)
      }
    }

    Logger.info('Migração 016 concluída com sucesso')
  } catch (error) {
    Logger.error('Erro na migração 016:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Revertendo migração 016: Mantendo estrutura da tabela cms')

    // Não remover a tabela ou colunas para evitar perda de dados
    // Apenas logar que a migração foi revertida
    Logger.info('Migração 016 revertida (estrutura mantida para segurança)')

  } catch (error) {
    Logger.error('Erro ao reverter migração 016:', error)
    throw error
  }
}
