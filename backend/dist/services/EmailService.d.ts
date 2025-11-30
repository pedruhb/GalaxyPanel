export interface EmailOptions {
    to: string;
    subject: string;
    html: string;
    text?: string;
}
export declare class EmailService {
    private transporter;
    constructor();
    /**
     * Enviar email
     */
    sendEmail(options: EmailOptions): Promise<boolean>;
    /**
     * Enviar email de recuperação de senha
     */
    sendPasswordResetEmail(email: string, resetToken: string): Promise<boolean>;
    /**
     * Enviar email de boas-vindas
     */
    sendWelcomeEmail(email: string, username: string): Promise<boolean>;
    /**
     * Verificar conexão SMTP
     */
    verifyConnection(): Promise<boolean>;
    /**
     * Remover tags HTML do texto
     */
    private stripHtml;
}
//# sourceMappingURL=EmailService.d.ts.map