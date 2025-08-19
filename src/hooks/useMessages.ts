import { useState, useEffect, useCallback } from "react";
import { nocoDBService, Message } from "@/services/nocodb";
import { useToast } from "@/hooks/use-toast";

let loadingMessages = false; // Flag global para evitar múltiplas chamadas

export const useMessages = (filters?: { instance?: string; status?: string }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const loadMessages = useCallback(async () => {
    if (!nocoDBService.isConfigured() || loadingMessages) {
      console.log('NocoDB não configurado ou já carregando');
      return;
    }
    
    try {
      loadingMessages = true;
      setIsLoading(true);
      
      // Convert "all" values to empty strings for the API
      const apiFilters = filters ? {
        instance: filters.instance === 'all-instances' ? '' : filters.instance,
        status: filters.status === 'all-status' ? '' : filters.status
      } : undefined;
      
      const data = await nocoDBService.getMessages(apiFilters);
      setMessages(data);
    } catch (error) {
      console.error("Erro ao carregar mensagens:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar mensagens",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      loadingMessages = false;
    }
  }, [filters, toast]);

  const sendMessage = useCallback(async (messageData: {
    instance: string;
    to: string;
    type: 'text' | 'image';
    content: string;
    caption?: string;
    file?: File;
  }) => {
    setIsLoading(true);
    try {
      // Preparar payload para a API
      let payload: any = {
        instance: messageData.instance,
        to: messageData.to,
        type: messageData.type,
      };

      if (messageData.type === 'text') {
        payload.message = { text: messageData.content };
      } else if (messageData.type === 'image' && messageData.file) {
        const base64File = await nocoDBService.fileToBase64(messageData.file);
        payload.message = {
          caption: messageData.caption || '',
          file: base64File,
        };
      }

      // Salvar mensagem no banco como pendente e obter o ID
      console.log('Criando mensagem no banco...', {
        instance: messageData.instance,
        to: messageData.to,
        type: messageData.type,
        content: messageData.content,
        caption: messageData.caption,
        status: 'pending',
      });
      
      const createdMessage = await nocoDBService.createMessage({
        instance: messageData.instance,
        to: messageData.to,
        type: messageData.type,
        content: messageData.content,
        caption: messageData.caption,
        status: 'pending',
      });

      console.log('Mensagem criada no banco:', createdMessage);

      // Adicionar o ID da mensagem ao payload para o webhook
      payload.messageId = createdMessage.id;

      console.log('Payload para webhook:', payload);

      // Enviar através da Evolution API
      await nocoDBService.sendMessage(payload);

      toast({
        title: "Sucesso",
        description: "Mensagem enviada com sucesso",
      });

      // Aguardar um pouco antes de recarregar
      setTimeout(() => {
        loadMessages();
      }, 1000);
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error);
      toast({
        title: "Erro",
        description: "Erro ao enviar mensagem",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [loadMessages, toast]);

  const updateMessageStatus = useCallback(async (id: string, status: Message['status']) => {
    try {
      await nocoDBService.updateMessage(id, { status });
      
      // Aguardar um pouco antes de recarregar
      setTimeout(() => {
        loadMessages();
      }, 500);
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
    }
  }, [loadMessages]);

  // Carregar mensagens quando os filtros mudarem
  useEffect(() => {
    loadMessages();
  }, [filters?.instance, filters?.status, loadMessages]);

  return {
    messages,
    isLoading,
    sendMessage,
    updateMessageStatus,
    refreshMessages: loadMessages,
  };
};