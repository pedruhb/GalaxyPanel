export interface EmulatorInstance {
    id: number;
    servidor_id: number;
    username: string;
    status: 'stopped' | 'starting' | 'running' | 'stopping' | 'error';
    screen_name: string;
    config_path: string;
    log_file: string;
    pid?: number;
    started_at?: Date;
    stopped_at?: Date;
    last_error?: string;
    created_at: Date;
    updated_at: Date;
}
export interface EmulatorConfig {
    database: {
        host: string;
        port: number;
        name: string;
        username: string;
        password: string;
    };
    game: {
        host: string;
        port: number;
        maxConnections: number;
    };
    mus: {
        host: string;
        port: number;
    };
    nitro: {
        host: string;
        port: number;
    };
}
export interface EmulatorCommand {
    action: 'start' | 'stop' | 'restart' | 'status';
    serverId: number;
}
export interface EmulatorLog {
    timestamp: Date;
    level: 'info' | 'warn' | 'error';
    message: string;
    server_id: number;
}
//# sourceMappingURL=Emulator.d.ts.map