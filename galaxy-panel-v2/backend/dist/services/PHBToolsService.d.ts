export declare class PHBToolsService {
    private db;
    /**
     * Obtém username pelo ID
     */
    getUsernameById(id: number): Promise<string>;
    /**
     * Conta usuários online
     */
    getOnlineUsers(): Promise<number>;
    /**
     * Conta quartos ativos
     */
    getActiveRooms(): Promise<number>;
    /**
     * Move arquivo enviado para o servidor
     */
    moveUploadedFile(file: Express.Multer.File, destination: string): Promise<boolean>;
    /**
     * Copia arquivo
     */
    copyFile(source: string, destination: string): Promise<boolean>;
    /**
     * Remove arquivo
     */
    removeFile(filePath: string): Promise<boolean>;
    /**
     * Verifica senha (MD5 ou bcrypt)
     */
    checkPassword(password: string, dbPassword: string): Promise<boolean>;
    /**
     * Baixa arquivo da URL
     */
    downloadFileFromUrl(url: string, filename: string): Promise<boolean>;
    /**
     * Remove diretório e arquivos recursivamente
     */
    removeDirectoryRecursive(target: string): Promise<boolean>;
    /**
     * Obtém IP do cliente
     */
    getClientIP(req: any): string;
    /**
     * Limpa domínio (remove protocolos e www)
     */
    cleanDomain(domain: string): string;
    /**
     * Envia arquivo via SSH
     */
    sendFileSSH(serverId: number, localFile: string, remotePath: string): Promise<boolean>;
    /**
     * Recebe arquivo via SSH
     */
    receiveFileSSH(remoteFile: string, localPath: string): Promise<boolean>;
    /**
     * Descompacta arquivo TAR via SSH
     */
    extractTarSSH(serverId: number, tarFile: string, outputPath: string): Promise<boolean>;
    /**
     * Recria public_html via SSH
     */
    recreatePublicHtmlSSH(serverId: number): Promise<boolean>;
    /**
     * Apaga arquivo via SSH
     */
    deleteFileSSH(serverId: number, filePath: string): Promise<boolean>;
    /**
     * Obtém próxima porta TCP disponível
     */
    getNextTcpPort(): Promise<number>;
    /**
     * Obtém próxima porta MUS disponível
     */
    getNextMusPort(): Promise<number>;
    /**
     * Obtém próxima porta Nitro disponível
     */
    getNextNitroPort(): Promise<number>;
    /**
     * Verifica qual CMS está sendo usada
     */
    getCMS(serverId: number): Promise<string>;
    /**
     * Atualiza qual CMS está sendo usada
     */
    updateCMS(serverId: number): Promise<string>;
}
//# sourceMappingURL=PHBToolsService.d.ts.map