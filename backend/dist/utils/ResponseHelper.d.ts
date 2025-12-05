import { Response } from 'express';
export declare class ResponseHelper {
    /**
     * Resposta de sucesso padrão
     */
    static success(res: Response, message?: string, data?: any, statusCode?: number): void;
    /**
     * Resposta de erro padrão
     */
    static error(res: Response, message: string, errors?: any, statusCode?: number): void;
    /**
     * Resposta de erro de validação
     */
    static validationError(res: Response, message?: string, errors?: any): void;
    /**
     * Resposta de não encontrado
     */
    static notFound(res: Response, message?: string): void;
    /**
     * Resposta de erro interno
     */
    static internalError(res: Response, message?: string, error?: any): void;
    /**
     * Resposta de não autorizado
     */
    static unauthorized(res: Response, message?: string): void;
    /**
     * Resposta de proibido
     */
    static forbidden(res: Response, message?: string): void;
    /**
     * Resposta de conflito
     */
    static conflict(res: Response, message?: string): void;
    /**
     * Resposta de criação bem-sucedida
     */
    static created(res: Response, message?: string, data?: any): void;
    /**
     * Resposta de atualização bem-sucedida
     */
    static updated(res: Response, message?: string, data?: any): void;
    /**
     * Resposta de exclusão bem-sucedida
     */
    static deleted(res: Response, message?: string): void;
    /**
     * Resposta de operação aceita (para processamento assíncrono)
     */
    static accepted(res: Response, message?: string, data?: any): void;
}
//# sourceMappingURL=ResponseHelper.d.ts.map