<?php
/**
 * Exemplo de uso da API do GalaxyPanel
 *
 * Este arquivo demonstra como usar a API externa do GalaxyPanel
 * para gerenciar emulador e fazer upload de badges.
 */

// Configurações da API
$apiKey = 'your-api-key-here'; // Substitua pela sua API key
$baseUrl = 'https://seu-dominio.com'; // Substitua pelo domínio do seu painel

/**
 * Função auxiliar para fazer requisições HTTP
 */
function makeApiRequest($method, $endpoint, $data = null, $files = null) {
    global $apiKey, $baseUrl;

    $url = $baseUrl . '/user-api' . $endpoint;

    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'X-API-Key: ' . $apiKey,
        'Accept: application/json'
    ]);

    // Configurar método
    switch (strtoupper($method)) {
        case 'POST':
            curl_setopt($ch, CURLOPT_POST, true);
            break;
        case 'PUT':
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'PUT');
            break;
        case 'DELETE':
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'DELETE');
            break;
    }

    // Configurar dados
    if ($data && !$files) {
        curl_setopt($ch, CURLOPT_HTTPHEADER, array_merge(curl_getinfo($ch, CURLINFO_HEADER_OUT), [
            'Content-Type: application/json'
        ]));
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    } elseif ($files) {
        // Para uploads de arquivos
        $postData = $data;
        foreach ($files as $key => $file) {
            $postData[$key] = $file;
        }
        curl_setopt($ch, CURLOPT_POSTFIELDS, $postData);
    }

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);

    curl_close($ch);

    if ($error) {
        throw new Exception('Erro na requisição: ' . $error);
    }

    $result = json_decode($response, true);

    if ($httpCode >= 400) {
        throw new Exception('Erro da API: ' . ($result['message'] ?? 'Erro desconhecido'));
    }

    return $result;
}

/**
 * Exemplo 1: Verificar status do emulador
 */
function checkEmulatorStatus() {
    try {
        echo "=== Verificando Status do Emulador ===\n";

        $result = makeApiRequest('GET', '/emulator/status');

        echo "Servidor: " . $result['data']['server_name'] . "\n";
        echo "Status: " . $result['data']['status'] . "\n";

        if ($result['data']['pid']) {
            echo "PID: " . $result['data']['pid'] . "\n";
            echo "Uptime: " . ($result['data']['uptime'] ?? 'N/A') . "\n";
            echo "Uso de Memória: " . ($result['data']['memory_usage'] ?? 'N/A') . "\n";
            echo "Uso de CPU: " . ($result['data']['cpu_usage'] ?? 'N/A') . "\n";
        }

        echo "✅ Status obtido com sucesso!\n\n";
        return $result['data'];

    } catch (Exception $e) {
        echo "❌ Erro ao verificar status: " . $e->getMessage() . "\n\n";
        return null;
    }
}

/**
 * Exemplo 2: Iniciar emulador
 */
function startEmulator() {
    try {
        echo "=== Iniciando Emulador ===\n";

        $result = makeApiRequest('POST', '/emulator/start');

        echo "✅ " . $result['message'] . "\n\n";
        return true;

    } catch (Exception $e) {
        echo "❌ Erro ao iniciar emulador: " . $e->getMessage() . "\n\n";
        return false;
    }
}

/**
 * Exemplo 3: Parar emulador
 */
function stopEmulator() {
    try {
        echo "=== Parando Emulador ===\n";

        $result = makeApiRequest('POST', '/emulator/stop');

        echo "✅ " . $result['message'] . "\n\n";
        return true;

    } catch (Exception $e) {
        echo "❌ Erro ao parar emulador: " . $e->getMessage() . "\n\n";
        return false;
    }
}

/**
 * Exemplo 4: Reiniciar emulador
 */
function restartEmulator() {
    try {
        echo "=== Reiniciando Emulador ===\n";

        $result = makeApiRequest('POST', '/emulator/restart');

        echo "✅ " . $result['message'] . "\n\n";
        return true;

    } catch (Exception $e) {
        echo "❌ Erro ao reiniciar emulador: " . $e->getMessage() . "\n\n";
        return false;
    }
}

