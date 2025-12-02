-- Inserir revenda de teste
INSERT INTO reseller_accounts (username, email, plan_id, is_active, created_at, updated_at)
VALUES ('revendedor1', 'rev1@teste.com', 1, 1, NOW(), NOW());

-- Inserir servidor de teste
INSERT INTO servers (
  usuario, cliente_email, hotel_nome, hotel_url, plano_id,
  dono_tipo, bloqueado, created_at, updated_at
) VALUES (
  'teste_hotel', 'cliente@teste.com', 'Hotel Teste Galaxy', 'teste.galaxyservers.com', 1,
  'admin', 'no', NOW(), NOW()
);

-- Inserir alguns logs de auditoria
INSERT INTO audit_logs (user_id, user_type, user_name, action, resource_type, resource_id, description, severity, status, created_at, updated_at)
VALUES
(1, 'admin', 'admin', 'CREATE', 'server', 1, 'Criou servidor teste_hotel', 'low', 'success', NOW(), NOW()),
(1, 'admin', 'admin', 'LOGIN', 'auth', NULL, 'Login realizado com sucesso', 'low', 'success', NOW(), NOW()),
(1, 'admin', 'admin', 'VIEW', 'dashboard', NULL, 'Acessou dashboard administrativo', 'low', 'success', NOW(), NOW());

-- Inserir alguns emblemas para o servidor de teste
INSERT INTO badges (server_id, code, title, description, created_at, updated_at)
VALUES
(1, 'ADM', 'Administrador', 'Emblema de administrador', NOW(), NOW()),
(1, 'VIP', 'VIP', 'Emblema VIP', NOW(), NOW()),
(1, 'MOD', 'Moderador', 'Emblema de moderador', NOW(), NOW());
