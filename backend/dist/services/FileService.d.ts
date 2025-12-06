import { IFileService } from '../types';
export declare class FileService implements IFileService {
    /**
     * Faz upload de arquivo para o servidor
     */
    upload(file: Express.Multer.File, destination: string): Promise<string>;
    /**
     * Baixa arquivo de uma URL
     */
    download(url: string, filename: string): Promise<boolean>;
    /**
     * Remove um arquivo
     */
    delete(filePath: string): Promise<boolean>;
    /**
     * Copia um arquivo
     */
    copyFile(source: string, destination: string): Promise<boolean>;
    ensureDirectory(dirPath: string): Promise<void>;
    deleteFile(filePath: string): Promise<boolean>;
    fileExists(filePath: string): Promise<boolean>;
    readFile(filePath: string): Promise<string>;
    copy(source: string, destination: string): Promise<boolean>;
    /**
     * Verifica se um arquivo existe
     */
    exists(filePath: string): Promise<boolean>;
    /**
     * Obtém informações do arquivo
     */
    getFileInfo(filePath: string): Promise<any>;
    /**
     * Lista arquivos em um diretório
     */
    listDirectory(dirPath: string): Promise<string[]>;
    /**
     * Cria diretório recursivamente
     */
    createDirectory(dirPath: string): Promise<boolean>;
    /**
     * Remove diretório recursivamente
     */
    removeDirectory(dirPath: string): Promise<boolean>;
    /**
     * Comprime arquivos em ZIP
     */
    createZip(files: string[], zipPath: string): Promise<boolean>;
    /**
     * Extrai arquivo ZIP
     */
    extractZip(zipPath: string, destination: string): Promise<boolean>;
    /**
     * Calcula hash MD5 do arquivo
     */
    getFileHash(filePath: string): Promise<string | null>;
    /**
     * Valida tipo de arquivo
     */
    validateFileType(filename: string, allowedTypes: string[]): boolean;
    /**
     * Sanitiza nome de arquivo
     */
    sanitizeFilename(filename: string): string;
}
//# sourceMappingURL=FileService.d.ts.map