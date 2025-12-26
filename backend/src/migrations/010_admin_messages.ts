import Database from '../config/database'
import { Logger } from '../utils/logger'

export const up = async (db: Database): Promise<void> => {
  try {
    Logger.info('Criando tabela admin_messages...')

    await db.queryPanel(`
      CREATE TABLE IF NOT EXISTS admin_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        target ENUM('resellers', 'servers', 'all') NOT NULL DEFAULT 'all',
        active BOOLEAN NOT NULL DEFAULT true,
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        FOREIGN KEY (created_by) REFERENCES administrators(id) ON DELETE CASCADE,
        INDEX idx_target (target),
        INDEX idx_active (active),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)

    // Inserir algumas mensagens de exemplo
    await db.queryPanel(`
      INSERT INTO admin_messages (title, content, target, active, created_by) VALUES
      ('Bem-vindo ao GalaxyPanel', 'Bem-vindo ao novo painel de controle Galaxy! Estamos sempre trabalhando para melhorar sua experiência.', 'all', true, 1),
      ('Manutenção Programada', 'Informamos que haverá manutenção programada no próximo domingo às 02:00. O serviço ficará indisponível por aproximadamente 1 hora.', 'all', false, 1),
      ('Novos Recursos Disponíveis', 'Novos recursos foram adicionados ao painel. Verifique as atualizações em seu dashboard.', 'servers', true, 1)
    `)

    // Inserir dados de teste para servidores
    await db.queryPanel(`
      INSERT INTO servers (client_email, username, password, is_suspended, plan_id, hotel_name, hotel_url, cms_id, tcp_port, mus_port, nitro_port) VALUES
      ('cliente1@email.com', 'hotel1', '$2b$10$hash1', false, 1, 'Hotel Galaxy', 'http://hotel1.galaxyservers.com.br', 'cosmic', 30000, 30001, 30002),
      ('cliente2@email.com', 'hotel2', '$2b$10$hash2', false, 2, 'Star Hotel', 'http://hotel2.galaxyservers.com.br', 'brain', 30003, 30004, 30005),
      ('cliente3@email.com', 'hotel3', '$2b$10$hash3', true, 1, 'Cosmic Hotel', 'http://hotel3.galaxyservers.com.br', 'cosmic', 30006, 30007, 30008),
      ('cliente4@email.com', 'hotel4', '$2b$10$hash4', false, 3, 'Nebula Hotel', 'http://hotel4.galaxyservers.com.br', 'cosmic', 30009, 30010, 30011),
      ('cliente5@email.com', 'hotel5', '$2b$10$hash5', false, 2, 'Orion Hotel', 'http://hotel5.galaxyservers.com.br', 'brain', 30012, 30013, 30014)
    `)

    // Inserir dados de teste para revendedores
    await db.queryPanel(`
      INSERT INTO reseller_accounts (username, email, password, plan_id, used_hotels, used_disk_space, is_active, created_by) VALUES
      ('revendedor1', 'rev1@email.com', '$2b$10$hash_rev1', 1, 2, 2048, true, 1),
      ('revendedor2', 'rev2@email.com', '$2b$10$hash_rev2', 2, 3, 5120, true, 1),
      ('revendedor3', 'rev3@email.com', '$2b$10$hash_rev3', 1, 1, 1024, false, 1),
      ('revendedor4', 'rev4@email.com', '$2b$10$hash_rev4', 3, 5, 10240, true, 1)
    `)

    Logger.info('Tabela admin_messages criada com sucesso!')
  } catch (error) {
    Logger.error('Erro ao criar tabela admin_messages:', error)
    throw error
  }
}

export const down = async (db: Database): Promise<void> => {
  try {
    Logger.info('Removendo tabela admin_messages...')

    await db.queryPanel('DROP TABLE IF EXISTS admin_messages')

    Logger.info('Tabela admin_messages removida com sucesso!')
  } catch (error) {
    Logger.error('Erro ao remover tabela admin_messages:', error)
    throw error
  }
}
