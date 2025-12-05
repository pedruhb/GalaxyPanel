"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResponseHelper = void 0;
class ResponseHelper {
    /**
     * Resposta de sucesso padrão
     */
    static success(res, message = 'Operação realizada com sucesso', data, statusCode = 200) {
        const response = {
            success: true,
            message,
            data,
            timestamp: new Date().toISOString()
        };
        res.status(statusCode).json(response);
    }
    /**
     * Resposta de erro padrão
     */
    static error(res, message, errors, statusCode = 400) {
        const response = {
            success: false,
            message,
            errors,
            timestamp: new Date().toISOString()
        };
        res.status(statusCode).json(response);
    }
    /**
     * Resposta de erro de validação
     */
    static validationError(res, message = 'Dados inválidos', errors) {
        this.error(res, message, errors, 400);
    }
    /**
     * Resposta de não encontrado
     */
    static notFound(res, message = 'Recurso não encontrado') {
        this.error(res, message, null, 404);
    }
    /**
     * Resposta de erro interno
     */
    static internalError(res, message = 'Erro interno do servidor', error) {
        // Em produção, não expor detalhes do erro
        const isProduction = process.env.NODE_ENV === 'production';
        const errorDetails = isProduction ? undefined : error;
        this.error(res, message, errorDetails, 500);
    }
    /**
     * Resposta de não autorizado
     */
    static unauthorized(res, message = 'Não autorizado') {
        this.error(res, message, null, 401);
    }
    /**
     * Resposta de proibido
     */
    static forbidden(res, message = 'Acesso negado') {
        this.error(res, message, null, 403);
    }
    /**
     * Resposta de conflito
     */
    static conflict(res, message = 'Conflito de dados') {
        this.error(res, message, null, 409);
    }
    /**
     * Resposta de criação bem-sucedida
     */
    static created(res, message = 'Recurso criado com sucesso', data) {
        this.success(res, message, data, 201);
    }
    /**
     * Resposta de atualização bem-sucedida
     */
    static updated(res, message = 'Recurso atualizado com sucesso', data) {
        this.success(res, message, data, 200);
    }
    /**
     * Resposta de exclusão bem-sucedida
     */
    static deleted(res, message = 'Recurso removido com sucesso') {
        this.success(res, message, null, 200);
    }
    /**
     * Resposta de operação aceita (para processamento assíncrono)
     */
    static accepted(res, message = 'Operação aceita para processamento', data) {
        this.success(res, message, data, 202);
    }
}
exports.ResponseHelper = ResponseHelper;
//# sourceMappingURL=ResponseHelper.js.map