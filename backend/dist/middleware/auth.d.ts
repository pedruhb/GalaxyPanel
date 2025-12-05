import { Request, Response, NextFunction } from 'express';
export interface AuthRequest extends Request {
    user?: {
        id: number;
        username: string;
        role: string;
        sessionType: 'client' | 'admin' | 'reseller';
        permissions?: Record<string, boolean>;
    };
}
/**
 * Middleware de autenticação JWT
 */
export declare const authenticateToken: (req: AuthRequest, res: Response, next: NextFunction) => void;
/**
 * Middleware para carregar permissões do usuário
 */
export declare const loadPermissions: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
/**
 * Middleware para verificar tipo de sessão específica
 */
export declare const requireSessionType: (sessionType: "client" | "admin" | "reseller") => (req: AuthRequest, res: Response, next: NextFunction) => void;
/**
 * Middleware para sessões de cliente final
 */
export declare const requireClientSession: (req: AuthRequest, res: Response, next: NextFunction) => void;
/**
 * Middleware para sessões de administrador
 */
export declare const requireAdminSession: (req: AuthRequest, res: Response, next: NextFunction) => void;
/**
 * Middleware para sessões de revendedor
 */
export declare const requireResellerSession: (req: AuthRequest, res: Response, next: NextFunction) => void;
/**
 * Middleware para verificar permissões específicas
 */
export declare const requirePermission: (permission: string) => (req: AuthRequest, res: Response, next: NextFunction) => void;
/**
 * Middleware para usuários admin
 */
export declare const requireAdmin: (req: AuthRequest, res: Response, next: NextFunction) => void;
/**
 * Middleware para verificar múltiplas permissões (OR)
 */
export declare const requireAnyPermission: (...permissions: string[]) => (req: AuthRequest, res: Response, next: NextFunction) => void;
/**
 * Middleware para verificar se usuário está ativo
 */
export declare const requireActiveUser: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=auth.d.ts.map