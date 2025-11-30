export interface ValidationResult {
    isValid: boolean;
    errors: Record<string, string[]>;
    sanitizedData?: any;
}
export declare class ValidationService {
    /**
     * Valida dados de login
     */
    static validateLogin(data: any): ValidationResult;
    /**
     * Valida criação de servidor
     */
    static validateServerCreation(data: any): ValidationResult;
    /**
     * Valida criação de filtro
     */
    static validateFilterCreation(data: any): ValidationResult;
    /**
     * Valida criação de plano de revendedor
     */
    static validateResellerPlan(data: any): ValidationResult;
    /**
     * Valida entrada geral (SQL injection, XSS, etc.)
     */
    static validateGeneralInput(input: string, fieldName: string, options?: {
        maxLength?: number;
        minLength?: number;
        allowHtml?: boolean;
        allowSpecialChars?: boolean;
        pattern?: RegExp;
    }): {
        isValid: boolean;
        error?: string;
        sanitized?: string;
    };
    /**
     * Valida ID numérico
     */
    static validateId(id: any, fieldName?: string): {
        isValid: boolean;
        error?: string;
        sanitized?: number;
    };
    /**
     * Valida email
     */
    static validateEmail(email: string, fieldName?: string): {
        isValid: boolean;
        error?: string;
        sanitized?: string;
    };
    /**
     * Valida senha
     */
    static validatePassword(password: string): {
        isValid: boolean;
        error?: string;
        strength?: 'weak' | 'medium' | 'strong';
    };
}
//# sourceMappingURL=ValidationService.d.ts.map