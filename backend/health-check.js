#!/usr/bin/env node

/**
 * GALAXY PANEL - HEALTH CHECK SCRIPT
 * Verifica se todos os componentes estão funcionando
 */

const axios = require('axios');
const mysql = require('mysql2/promise');

class HealthChecker {
    constructor() {
        this.baseUrl = process.env.HEALTH_CHECK_URL || 'http://localhost:3000';
        this.dbConfig = {
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '3306'),
            user: process.env.DB_ROOT_USER || 'root',
            password: process.env.DB_ROOT_PASSWORD || '',
            database: process.env.DB_NAME || 'galaxy_panel'
        };
    }

    async run() {
        console.log('🏥 GALAXY PANEL - HEALTH CHECK');
        console.log('================================');

        const results = {
            application: await this.checkApplication(),
            database: await this.checkDatabase(),
            services: await this.checkServices(),
            filesystem: await this.checkFilesystem()
        };

        console.log('\n📊 RESULTADOS:');
        console.log('==============');

        let allHealthy = true;
        for (const [service, result] of Object.entries(results)) {
            const status = result.healthy ? '✅' : '❌';
            console.log(`${status} ${service.charAt(0).toUpperCase() + service.slice(1)}: ${result.message}`);
            if (!result.healthy) allHealthy = false;
        }

        console.log('\n' + (allHealthy ? '🎉 SISTEMA SAUDÁVEL!' : '⚠️  PROBLEMAS DETECTADOS!'));

        if (!allHealthy) {
            console.log('\n🔧 SOLUÇÕES RECOMENDADAS:');
            console.log('==========================');

            for (const [service, result] of Object.entries(results)) {
                if (!result.healthy && result.solutions) {
                    console.log(`\n${service.charAt(0).toUpperCase() + service.slice(1)}:`);
                    result.solutions.forEach(solution => console.log(`  • ${solution}`));
                }
            }
        }

        process.exit(allHealthy ? 0 : 1);
    }

    async checkApplication() {
        try {
            const response = await axios.get(`${this.baseUrl}/health`, { timeout: 5000 });

            if (response.status === 200 && response.data.success) {
                return {
                    healthy: true,
                    message: 'Aplicação respondendo corretamente',
                    details: response.data.details
                };
            } else {
                return {
                    healthy: false,
                    message: 'Aplicação retornou status inesperado',
                    solutions: [
                        'Verifique logs da aplicação: pm2 logs galaxy-panel',
                        'Verifique se a porta 3000 está livre',
                        'Verifique se o processo está rodando: pm2 status'
                    ]
                };
            }
        } catch (error) {
            return {
                healthy: false,
                message: `Erro ao conectar: ${error.message}`,
                solutions: [
                    'Verifique se a aplicação está rodando: pm2 status',
                    'Verifique se a porta está correta',
                    'Verifique configuração do firewall',
                    'Verifique logs: pm2 logs galaxy-panel'
                ]
            };
        }
    }

    async checkDatabase() {
        let connection;

        try {
            connection = await mysql.createConnection(this.dbConfig);

            // Testar conexão básica
            await connection.execute('SELECT 1');

            // Verificar se tabelas existem
            const [tables] = await connection.execute(
                'SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = ?',
                [this.dbConfig.database]
            );

            const tableCount = tables[0].count;

            // Verificar usuário root
            const rootConfig = { ...this.dbConfig };
            delete rootConfig.database;

            const rootConnection = await mysql.createConnection(rootConfig);
            await rootConnection.execute('SELECT 1');
            await rootConnection.end();

            return {
                healthy: true,
                message: `Banco conectado (${tableCount} tabelas encontradas)`,
                details: { tableCount }
            };

        } catch (error) {
            return {
                healthy: false,
                message: `Erro no banco: ${error.message}`,
                solutions: [
                    'Verifique se MySQL está rodando',
                    'Verifique credenciais no .env',
                    'Verifique se o banco existe: mysql -u root -p -e "SHOW DATABASES;"',
                    'Execute migrações: npm run migrate'
                ]
            };
        } finally {
            if (connection) await connection.end();
        }
    }

    async checkServices() {
        const services = [
            { name: 'HestiaCP', url: 'https://localhost:8083', required: true },
            { name: 'Redis', host: process.env.REDIS_HOST, port: process.env.REDIS_PORT, required: false }
        ];

        const results = [];

        for (const service of services) {
            try {
                if (service.url) {
                    // Para serviços HTTP
                    await axios.get(service.url, { timeout: 3000, rejectUnauthorized: false });
                    results.push(`${service.name}: OK`);
                } else if (service.host) {
                    // Para serviços TCP (simplificado)
                    results.push(`${service.name}: Verificação TCP não implementada`);
                }
            } catch (error) {
                results.push(`${service.name}: ${service.required ? 'ERRO' : 'AVISO'} - ${error.message}`);
            }
        }

        const hasErrors = results.some(r => r.includes('ERRO'));

        return {
            healthy: !hasErrors,
            message: `Serviços verificados (${results.length} checados)`,
            details: { services: results },
            solutions: hasErrors ? [
                'Verifique se HestiaCP está rodando',
                'Verifique conectividade de rede',
                'Para Redis: verifique se está instalado e rodando'
            ] : null
        };
    }

    async checkFilesystem() {
        const fs = require('fs').promises;
        const path = require('path');

        const requiredDirs = [
            'uploads',
            'uploads/cms',
            'uploads/badges',
            'uploads/database-releases',
            'logs'
        ];

        const missingDirs = [];

        for (const dir of requiredDirs) {
            try {
                await fs.access(dir);
            } catch (error) {
                missingDirs.push(dir);
            }
        }

        if (missingDirs.length === 0) {
            return {
                healthy: true,
                message: 'Todos os diretórios necessários existem'
            };
        } else {
            return {
                healthy: false,
                message: `${missingDirs.length} diretórios faltando`,
                details: { missingDirs },
                solutions: [
                    'Execute: mkdir -p uploads/cms uploads/badges uploads/database-releases logs',
                    'Verifique permissões: chmod -R 755 uploads logs'
                ]
            };
        }
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    const checker = new HealthChecker();
    checker.run().catch(error => {
        console.error('Erro fatal no health check:', error);
        process.exit(1);
    });
}

module.exports = HealthChecker;
