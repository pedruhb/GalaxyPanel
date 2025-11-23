"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationService = void 0;
const validator_1 = __importDefault(require("validator"));
const logger_1 = require("@/utils/logger");
class ValidationService {
    /**
     * Valida dados de login
     */
    static validateLogin(data) {
        const errors = {};
        const sanitizedData = {};
        // Username
        if (!data.username || typeof data.username !== 'string') {
            errors.username = ['Username é obrigatório'];
        }
        else {
            const username = validator_1.default.trim(data.username);
            if (username.length < 3 || username.length > 50) {
                errors.username = ['Username deve ter entre 3 e 50 caracteres'];
            }
            else if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
                errors.username = ['Username contém caracteres inválidos'];
            }
            else {
                sanitizedData.username = username;
            }
        }
        // Password
        if (!data.password || typeof data.password !== 'string') {
            errors.password = ['Senha é obrigatória'];
        }
        else {
            const password = data.password;
            if (password.length < 6) {
                errors.password = ['Senha deve ter pelo menos 6 caracteres'];
            }
            else if (password.length > 100) {
                errors.password = ['Senha muito longa'];
            }
            else {
                sanitizedData.password = password;
            }
        }
        return {
            isValid: Object.keys(errors).length === 0,
            errors,
            sanitizedData
        };
    }
    /**
     * Valida criação de servidor
     */
    static validateServerCreation(data) {
        const errors = {};
        const sanitizedData = {};
        // Nome do hotel
        if (!data.hotel_nome || typeof data.hotel_nome !== 'string') {
            errors.hotel_nome = ['Nome do hotel é obrigatório'];
        }
        else {
            const hotelNome = validator_1.default.trim(data.hotel_nome);
            if (hotelNome.length < 3 || hotelNome.length > 100) {
                errors.hotel_nome = ['Nome do hotel deve ter entre 3 e 100 caracteres'];
            }
            else if (!/^[a-zA-Z0-9\s\-_.&()]+$/.test(hotelNome)) {
                errors.hotel_nome = ['Nome do hotel contém caracteres inválidos'];
            }
            else {
                sanitizedData.hotel_nome = hotelNome;
            }
        }
        // Username
        if (!data.usuario || typeof data.usuario !== 'string') {
            errors.usuario = ['Usuário é obrigatório'];
        }
        else {
            const usuario = validator_1.default.trim(data.usuario);
            if (usuario.length < 3 || usuario.length > 20) {
                errors.usuario = ['Usuário deve ter entre 3 e 20 caracteres'];
            }
            else if (!/^[a-zA-Z0-9_]+$/.test(usuario)) {
                errors.usuario = ['Usuário deve conter apenas letras, números e underscore'];
            }
            else {
                sanitizedData.usuario = usuario;
            }
        }
        // Email
        if (!data.cliente_email || typeof data.cliente_email !== 'string') {
            errors.cliente_email = ['Email é obrigatório'];
        }
        else {
            const email = validator_1.default.trim(data.cliente_email);
            if (!validator_1.default.isEmail(email)) {
                errors.cliente_email = ['Email inválido'];
            }
            else if (email.length > 255) {
                errors.cliente_email = ['Email muito longo'];
            }
            else {
                sanitizedData.cliente_email = email;
            }
        }
        // URL do hotel
        if (!data.hotel_url || typeof data.hotel_url !== 'string') {
            errors.hotel_url = ['URL do hotel é obrigatória'];
        }
        else {
            const hotelUrl = validator_1.default.trim(data.hotel_url);
            try {
                const url = new URL(hotelUrl);
                if (!['http:', 'https:'].includes(url.protocol)) {
                    errors.hotel_url = ['URL deve usar HTTP ou HTTPS'];
                }
                else if (hotelUrl.length > 255) {
                    errors.hotel_url = ['URL muito longa'];
                }
                else {
                    sanitizedData.hotel_url = hotelUrl;
                }
            }
            catch {
                errors.hotel_url = ['URL inválida'];
            }
        }
        // Senha
        if (!data.senha || typeof data.senha !== 'string') {
            errors.senha = ['Senha é obrigatória'];
        }
        else {
            const senha = data.senha;
            if (senha.length < 6 || senha.length > 100) {
                errors.senha = ['Senha deve ter entre 6 e 100 caracteres'];
            }
            else {
                sanitizedData.senha = senha;
            }
        }
        // Plano
        if (!data.plano || isNaN(parseInt(data.plano))) {
            errors.plano = ['Plano é obrigatório'];
        }
        else {
            const plano = parseInt(data.plano);
            if (plano < 1) {
                errors.plano = ['Plano inválido'];
            }
            else {
                sanitizedData.plano = plano;
            }
        }
        // CMS (opcional)
        if (data.cms !== undefined && data.cms !== null) {
            if (isNaN(parseInt(data.cms))) {
                errors.cms = ['CMS deve ser um número'];
            }
            else {
                sanitizedData.cms = parseInt(data.cms);
            }
        }
        return {
            isValid: Object.keys(errors).length === 0,
            errors,
            sanitizedData
        };
    }
    /**
     * Valida criação de filtro
     */
    static validateFilterCreation(data) {
        const errors = {};
        const sanitizedData = {};
        // Palavra
        if (!data.word || typeof data.word !== 'string') {
            errors.word = ['Palavra é obrigatória'];
        }
        else {
            const word = validator_1.default.trim(data.word);
            if (word.length < 1 || word.length > 100) {
                errors.word = ['Palavra deve ter entre 1 e 100 caracteres'];
            }
            else {
                sanitizedData.word = word;
            }
        }
        // Severidade
        const validSeverities = ['warning', 'mute', 'kick', 'ban'];
        if (!data.severity || !validSeverities.includes(data.severity)) {
            errors.severity = ['Severidade deve ser: warning, mute, kick ou ban'];
        }
        else {
            sanitizedData.severity = data.severity;
        }
        // Regex (opcional)
        if (data.is_regex !== undefined) {
            sanitizedData.is_regex = Boolean(data.is_regex);
            // Se for regex, validar sintaxe
            if (sanitizedData.is_regex && sanitizedData.word) {
                try {
                    new RegExp(sanitizedData.word);
                }
                catch {
                    errors.word = ['Expressão regular inválida'];
                }
            }
        }
        // Replacement (opcional)
        if (data.replacement !== undefined) {
            if (typeof data.replacement !== 'string') {
                errors.replacement = ['Replacement deve ser uma string'];
            }
            else {
                const replacement = validator_1.default.trim(data.replacement);
                if (replacement.length > 500) {
                    errors.replacement = ['Replacement muito longo (máximo 500 caracteres)'];
                }
                else {
                    sanitizedData.replacement = replacement;
                }
            }
        }
        return {
            isValid: Object.keys(errors).length === 0,
            errors,
            sanitizedData
        };
    }
    /**
     * Valida criação de plano de revendedor
     */
    static validateResellerPlan(data) {
        const errors = {};
        const sanitizedData = {};
        // Nome
        if (!data.name || typeof data.name !== 'string') {
            errors.name = ['Nome do plano é obrigatório'];
        }
        else {
            const name = validator_1.default.trim(data.name);
            if (name.length < 3 || name.length > 100) {
                errors.name = ['Nome deve ter entre 3 e 100 caracteres'];
            }
            else {
                sanitizedData.name = name;
            }
        }
        // Máximo de hotéis
        if (data.max_hotels === undefined || isNaN(parseInt(data.max_hotels))) {
            errors.max_hotels = ['Máximo de hotéis é obrigatório'];
        }
        else {
            const maxHotels = parseInt(data.max_hotels);
            if (maxHotels < 1 || maxHotels > 1000) {
                errors.max_hotels = ['Máximo de hotéis deve ser entre 1 e 1000'];
            }
            else {
                sanitizedData.max_hotels = maxHotels;
            }
        }
        // Espaço em disco
        if (data.max_disk_space === undefined || isNaN(parseInt(data.max_disk_space))) {
            errors.max_disk_space = ['Espaço em disco é obrigatório'];
        }
        else {
            const maxDiskSpace = parseInt(data.max_disk_space);
            if (maxDiskSpace < 1 || maxDiskSpace > 100000) { // Máximo 100GB
                errors.max_disk_space = ['Espaço em disco deve ser entre 1MB e 100GB'];
            }
            else {
                sanitizedData.max_disk_space = maxDiskSpace;
            }
        }
        // Preço
        if (data.price === undefined || isNaN(parseFloat(data.price))) {
            errors.price = ['Preço é obrigatório'];
        }
        else {
            const price = parseFloat(data.price);
            if (price < 0 || price > 10000) {
                errors.price = ['Preço deve ser entre 0 e 10000'];
            }
            else {
                sanitizedData.price = parseFloat(price.toFixed(2));
            }
        }
        // Descrição (opcional)
        if (data.description !== undefined) {
            if (typeof data.description !== 'string') {
                errors.description = ['Descrição deve ser uma string'];
            }
            else {
                const description = validator_1.default.trim(data.description);
                if (description.length > 500) {
                    errors.description = ['Descrição muito longa (máximo 500 caracteres)'];
                }
                else {
                    sanitizedData.description = description;
                }
            }
        }
        return {
            isValid: Object.keys(errors).length === 0,
            errors,
            sanitizedData
        };
    }
    /**
     * Valida entrada geral (SQL injection, XSS, etc.)
     */
    static validateGeneralInput(input, fieldName, options = {}) {
        try {
            if (!input || typeof input !== 'string') {
                return { isValid: false, error: `${fieldName} deve ser uma string` };
            }
            let sanitized = validator_1.default.trim(input);
            // Verificar comprimento
            if (options.minLength && sanitized.length < options.minLength) {
                return { isValid: false, error: `${fieldName} deve ter pelo menos ${options.minLength} caracteres` };
            }
            if (options.maxLength && sanitized.length > options.maxLength) {
                return { isValid: false, error: `${fieldName} deve ter no máximo ${options.maxLength} caracteres` };
            }
            // Verificar padrão
            if (options.pattern && !options.pattern.test(sanitized)) {
                return { isValid: false, error: `${fieldName} contém caracteres inválidos` };
            }
            // Limpar HTML se não for permitido
            if (!options.allowHtml) {
                sanitized = validator_1.default.escape(sanitized);
            }
            // Verificar caracteres especiais perigosos
            if (!options.allowSpecialChars) {
                const dangerousPatterns = [
                    /<script/i,
                    /javascript:/i,
                    /vbscript:/i,
                    /on\w+\s*=/i,
                    /<iframe/i,
                    /<object/i,
                    /<embed/i
                ];
                for (const pattern of dangerousPatterns) {
                    if (pattern.test(sanitized)) {
                        return { isValid: false, error: `${fieldName} contém conteúdo perigoso` };
                    }
                }
            }
            return { isValid: true, sanitized };
        }
        catch (error) {
            logger_1.Logger.error(`Erro na validação de ${fieldName}:`, error);
            return { isValid: false, error: `Erro interno na validação de ${fieldName}` };
        }
    }
    /**
     * Valida ID numérico
     */
    static validateId(id, fieldName = 'ID') {
        if (id === undefined || id === null) {
            return { isValid: false, error: `${fieldName} é obrigatório` };
        }
        const numId = parseInt(id);
        if (isNaN(numId) || numId <= 0) {
            return { isValid: false, error: `${fieldName} deve ser um número positivo` };
        }
        return { isValid: true, sanitized: numId };
    }
    /**
     * Valida email
     */
    static validateEmail(email, fieldName = 'Email') {
        if (!email || typeof email !== 'string') {
            return { isValid: false, error: `${fieldName} é obrigatório` };
        }
        const sanitized = validator_1.default.trim(email);
        if (!validator_1.default.isEmail(sanitized)) {
            return { isValid: false, error: `${fieldName} inválido` };
        }
        if (sanitized.length > 255) {
            return { isValid: false, error: `${fieldName} muito longo` };
        }
        return { isValid: true, sanitized };
    }
    /**
     * Valida senha
     */
    static validatePassword(password) {
        if (!password || typeof password !== 'string') {
            return { isValid: false, error: 'Senha é obrigatória' };
        }
        if (password.length < 8) {
            return { isValid: false, error: 'Senha deve ter pelo menos 8 caracteres' };
        }
        if (password.length > 100) {
            return { isValid: false, error: 'Senha muito longa' };
        }
        // Verificar força da senha
        let strength = 'weak';
        let score = 0;
        if (password.length >= 12)
            score++;
        if (/[a-z]/.test(password))
            score++;
        if (/[A-Z]/.test(password))
            score++;
        if (/[0-9]/.test(password))
            score++;
        if (/[^A-Za-z0-9]/.test(password))
            score++;
        if (score >= 4)
            strength = 'strong';
        else if (score >= 3)
            strength = 'medium';
        return { isValid: true, strength };
    }
}
exports.ValidationService = ValidationService;
//# sourceMappingURL=ValidationService.js.map