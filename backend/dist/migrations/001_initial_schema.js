"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
async function up(db) {
    // Create administrators table
    await db.query(`
    CREATE TABLE administrators (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      email VARCHAR(255),
      role ENUM('admin', 'moderator') DEFAULT 'admin',
      is_active BOOLEAN DEFAULT TRUE,
      last_login TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_username (username),
      INDEX idx_is_active (is_active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create plans table
    await db.query(`
    CREATE TABLE plans (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      hestia_name VARCHAR(255) NOT NULL,
      description TEXT,
      disk_space INT NOT NULL COMMENT 'Disk space in MB',
      bandwidth INT DEFAULT 0 COMMENT 'Bandwidth in GB, 0 = unlimited',
      max_databases INT DEFAULT 1,
      max_domains INT DEFAULT 1,
      price DECIMAL(10,2) DEFAULT 0.00,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_is_active (is_active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create servers table
    await db.query(`
    CREATE TABLE servers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      client_email VARCHAR(255) NOT NULL,
      username VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      is_suspended BOOLEAN DEFAULT FALSE,
      plan_id INT NOT NULL,
      hotel_name VARCHAR(255) NOT NULL,
      hotel_url VARCHAR(255) NOT NULL,
      cms_type ENUM('cosmic', 'brain') DEFAULT 'cosmic',
      tcp_port INT NOT NULL,
      mus_port INT NOT NULL,
      nitro_port INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE RESTRICT,
      INDEX idx_username (username),
      INDEX idx_plan_id (plan_id),
      INDEX idx_is_suspended (is_suspended),
      INDEX idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create cms table
    await db.query(`
    CREATE TABLE cms (
      id INT AUTO_INCREMENT PRIMARY KEY,
      type ENUM('cosmic', 'brain') NOT NULL,
      name VARCHAR(255) NOT NULL,
      filename VARCHAR(255) NOT NULL,
      screenshot1 VARCHAR(500),
      screenshot2 VARCHAR(500),
      screenshot3 VARCHAR(500),
      min_plan_id INT DEFAULT 1,
      file_path VARCHAR(500) NOT NULL,
      config_path VARCHAR(500) NOT NULL,
      config_content LONGTEXT NOT NULL,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_type (type),
      INDEX idx_is_active (is_active),
      INDEX idx_min_plan_id (min_plan_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create emulator_instances table
    await db.query(`
    CREATE TABLE emulator_instances (
      id INT AUTO_INCREMENT PRIMARY KEY,
      server_id INT NOT NULL,
      username VARCHAR(255) NOT NULL,
      status ENUM('stopped', 'starting', 'running', 'stopping', 'error') DEFAULT 'stopped',
      screen_name VARCHAR(255),
      config_path VARCHAR(500),
      log_file VARCHAR(500),
      pid INT,
      started_at TIMESTAMP NULL,
      stopped_at TIMESTAMP NULL,
      last_error TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE,
      INDEX idx_server_id (server_id),
      INDEX idx_username (username),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create plan_permissions table
    await db.query(`
    CREATE TABLE plan_permissions (
      id INT,
      login BOOLEAN DEFAULT 1,
      logs_conversations BOOLEAN DEFAULT 0,
      logs_console BOOLEAN DEFAULT 0,
      logs_login BOOLEAN DEFAULT 0,
      logs_room_purchases BOOLEAN DEFAULT 0,
      logs_pay BOOLEAN DEFAULT 0,
      logs_staff BOOLEAN DEFAULT 0,
      logs_trades BOOLEAN DEFAULT 0,
      logs_rares BOOLEAN DEFAULT 0,
      logs_panel BOOLEAN DEFAULT 0,
      logs_marketplace BOOLEAN DEFAULT 0,
      logs_chooser_mobis BOOLEAN DEFAULT 0,
      logs_name_changes BOOLEAN DEFAULT 0,
      logs_events BOOLEAN DEFAULT 0,
      catalog_pages_management BOOLEAN DEFAULT 0,
      catalog_items_management BOOLEAN DEFAULT 0,
      catalog_pages_delete BOOLEAN DEFAULT 0,
      image_upload BOOLEAN DEFAULT 0,
      catalog_pages_edit BOOLEAN DEFAULT 0,
      catalog_items_edit BOOLEAN DEFAULT 0,
      catalog_items_delete BOOLEAN DEFAULT 0,
      staff_alert_send BOOLEAN DEFAULT 0,
      texts_management BOOLEAN DEFAULT 0,
      texts_edit BOOLEAN DEFAULT 0,
      mobis_add BOOLEAN DEFAULT 0,
      emulator_management BOOLEAN DEFAULT 0,
      files_management BOOLEAN DEFAULT 0,
      database_management BOOLEAN DEFAULT 0,
      permissions_management BOOLEAN DEFAULT 0,
      permissions_edit BOOLEAN DEFAULT 0,
      panel_permissions_management BOOLEAN DEFAULT 0,
      panel_permissions_edit BOOLEAN DEFAULT 0,
      panel_config_management BOOLEAN DEFAULT 0,
      emulator_config_management BOOLEAN DEFAULT 0,
      emulator_plugins_management BOOLEAN DEFAULT 0,
      backups_management BOOLEAN DEFAULT 0,
      plugins_management BOOLEAN DEFAULT 0,
      plugins_add BOOLEAN DEFAULT 0,
      domains_management BOOLEAN DEFAULT 1,
      dns_management BOOLEAN DEFAULT 1,
      dns_add BOOLEAN DEFAULT 1,
      password_change BOOLEAN DEFAULT 1,
      catalog_icon_upload BOOLEAN DEFAULT 0,
      badges_create BOOLEAN DEFAULT 1,
      badges_view BOOLEAN DEFAULT 1,
      badges_edit BOOLEAN DEFAULT 1,
      badges_delete BOOLEAN DEFAULT 1,
      filter_management BOOLEAN DEFAULT 1,
      filter_add BOOLEAN DEFAULT 1,
      filter_delete BOOLEAN DEFAULT 1,
      bans_management BOOLEAN DEFAULT 1,
      bans_delete BOOLEAN DEFAULT 1,
      ip_management BOOLEAN DEFAULT 1,
      ip_accounts_management BOOLEAN DEFAULT 1,
      users_search BOOLEAN DEFAULT 1,
      users_badges BOOLEAN DEFAULT 1,
      users_badges_delete BOOLEAN DEFAULT 1,
      users_rooms BOOLEAN DEFAULT 1,
      users_edit BOOLEAN DEFAULT 1,
      users_info BOOLEAN DEFAULT 1,
      users_rank_edit BOOLEAN DEFAULT 1,
      users_credits_edit BOOLEAN DEFAULT 1,
      users_online BOOLEAN DEFAULT 1,
      users_staff BOOLEAN DEFAULT 1,
      users_inventory BOOLEAN DEFAULT 1,
      users_items BOOLEAN DEFAULT 1,
      users_groups BOOLEAN DEFAULT 1,
      users_ltds BOOLEAN DEFAULT 1,
      users_fakes BOOLEAN DEFAULT 1,
      users_credits_give BOOLEAN DEFAULT 1,
      rares_add BOOLEAN DEFAULT 1,
      rares_view BOOLEAN DEFAULT 1,
      rares_delete BOOLEAN DEFAULT 1,
      rares_edit BOOLEAN DEFAULT 1,
      rares_delete_added BOOLEAN DEFAULT 1,
      online_reports BOOLEAN DEFAULT 1,
      event_reports BOOLEAN DEFAULT 1,
      vip_add BOOLEAN DEFAULT 1,
      vip_users BOOLEAN DEFAULT 1,
      vip_users_edit BOOLEAN DEFAULT 1,
      vip_logs BOOLEAN DEFAULT 1,
      vip_users_remove BOOLEAN DEFAULT 1,
      cms_reinstall BOOLEAN DEFAULT 1,
      database_reinstall BOOLEAN DEFAULT 1,
      player_reinstall BOOLEAN DEFAULT 1,
      emulator_reinstall BOOLEAN DEFAULT 1,
      hk_reinstall BOOLEAN DEFAULT 1,
      catalog_reinstall BOOLEAN DEFAULT 1,
      cms_config BOOLEAN DEFAULT 1,
      hk_config BOOLEAN DEFAULT 1,
      cms_config_panel BOOLEAN DEFAULT 1,
      domain_add BOOLEAN DEFAULT 1,
      INDEX idx_id (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create logs table
    await db.query(`
    CREATE TABLE logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      server_id INT,
      user_id INT,
      action VARCHAR(255) NOT NULL,
      details TEXT,
      ip_address VARCHAR(45),
      user_agent TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_server_id (server_id),
      INDEX idx_user_id (user_id),
      INDEX idx_action (action),
      INDEX idx_created_at (created_at),
      FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES administrators(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create admin_logs table (separate for admin actions)
    await db.query(`
    CREATE TABLE admin_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      admin_id INT,
      server_id INT,
      action VARCHAR(255) NOT NULL,
      details TEXT,
      ip_address VARCHAR(45),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_admin_id (admin_id),
      INDEX idx_server_id (server_id),
      INDEX idx_created_at (created_at),
      FOREIGN KEY (admin_id) REFERENCES administrators(id) ON DELETE SET NULL,
      FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create badges table
    await db.query(`
    CREATE TABLE badges (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT,
      code VARCHAR(50) NOT NULL,
      name VARCHAR(100) NOT NULL,
      description VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user_id (user_id),
      INDEX idx_code (code),
      FOREIGN KEY (user_id) REFERENCES administrators(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create database_releases table
    await db.query(`
    CREATE TABLE database_releases (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(100) NOT NULL,
      versao VARCHAR(20) NOT NULL,
      descricao TEXT NOT NULL,
      tamanho BIGINT NOT NULL,
      data_upload TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      status TINYINT(1) DEFAULT 1,
      arquivo_path VARCHAR(500) NOT NULL,
      created_by INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_status (status),
      INDEX idx_data_upload (data_upload),
      FOREIGN KEY (created_by) REFERENCES administrators(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create rares table
    await db.query(`
    CREATE TABLE rares (
      id INT AUTO_INCREMENT PRIMARY KEY,
      item_id INT NOT NULL,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      image VARCHAR(500),
      price INT DEFAULT 0,
      category VARCHAR(100),
      is_limited BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_item_id (item_id),
      INDEX idx_category (category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create vip_users table
    await db.query(`
    CREATE TABLE vip_users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      server_id INT NOT NULL,
      username VARCHAR(255) NOT NULL,
      rank INT DEFAULT 1,
      expires_at TIMESTAMP NULL,
      created_by INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_server_id (server_id),
      INDEX idx_username (username),
      INDEX idx_expires_at (expires_at),
      FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES administrators(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
    // Create configurations table
    await db.query(`
    CREATE TABLE configurations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      key_name VARCHAR(100) NOT NULL UNIQUE,
      value TEXT,
      description VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_key_name (key_name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}
async function down(db) {
    // Drop tables in reverse order due to foreign keys
    const tables = [
        'configurations',
        'vip_users',
        'rares',
        'badges',
        'admin_logs',
        'logs',
        'plan_permissions',
        'emulator_instances',
        'cms',
        'servers',
        'plans',
        'administrators'
    ];
    for (const table of tables) {
        await db.query(`DROP TABLE IF EXISTS ${table}`);
    }
}
//# sourceMappingURL=001_initial_schema.js.map