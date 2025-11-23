import { Request, Response, NextFunction } from 'express';
/**
 * Middleware para logging e monitoramento de requisições
 */
export declare const requestLogger: (req: Request, res: Response, next: NextFunction) => void;
/**
 * Middleware para sanitização automática de entrada
 */
export declare const inputSanitizer: (req: Request, res: Response, next: NextFunction) => void;
/**
 * Middleware para validação de headers de segurança
 */
export declare const securityHeaders: (req: Request, res: Response, next: NextFunction) => void;
/**
 * Middleware para compressão automática
 */
export declare const compressionCheck: (req: Request, res: Response, next: NextFunction) => void;
/**
 * Middleware para detecção de ataques comuns
 */
export declare const attackDetection: (req: Request, res: Response, next: NextFunction) => void;
/**
 * Middleware para timeout de requisições
 */
export declare const requestTimeout: (timeoutMs?: number) => (req: Request, res: Response, next: NextFunction) => void;
/**
 * Middleware para logging de erros 5xx
 */
export declare const errorLogger: (error: any, req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=requestLogger.d.ts.map