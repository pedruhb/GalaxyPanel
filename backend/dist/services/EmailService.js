"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailService = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const logger_1 = require("../utils/logger");
class EmailService {
    constructor() {
        this.transporter = nodemailer_1.default.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: parseInt(process.env.SMTP_PORT || '587'),
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });
    }
    /**
     * Enviar email
     */
    async sendEmail(options) {
        try {
            const mailOptions = {
                from: process.env.SMTP_FROM || 'GalaxyPanel <noreply@galaxyservers.com.br>',
                to: options.to,
                subject: options.subject,
                html: options.html,
                text: options.text || this.stripHtml(options.html)
            };
            const info = await this.transporter.sendMail(mailOptions);
            logger_1.Logger.info(`Email enviado com sucesso: ${info.messageId}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao enviar email:', error);
            return false;
        }
    }
    /**
     * Enviar email de recuperação de senha
     */
    async sendPasswordResetEmail(email, resetToken) {
        const resetUrl = `${process.env.FRONTEND_URL || 'https://painel.galaxyservers.com.br'}/reset-password?token=${resetToken}`;
        const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px;">
          <h1 style="color: white; margin: 0; font-size: 28px;">GalaxyPanel</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Recuperação de Senha</p>
        </div>

        <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; margin-bottom: 20px;">
          <h2 style="color: #333; margin-top: 0;">Recuperação de Senha Solicitada</h2>
          <p style="color: #666; line-height: 1.6;">
            Você solicitou a recuperação de senha da sua conta GalaxyPanel.
            Clique no botão abaixo para redefinir sua senha:
          </p>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              Redefinir Senha
            </a>
          </div>

          <p style="color: #999; font-size: 14px; margin-bottom: 0;">
            Este link é válido por 1 hora. Se você não solicitou esta recuperação, ignore este email.
          </p>
        </div>

        <div style="text-align: center; color: #999; font-size: 12px;">
          <p>GalaxyPanel - Sistema de Gerenciamento de Hotéis Habbo</p>
          <p>© 2024 GalaxyServers. Todos os direitos reservados.</p>
        </div>
      </div>
    `;
        return this.sendEmail({
            to: email,
            subject: 'GalaxyPanel - Recuperação de Senha',
            html
        });
    }
    /**
     * Enviar email de boas-vindas
     */
    async sendWelcomeEmail(email, username) {
        const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px;">
          <h1 style="color: white; margin: 0; font-size: 28px;">GalaxyPanel</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Bem-vindo à Galáxia!</p>
        </div>

        <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; margin-bottom: 20px;">
          <h2 style="color: #333; margin-top: 0;">Olá, ${username}!</h2>
          <p style="color: #666; line-height: 1.6;">
            Bem-vindo ao GalaxyPanel, seu centro de controle galáctico para gerenciar hotéis Habbo!
          </p>

          <div style="background: #fff; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #667eea;">
            <h3 style="margin-top: 0; color: #333;">🎯 O que você pode fazer:</h3>
            <ul style="color: #666; margin: 0; padding-left: 20px;">
              <li>Gerenciar seu servidor de hotel</li>
              <li>Controlar emuladores e plugins</li>
              <li>Acessar banco de dados MySQL</li>
              <li>Monitorar estatísticas em tempo real</li>
              <li>Fazer backups automáticos</li>
            </ul>
          </div>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.FRONTEND_URL || 'https://painel.galaxyservers.com.br'}/login" style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              Acessar Painel
            </a>
          </div>
        </div>

        <div style="text-align: center; color: #999; font-size: 12px;">
          <p>GalaxyPanel - Sistema de Gerenciamento de Hotéis Habbo</p>
          <p>© 2024 GalaxyServers. Todos os direitos reservados.</p>
        </div>
      </div>
    `;
        return this.sendEmail({
            to: email,
            subject: 'GalaxyPanel - Bem-vindo à Galáxia!',
            html
        });
    }
    /**
     * Verificar conexão SMTP
     */
    async verifyConnection() {
        try {
            await this.transporter.verify();
            logger_1.Logger.info('Conexão SMTP verificada com sucesso');
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro na conexão SMTP:', error);
            return false;
        }
    }
    /**
     * Remover tags HTML do texto
     */
    stripHtml(html) {
        return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    }
}
exports.EmailService = EmailService;
//# sourceMappingURL=EmailService.js.map