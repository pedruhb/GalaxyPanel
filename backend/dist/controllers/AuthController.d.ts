import { Request, Response } from 'express';
export declare class AuthController {
    private userService;
    private emailService;
    constructor();
    /**
     * Login de usuário
     */
    login(req: Request, res: Response): Promise<void>;
    /**
     * Verifica token JWT
     */
    verifyToken(req: Request, res: Response): Promise<void>;
    /**
     * Refresh token
     */
    refreshToken(req: Request, res: Response): Promise<void>;
    /**
     * Logout (apenas para limpar logs, já que JWT é stateless)
     */
    logout(req: Request, res: Response): Promise<void>;
    /**
     * Solicitar recuperação de senha
     */
    forgotPassword(req: Request, res: Response): Promise<void>;
    /**
     * Redefinir senha
     */
    resetPassword(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=AuthController.d.ts.map