import { Request, Response } from 'express';
export declare class AdminStatsController {
    private serverService;
    private resellerService;
    private auditService;
    private hotelDashboardService;
    private systemMonitorService;
    constructor();
    stats(req: Request, res: Response): Promise<void>;
    recentHotels(req: Request, res: Response): Promise<void>;
    recentLogs(req: Request, res: Response): Promise<void>;
    private getServersStats;
    private getResellersStats;
}
//# sourceMappingURL=AdminStatsController.d.ts.map