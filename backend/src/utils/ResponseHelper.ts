import { Response } from 'express'
import { ApiResponse } from '@/types'

export class ResponseHelper {
  /**
   * Resposta de sucesso padrão
   */
  static success(res: Response, message: string = 'Operação realizada com sucesso', data?: any, statusCode: number = 200): void {
    const response: ApiResponse = {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString()
    }
    res.status(statusCode).json(response)
  }

  /**
   * Resposta de erro padrão
   */
  static error(res: Response, message: string, errors?: any, statusCode: number = 400): void {
    const response: ApiResponse = {
      success: false,
      message,
      errors,
      timestamp: new Date().toISOString()
    }
    res.status(statusCode).json(response)
  }

  /**
   * Resposta de erro de validação
   */
  static validationError(res: Response, message: string = 'Dados inválidos', errors?: any): void {
    this.error(res, message, errors, 400)
  }

  /**
   * Resposta de não encontrado
   */
  static notFound(res: Response, message: string = 'Recurso não encontrado'): void {
    this.error(res, message, null, 404)
  }

  /**
   * Resposta de erro interno
   */
  static internalError(res: Response, message: string = 'Erro interno do servidor', error?: any): void {
    // Em produção, não expor detalhes do erro
    const isProduction = process.env.NODE_ENV === 'production'
    const errorDetails = isProduction ? undefined : error

    this.error(res, message, errorDetails, 500)
  }

  /**
   * Resposta de não autorizado
   */
  static unauthorized(res: Response, message: string = 'Não autorizado'): void {
    this.error(res, message, null, 401)
  }

  /**
   * Resposta de proibido
   */
  static forbidden(res: Response, message: string = 'Acesso negado'): void {
    this.error(res, message, null, 403)
  }

  /**
   * Resposta de conflito
   */
  static conflict(res: Response, message: string = 'Conflito de dados'): void {
    this.error(res, message, null, 409)
  }

  /**
   * Resposta de criação bem-sucedida
   */
  static created(res: Response, message: string = 'Recurso criado com sucesso', data?: any): void {
    this.success(res, message, data, 201)
  }

  /**
   * Resposta de atualização bem-sucedida
   */
  static updated(res: Response, message: string = 'Recurso atualizado com sucesso', data?: any): void {
    this.success(res, message, data, 200)
  }

  /**
   * Resposta de exclusão bem-sucedida
   */
  static deleted(res: Response, message: string = 'Recurso removido com sucesso'): void {
    this.success(res, message, null, 200)
  }

  /**
   * Resposta de operação aceita (para processamento assíncrono)
   */
  static accepted(res: Response, message: string = 'Operação aceita para processamento', data?: any): void {
    this.success(res, message, data, 202)
  }
}
