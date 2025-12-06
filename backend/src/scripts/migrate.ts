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
   * Verifica se há migrations que precisam ser re-executadas
   */
  private async checkMigrationsNeedReexecution(availableMigrations: Migration[], executedMigrations: string[]): Promise<Migration[]> {
    const reexecuteMigrations: Migration[] = []

    // Migrations específicas que podem precisar ser re-executadas
    const migrationsToCheck = ['013_plan_fields_english', '014_reseller_plan_fields_english', '017_servers_fields_english']

    for (const migrationName of migrationsToCheck) {
      const migration = availableMigrations.find(m => m.id === migrationName)
      if (migration && executedMigrations.includes(migration.id)) {
        // Verificar se a migration realmente fez efeito
        const needsReexecution = await this.checkMigrationEffect(migration.id)
        if (needsReexecution) {
          Logger.info(`Migration ${migration.id} pode precisar ser re-executada`)
          reexecuteMigrations.push(migration)
        }
      }
    }

    return reexecuteMigrations
  }

  /**
   * Verifica se uma migration teve efeito completo
   */
  private async checkMigrationEffect(migrationId: string): Promise<boolean> {
    try {
      switch (migrationId) {
        case '013_plan_fields_english':
          // Verificar se colunas em português ainda existem
          const [plansColumns] = await this.db.query('DESCRIBE plans')
          const hasPortugueseColumns = (plansColumns as any[]).some((col: any) =>
            ['nome', 'codigo_hestiacp', 'espaco', 'memoria_ram_emulador'].includes(col.Field)
          )
          return hasPortugueseColumns

        case '014_reseller_plan_fields_english':
          // Verificar se colunas em português ainda existem
          const [resellerColumns] = await this.db.query('DESCRIBE reseller_plans')
          const hasPortugueseColumnsReseller = (resellerColumns as any[]).some((col: any) =>
            ['nome', 'espaco', 'memoria_ram', 'max_servidores'].includes(col.Field)
          )
          return hasPortugueseColumnsReseller

        case '017_servers_fields_english':
          // Verificar se colunas em português ainda existem
          const [serverColumns] = await this.db.query('DESCRIBE servers')
          const hasPortugueseColumnsServer = (serverColumns as any[]).some((col: any) =>
            ['cliente_email', 'porta_tcp', 'porta_mus', 'porta_nitro'].includes(col.Field)
          )
          return hasPortugueseColumnsServer

        default:
          return false
      }
    } catch (error) {
      Logger.error(`Erro ao verificar efeito da migration ${migrationId}:`, error)
      return false
    }
  }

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

    const pendingMigrations = availableMigrations.filter(
      migration => !executedMigrations.includes(migration.id)
    )

    if (pendingMigrations.length === 0) {
      Logger.info('Nenhuma migration pendente encontrada.')

      // Verificar se há migrations que precisam ser re-executadas por falha anterior
      Logger.info('Verificando se há migrations que precisam ser re-executadas...')
      const reexecuteMigrations = await this.checkMigrationsNeedReexecution(availableMigrations, executedMigrations)

      if (reexecuteMigrations.length > 0) {
        Logger.info(`Re-executando ${reexecuteMigrations.length} migration(s) que podem ter falhado...`)
        for (const migration of reexecuteMigrations) {
          try {
            Logger.info(`Re-executando migration: ${migration.name}`)
            await migration.up(this.db)
            await this.recordMigration(migration.id)
            Logger.info(`Migration re-executada com sucesso: ${migration.name}`)
          } catch (error) {
            Logger.error(`Erro ao re-executar migration ${migration.name}:`, error)
            throw error
          }
        }
      }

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

    await this.db.query(sql)
  }

  /**
   * Obtém lista de migrations executadas
   */
  private async getExecutedMigrations(): Promise<string[]> {
    const sql = 'SELECT id FROM migrations ORDER BY executed_at ASC'
    const rows = await this.db.query(sql) as any[]
    return rows.map(row => row.id)
  }

  /**
   * Registra migration como executada
   */
  private async recordMigration(id: string): Promise<void> {
    const sql = 'INSERT INTO migrations (id, name) VALUES (?, ?)'
    const migrationName = id.split('_').slice(1).join('_')
    await this.db.query(sql, [id, migrationName])
  }

  /**
   * Remove registro de migration
   */
  private async removeMigration(id: string): Promise<void> {
    const sql = 'DELETE FROM migrations WHERE id = ?'
    await this.db.query(sql, [id])
  }

  /**
   * Carrega migrations disponíveis
   */
  private async getAvailableMigrations(): Promise<Migration[]> {
    const files = await fs.readdir(this.migrationsPath)
    const migrationFiles = files
      .filter(file => file.endsWith('.ts') && !file.includes('.d.ts'))
      .sort()

    const migrations: Migration[] = []

    for (const file of migrationFiles) {
      const filePath = path.join(this.migrationsPath, file)
      const migrationModule = await import(filePath)

      if (migrationModule.up && migrationModule.down) {
        const id = file.replace('.ts', '')
        const name = id.split('_').slice(1).join('_')

        migrations.push({
          id,
          name,
          up: migrationModule.up,
          down: migrationModule.down
        })
      }
    }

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
