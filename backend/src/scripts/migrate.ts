import * as fs from 'fs/promises'
import * as path from 'path'
import Database from '../config/database'
import { databaseConfig } from '../config'
import { Logger } from '../utils/logger'

interface Migration {
  id: string
  name: string
  up: (db: any) => Promise<void>
  down: (db: any) => Promise<void>
}

class MigrationRunner {
  private db = Database.getInstance()
  private migrationsPath = path.join(__dirname, '..', 'migrations')


  /**
   * Executa todas as migrations pendentes
   */
  async migrate(): Promise<void> {
    Logger.info('Iniciando migrations...')

    // Conectar ao banco de dados
    Logger.info('Conectando ao banco de dados...')
    await this.db.connect(databaseConfig)
    Logger.info('Conexão estabelecida!')

    await this.createMigrationsTable()
    const executedMigrations = await this.getExecutedMigrations()
    const availableMigrations = await this.getAvailableMigrations()

    Logger.info(`Encontradas ${availableMigrations.length} migrations disponíveis:`)
    availableMigrations.forEach(m => Logger.info(`  - ${m.id}: ${m.name}`))

    Logger.info(`Encontradas ${executedMigrations.length} migrations executadas:`)
    executedMigrations.forEach(id => Logger.info(`  - ${id}`))

    const pendingMigrations = availableMigrations.filter(
      migration => !executedMigrations.includes(migration.id)
    )

    Logger.info(`Encontradas ${pendingMigrations.length} migrations pendentes:`)
    pendingMigrations.forEach(m => Logger.info(`  - ${m.id}: ${m.name}`))

    if (pendingMigrations.length === 0) {
      Logger.info('Nenhuma migration pendente encontrada.')
      await this.db.disconnect()
      return
    }

    Logger.info(`Executando ${pendingMigrations.length} migration(s)...`)

    for (const migration of pendingMigrations) {
      try {
        Logger.info(`Executando migration: ${migration.name}`)
        await migration.up(this.db)
        await this.recordMigration(migration.id)
        Logger.info(`Migration executada com sucesso: ${migration.name}`)
      } catch (error) {
        Logger.error(`Erro ao executar migration ${migration.name}:`, error)
        throw error
      }
    }

    Logger.info('Todas as migrations foram executadas com sucesso!')
    await this.db.disconnect()
  }

  /**
   * Reverte a última migration
   */
  async rollback(steps: number = 1): Promise<void> {
    Logger.info(`Revertendo ${steps} migration(s)...`)

    // Conectar ao banco de dados
    await this.db.connect(databaseConfig)

    const executedMigrations = await this.getExecutedMigrations()

    if (executedMigrations.length === 0) {
      Logger.info('Nenhuma migration para reverter.')
      return
    }

    const migrationsToRollback = executedMigrations.slice(-steps)
    const availableMigrations = await this.getAvailableMigrations()

    for (const migrationId of migrationsToRollback.reverse()) {
      const migration = availableMigrations.find(m => m.id === migrationId)

      if (migration) {
        try {
          Logger.info(`Revertendo migration: ${migration.name}`)
          await migration.down(this.db)
          await this.removeMigration(migration.id)
          Logger.info(`Migration revertida com sucesso: ${migration.name}`)
        } catch (error) {
          Logger.error(`Erro ao reverter migration ${migration.name}:`, error)
          throw error
        }
      }
    }

    Logger.info('Migrations revertidas com sucesso!')
    await this.db.disconnect()
  }

  /**
   * Cria tabela de migrations se não existir
   */
  private async createMigrationsTable(): Promise<void> {
    const sql = `
      CREATE TABLE IF NOT EXISTS migrations (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `

    await this.db.queryPanel(sql)
  }

  /**
   * Obtém lista de migrations executadas
   */
  private async getExecutedMigrations(): Promise<string[]> {
    const sql = 'SELECT id FROM migrations ORDER BY executed_at ASC'
    const rows = await this.db.queryPanel(sql) as any[]
    return rows.map(row => row.id)
  }

  /**
   * Registra migration como executada
   */
  private async recordMigration(id: string): Promise<void> {
    const sql = 'INSERT INTO migrations (id, name) VALUES (?, ?)'
    const migrationName = id.split('_').slice(1).join('_')
    await this.db.queryPanel(sql, [id, migrationName])
  }

  /**
   * Remove registro de migration
   */
  private async removeMigration(id: string): Promise<void> {
    const sql = 'DELETE FROM migrations WHERE id = ?'
    await this.db.queryPanel(sql, [id])
  }

  /**
   * Carrega migrations disponíveis
   */
  private async getAvailableMigrations(): Promise<Migration[]> {
    Logger.info(`Procurando migrations em: ${this.migrationsPath}`)

    const files = await fs.readdir(this.migrationsPath)
    Logger.info(`Arquivos encontrados: ${files.length}`)
    files.forEach(f => Logger.info(`  - ${f}`))

    const migrationFiles = files
      .filter(file => file.endsWith('.ts') && !file.includes('.d.ts'))
      .sort()

    Logger.info(`Arquivos de migration filtrados: ${migrationFiles.length}`)
    migrationFiles.forEach(f => Logger.info(`  - ${f}`))

    const migrations: Migration[] = []

    for (const file of migrationFiles) {
      const filePath = path.join(this.migrationsPath, file)
      Logger.info(`Tentando carregar: ${filePath}`)

      try {
        const migrationModule = await import(filePath)
        Logger.info(`Módulo carregado: ${!!migrationModule.up} ${!!migrationModule.down}`)

        if (migrationModule.up && migrationModule.down) {
          const id = file.replace('.ts', '')
          const name = id.split('_').slice(1).join('_')
          Logger.info(`Migration válida: ${id} - ${name}`)

          migrations.push({
            id,
            name,
            up: migrationModule.up,
            down: migrationModule.down
          })
        } else {
          Logger.warn(`Migration inválida (sem up/down): ${file}`)
        }
      } catch (error) {
        Logger.error(`Erro ao carregar migration ${file}:`, error.message)
      }
    }

    Logger.info(`Total de migrations válidas carregadas: ${migrations.length}`)

    return migrations
  }

  /**
   * Lista status das migrations
   */
  async status(): Promise<void> {
    // Conectar ao banco de dados
    await this.db.connect(databaseConfig)

    const executedMigrations = await this.getExecutedMigrations()
    const availableMigrations = await this.getAvailableMigrations()

    Logger.info('=== Status das Migrations ===')
    Logger.info(`Executadas: ${executedMigrations.length}`)
    Logger.info(`Disponíveis: ${availableMigrations.length}`)

    console.table(
      availableMigrations.map(migration => ({
        ID: migration.id,
        Name: migration.name,
        Status: executedMigrations.includes(migration.id) ? '✅ Executada' : '⏳ Pendente'
      }))
    )
    await this.db.disconnect()
  }
}

// Função principal
async function main() {
  const args = process.argv.slice(2)
  const command = args[0] || 'migrate'
  const steps = parseInt(args[1]) || 1

  const runner = new MigrationRunner()

  try {
    switch (command) {
      case 'migrate':
        await runner.migrate()
        break
      case 'rollback':
        await runner.rollback(steps)
        break
      case 'status':
        await runner.status()
        break
      default:
        console.log('Uso: npm run migrate [migrate|rollback|status] [steps]')
        process.exit(1)
    }
  } catch (error) {
    Logger.error('Erro durante execução das migrations:', error)
    process.exit(1)
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main()
}

export default MigrationRunner
