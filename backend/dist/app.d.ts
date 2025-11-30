import express from 'express';
declare class App {
    app: express.Application;
    private monitoringService;
    private cachedMetrics;
    private lastMetricsTime;
    constructor();
    private initializeMiddlewares;
    private initializeRoutes;
    private initializeErrorHandling;
    private initializeMonitoring;
    listen(port: number): Promise<void>;
    getApp(): express.Application;
}
export default App;
//# sourceMappingURL=app.d.ts.map