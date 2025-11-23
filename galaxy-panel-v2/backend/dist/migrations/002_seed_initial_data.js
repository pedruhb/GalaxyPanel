"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const bcrypt_1 = __importDefault(require("bcrypt"));
async function up(db) {
    const bcryptRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
    // Insert default administrator
    const hashedPassword = await bcrypt_1.default.hash('admin123', bcryptRounds);
    await db.query(`
    INSERT INTO administrators (username, password, email, role) VALUES
    ('admin', ?, 'admin@galaxypanel.com', 'admin')
  `, [hashedPassword]);
    // Insert default plans
    await db.query(`
    INSERT INTO plans (name, hestia_name, description, disk_space, bandwidth, max_databases, max_domains, price) VALUES
    ('Habbo I', 'HabboI', 'Plano básico para pequenos hotéis', 1024, 5120, 1, 1, 9.99),
    ('Habbo II', 'HabboII', 'Plano intermediário', 2048, 10240, 2, 2, 19.99),
    ('Habbo III', 'HabboIII', 'Plano avançado para grandes hotéis', 5120, 20480, 5, 5, 39.99),
    ('Habbo VIP', 'HabboVIP', 'Plano premium com recursos exclusivos', 10240, 0, 10, 10, 79.99)
  `);
    // Insert default plan permissions (basic plan)
    await db.query(`
    INSERT INTO plan_permissions (
      id, login, domains_management, dns_management, dns_add, password_change,
      badges_create, badges_view, badges_edit, badges_delete,
      filter_management, filter_add, filter_delete,
      bans_management, bans_delete, ip_management, ip_accounts_management,
      users_search, users_badges, users_badges_delete, users_rooms, users_edit,
      users_info, users_rank_edit, users_credits_edit, users_online, users_staff,
      users_inventory, users_items, users_groups, users_ltds, users_fakes,
      users_credits_give, rares_add, rares_view, rares_delete, rares_edit,
      rares_delete_added, online_reports, event_reports,
      vip_add, vip_users, vip_users_edit, vip_logs, vip_users_remove,
      cms_reinstall, database_reinstall, player_reinstall, emulator_reinstall,
      hk_reinstall, catalog_reinstall, cms_config, hk_config, cms_config_panel,
      domain_add
    ) VALUES (
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
    )
  `);
    // Insert default CMS
    await db.query(`
    INSERT INTO cms (type, name, filename, min_plan_id, file_path, config_path, config_content) VALUES
    ('cosmic', 'Cosmic CMS', 'cosmic.zip', 1, '/uploads/cms/cosmic.zip', 'config.php',
     '<?php\n\n// Cosmic CMS Configuration\n\n$hotelName = "{{hotelName}}";\n$hotelUrl = "{{hotelUrl}}";\n$username = "{{username}}";\n$password = "{{password}}";\n\n?>'),
    ('brain', 'BrainCMS', 'brain.zip', 1, '/uploads/cms/brain.zip', 'system/brain-config.php',
     '<?php\n\n// BrainCMS Configuration\n\n$config["hotelName"] = "{{hotelName}}";\n$config["hotelUrl"] = "{{hotelUrl}}";\n$db["user"] = "{{username}}_h";\n$db["pass"] = "{{password}}";\n\n?>')
  `);
    // Insert default configurations
    await db.query(`
    INSERT INTO configurations (key_name, value, description) VALUES
    ('hestia_host', 'localhost', 'HestiaCP server hostname'),
    ('hestia_port', '8083', 'HestiaCP API port'),
    ('emulator_ip', '0.0.0.0', 'Emulator bind IP address'),
    ('default_cms', 'cosmic', 'Default CMS type for new servers'),
    ('max_file_size', '10485760', 'Maximum file upload size in bytes'),
    ('allowed_file_types', 'jpg,jpeg,png,gif,pdf,zip,tar.gz,jar', 'Allowed file types for upload'),
    ('session_timeout', '3600', 'Session timeout in seconds'),
    ('maintenance_mode', 'false', 'Enable maintenance mode'),
    ('log_level', 'info', 'Logging level (error, warn, info, debug)'),
    ('backup_retention_days', '30', 'Number of days to keep backups'),
    ('rate_limit_window', '15', 'Rate limit window in minutes'),
    ('rate_limit_max', '100', 'Maximum requests per rate limit window')
  `);
}
async function down(db) {
    // Remove all seeded data
    await db.query('DELETE FROM configurations');
    await db.query('DELETE FROM cms');
    await db.query('DELETE FROM plan_permissions');
    await db.query('DELETE FROM plans');
    await db.query('DELETE FROM administrators');
}
//# sourceMappingURL=002_seed_initial_data.js.map