/**
 * Exemplo 5: Listar badges
 */
function listBadges() {
    try {
        echo "=== Listando Badges ===\n";

        $result = makeApiRequest('GET', '/badges');

        echo "Total de badges: " . count($result['data']) . "\n";

        foreach ($result['data'] as $badge) {
            echo "- " . $badge['code'] . ": " . $badge['name'];
            if ($badge['description']) {
                echo " (" . $badge['description'] . ")";
            }
            echo "\n";
        }

        echo "✅ Badges listados com sucesso!\n\n";
        return $result['data'];

    } catch (Exception $e) {
        echo "❌ Erro ao listar badges: " . $e->getMessage() . "\n\n";
        return [];
    }
}

/**
 * Exemplo 6: Fazer upload de badge
 */
function uploadBadge($badgeCode, $badgeName, $filePath, $description = '') {
    try {
        echo "=== Fazendo Upload de Badge ===\n";
        echo "Código: $badgeCode\n";
        echo "Nome: $badgeName\n";
        echo "Arquivo: $filePath\n";

        if (!file_exists($filePath)) {
            throw new Exception('Arquivo não encontrado: ' . $filePath);
        }

        // Verificar extensão do arquivo
        $extension = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
        if (!in_array($extension, ['png', 'gif'])) {
            throw new Exception('Apenas arquivos PNG e GIF são permitidos');
        }

        // Preparar dados do formulário
        $postData = [
            'code' => $badgeCode,
            'name' => $badgeName,
            'description' => $description
        ];

        // Anexar arquivo
        $cfile = curl_file_create($filePath, 'image/' . $extension, basename($filePath));

        $result = makeApiRequest('POST', '/badges', $postData, ['file' => $cfile]);

        echo "✅ " . $result['message'] . "\n";
        if (isset($result['data'])) {
            echo "Badge ID: " . $result['data']['id'] . "\n";
        }
        echo "\n";

        return $result['data'];

    } catch (Exception $e) {
        echo "❌ Erro ao fazer upload: " . $e->getMessage() . "\n\n";
        return null;
    }
}

/**
 * Exemplo 7: Sistema completo de monitoramento
 */
function monitorEmulator() {
    echo "=== Sistema de Monitoramento do Emulador ===\n";

    // Verificar status atual
    $status = checkEmulatorStatus();

    if (!$status) {
        echo "Não foi possível obter o status do emulador.\n";
        return;
    }

    // Se estiver offline, tentar iniciar
    if ($status['status'] === 'offline') {
        echo "Emulador está offline. Tentando iniciar...\n";
        if (startEmulator()) {
            echo "Aguardando 10 segundos para verificar se iniciou...\n";
            sleep(10);
            checkEmulatorStatus();
        }
    } elseif ($status['status'] === 'online') {
        echo "Emulador está online e funcionando!\n";

        // Aqui você poderia implementar lógica adicional
        // como verificações de performance, logs, etc.
    }
}

/**
 * Exemplo de uso principal
 */
function main() {
    echo "🚀 GalaxyPanel API Example\n";
    echo "==========================\n\n";

    // Verificar se a API key foi configurada
    global $apiKey;
    if ($apiKey === 'your-api-key-here') {
        echo "❌ Configure sua API key antes de executar os exemplos!\n";
        echo "Edite a variável \$apiKey no início deste arquivo.\n\n";
        return;
    }

    try {
        // Exemplo 1: Status do emulador
        checkEmulatorStatus();

        // Exemplo 2: Listar badges
        listBadges();

        // Exemplo 3: Upload de badge (descomente para testar)
        // uploadBadge('TEST', 'Badge de Teste', '/caminho/para/seu/badge.png', 'Badge para testes');

        // Exemplo 4: Monitoramento (descomente para testar)
        // monitorEmulator();

        echo "✅ Todos os exemplos foram executados!\n";

    } catch (Exception $e) {
        echo "❌ Erro geral: " . $e->getMessage() . "\n";
    }
}

// Executar exemplos se o arquivo for chamado diretamente
if (basename(__FILE__) === basename($_SERVER['PHP_SELF'])) {
    main();
}
?>
