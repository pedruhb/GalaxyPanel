import { Request, Response } from 'express';
export declare class AuthController {
    private userService;
    private emailService;
    constructor();
    /**
     * Login de cliente final
     */
    login(req: Request, res: Response): Promise<void>;
    /**
     * Login de administrador
     */
    adminLogin(req: Request, res: Response): Promise<void>;
    /**
     * Login de revendedor
     */
    resellerLogin(req: Request, res: Response): Promise<void>;
    /**
     * Método genérico de login com tipo de sessão
     */
    private performLogin;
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