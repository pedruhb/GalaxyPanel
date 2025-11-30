import { Request, Response } from 'express';
export declare class WHMCSController {
    private userService;
    private resellerService;
    private serverService;
    constructor();
    authenticateAPI(req: Request, res: Response, next: Function): Promise<Response<any, Record<string, any>>>;
    createAccount(req: Request, res: Response): Promise<void>;
    suspendAccount(req: Request, res: Response): Promise<void>;
    unsuspendAccount(req: Request, res: Response): Promise<void>;
    terminateAccount(req: Request, res: Response): Promise<void>;
    changePackage(req: Request, res: Response): Promise<void>;
    getAccountStatus(req: Request, res: Response): Promise<void>;
    getUsageStats(req: Request, res: Response): Promise<void>;
    generateLoginToken(req: Request, res: Response): Promise<void>;
    generateAdminLoginToken(req: Request, res: Response): Promise<void>;
    private generateRandomPassword;
}
//# sourceMappingURL=WHMCSController.d.ts.map