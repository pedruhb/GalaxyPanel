export interface Message {
    id: number;
    title: string;
    content: string;
    target: 'resellers' | 'servers' | 'all';
    active: boolean;
    created_by: number;
    created_at: Date;
    updated_at: Date;
}
export interface CreateMessageData {
    title: string;
    content: string;
    target: 'resellers' | 'servers' | 'all';
    active: boolean;
    created_by: number;
}
export interface UpdateMessageData {
    title?: string;
    content?: string;
    target?: 'resellers' | 'servers' | 'all';
    active?: boolean;
}
export declare class MessageService {
    private db;
    private logService;
    /**
     * Buscar mensagens com paginação
     */
    getMessages(page?: number, limit?: number, target?: string): Promise<{
        messages: Message[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
            has_next: boolean;
            has_prev: boolean;
        };
    }>;
    /**
     * Criar nova mensagem
     */
    createMessage(data: CreateMessageData): Promise<Message>;
    /**
     * Atualizar mensagem
     */
    updateMessage(id: number, data: UpdateMessageData): Promise<Message | null>;
    /**
     * Excluir mensagem
     */
    deleteMessage(id: number): Promise<boolean>;
    /**
     * Ativar/desativar mensagem
     */
    toggleMessageActive(id: number): Promise<Message | null>;
    /**
     * Buscar mensagem por ID
     */
    getMessageById(id: number): Promise<Message | null>;
}
//# sourceMappingURL=MessageService.d.ts.map