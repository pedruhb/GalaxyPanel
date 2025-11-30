import winston from 'winston';
declare const Logger: winston.Logger;
declare class EnhancedLogger {
    private logger;
    private context;
    constructor(logger: winston.Logger);
    error(message: string, meta?: any): void;
    warn(message: string, meta?: any): void;
    info(message: string, meta?: any): void;
    http(message: string, meta?: any): void;
    debug(message: string, meta?: any): void;
    trace(message: string, meta?: any): void;
    performance(message: string, meta?: any): void;
    request(req: any, res?: any, duration?: number): void;
    response(req: any, res: any, duration: number, data?: any): void;
    database(operation: string, table: string, duration: number, error?: any): void;
    serviceCall(service: string, method: string, duration: number, error?: any): void;
    circuitBreaker(service: string, state: string, failures: number): void;
    cache(operation: string, key: string, hit: boolean, duration?: number): void;
    setContext(context: any): this;
    setService(service: string): this;
    setUser(userId: any): this;
    setRequest(requestId: string): this;
    child(context?: any): EnhancedLogger;
    private generateRequestId;
    private sanitizeBody;
}
declare const enhancedLogger: EnhancedLogger;
export { Logger, EnhancedLogger, enhancedLogger as defaultLogger };
export default enhancedLogger;
//# sourceMappingURL=logger.d.ts.map