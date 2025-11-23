export declare class PHBSocketService {
    private db;
    /**
     * Envia mensagem via socket para o emulador
     */
    sendMessage(message: string, serverId?: number): Promise<string | false>;
    /**
     * Envia mensagem para um hotel específico
     */
    sendMessageToHotel(message: string, hotelId: number): Promise<string | false>;
    /**
     * Comando para parar o emulador
     */
    stopEmulator(hotelId: number): Promise<boolean>;
    /**
     * Comando para reiniciar o emulador
     */
    restartEmulator(hotelId: number): Promise<boolean>;
    /**
     * Comando para obter status do emulador
     */
    getEmulatorStatus(hotelId: number): Promise<string | false>;
    /**
     * Verifica se o emulador está respondendo
     */
    checkEmulatorConnection(hotelId: number): Promise<boolean>;
    /**
     * Envia comando personalizado para o emulador
     */
    sendCustomCommand(hotelId: number, command: string): Promise<string | false>;
    /**
     * Comando para alertar usuários no hotel
     */
    sendHotelAlert(hotelId: number, message: string, username?: string): Promise<boolean>;
    /**
     * Comando para dar créditos a um usuário
     */
    giveCredits(hotelId: number, username: string, amount: number): Promise<boolean>;
    /**
     * Comando para dar duckets a um usuário
     */
    giveDuckets(hotelId: number, username: string, amount: number): Promise<boolean>;
    /**
     * Comando para dar diamonds a um usuário
     */
    giveDiamonds(hotelId: number, username: string, amount: number): Promise<boolean>;
    /**
     * Comando para banir usuário
     */
    banUser(hotelId: number, username: string, reason: string, hours: number): Promise<boolean>;
    /**
     * Comando para desbanir usuário
     */
    unbanUser(hotelId: number, username: string): Promise<boolean>;
    /**
     * Comando para kickar usuário
     */
    kickUser(hotelId: number, username: string, reason?: string): Promise<boolean>;
    /**
     * Comando para atualizar motd (mensagem do dia)
     */
    updateMOTD(hotelId: number, message: string): Promise<boolean>;
    /**
     * Comando para executar manutenção no hotel
     */
    setMaintenance(hotelId: number, enabled: boolean): Promise<boolean>;
    /**
     * Comando para atualizar configurações do emulador
     */
    reloadConfig(hotelId: number): Promise<boolean>;
    /**
     * Comando para obter estatísticas do hotel
     */
    getHotelStats(hotelId: number): Promise<any | false>;
    /**
     * Comando para executar housekeeping (limpeza)
     */
    runHousekeeping(hotelId: number): Promise<boolean>;
}
//# sourceMappingURL=PHBSocketService.d.ts.map